import admin, { db, isFirebaseInitialized } from '../config/firebaseAdmin.js'
import { env } from '../config/env.js'
import { AppError } from '../utils/AppError.js'

const inMemoryRoutines = new Map()

export class RoutineService {
  static resetTestStore() {
    inMemoryRoutines.clear()
  }

  static normalizeTimestamps(item) {
    if (!item) return null
    return {
      ...item,
      createdAt: item.createdAt?.toDate ? item.createdAt.toDate().toISOString() : item.createdAt || new Date().toISOString(),
      updatedAt: item.updatedAt?.toDate ? item.updatedAt.toDate().toISOString() : item.updatedAt || new Date().toISOString(),
    }
  }

  static async getUserRoutines(uid, query = {}) {
    if (env.NODE_ENV === 'test' || !isFirebaseInitialized || !db) {
      let routines = Array.from(inMemoryRoutines.values()).filter((r) => r.uid === uid)
      if (query.period) routines = routines.filter((r) => r.period === query.period)
      if (query.category) routines = routines.filter((r) => r.category === query.category)
      if (query.status) routines = routines.filter((r) => r.status === query.status)
      return routines.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    }

    try {
      const snapshot = await db.collection('users').doc(uid).collection('routines').get()
      let routines = snapshot.docs.map((doc) => this.normalizeTimestamps({ id: doc.id, ...doc.data() }))
      if (query.period) routines = routines.filter((r) => r.period === query.period)
      if (query.category) routines = routines.filter((r) => r.category === query.category)
      if (query.status) routines = routines.filter((r) => r.status === query.status)
      return routines.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    } catch (error) {
      console.error(`[RoutineService] Failed to fetch routines for ${uid}:`, error.message)
      throw new AppError('Unable to retrieve routines from database.', 503)
    }
  }

  static async getUserRoutineById(uid, routineId) {
    if (env.NODE_ENV === 'test' || !isFirebaseInitialized || !db) {
      const routine = inMemoryRoutines.get(`${uid}:${routineId}`)
      if (!routine || routine.uid !== uid) {
        throw new AppError(`Routine with id "${routineId}" not found.`, 404)
      }
      return routine
    }

    try {
      const doc = await db.collection('users').doc(uid).collection('routines').doc(routineId).get()
      if (!doc.exists) {
        throw new AppError(`Routine with id "${routineId}" not found.`, 404)
      }
      const data = doc.data()
      if (data.uid && data.uid !== uid) {
        throw new AppError('Access to routine forbidden.', 403)
      }
      return this.normalizeTimestamps({ id: doc.id, ...data })
    } catch (error) {
      if (error instanceof AppError) throw error
      throw new AppError('Database service unavailable.', 503)
    }
  }

  static async createUserRoutine(uid, routineData) {
    const routineId = routineData.id && typeof routineData.id === 'string' && routineData.id.trim()
      ? routineData.id.trim()
      : `rt-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 7)}`

    const now = new Date().toISOString()
    const routineRecord = {
      ...routineData,
      id: routineId,
      uid,
      steps: Array.isArray(routineData.steps) ? routineData.steps : [],
      executionHistory: Array.isArray(routineData.executionHistory) ? routineData.executionHistory : [],
    }

    if (env.NODE_ENV === 'test' || !isFirebaseInitialized || !db) {
      const full = { ...routineRecord, createdAt: now, updatedAt: now }
      inMemoryRoutines.set(`${uid}:${routineId}`, full)
      return full
    }

    try {
      const docRef = db.collection('users').doc(uid).collection('routines').doc(routineId)
      const serverTimestamp = admin.firestore.FieldValue.serverTimestamp()
      await docRef.set({
        ...routineRecord,
        createdAt: serverTimestamp,
        updatedAt: serverTimestamp,
      })
      return this.getUserRoutineById(uid, routineId)
    } catch (error) {
      console.error(`[RoutineService] Create error for ${uid}:`, error.message)
      throw new AppError('Database write operation failed.', 503)
    }
  }

  static async updateUserRoutine(uid, routineId, updates) {
    const existing = await this.getUserRoutineById(uid, routineId)
    const sanitized = { ...updates }
    delete sanitized.uid
    delete sanitized.id
    delete sanitized.createdAt

    const now = new Date().toISOString()
    if (env.NODE_ENV === 'test' || !isFirebaseInitialized || !db) {
      const updated = { ...existing, ...sanitized, updatedAt: now }
      inMemoryRoutines.set(`${uid}:${routineId}`, updated)
      return updated
    }

    try {
      const docRef = db.collection('users').doc(uid).collection('routines').doc(routineId)
      const serverTimestamp = admin.firestore.FieldValue.serverTimestamp()
      await docRef.update({
        ...sanitized,
        updatedAt: serverTimestamp,
      })
      return this.getUserRoutineById(uid, routineId)
    } catch (error) {
      console.error(`[RoutineService] Update error for ${routineId}:`, error.message)
      throw new AppError('Database update operation failed.', 503)
    }
  }

  static async deleteUserRoutine(uid, routineId) {
    await this.getUserRoutineById(uid, routineId)
    if (env.NODE_ENV === 'test' || !isFirebaseInitialized || !db) {
      inMemoryRoutines.delete(`${uid}:${routineId}`)
      return { success: true, id: routineId }
    }

    try {
      await db.collection('users').doc(uid).collection('routines').doc(routineId).delete()
      return { success: true, id: routineId }
    } catch (error) {
      console.error(`[RoutineService] Delete error for ${routineId}:`, error.message)
      throw new AppError('Database deletion failed.', 503)
    }
  }

  static async migrateUserRoutines(uid, routines = []) {
    if (!Array.isArray(routines) || routines.length === 0) {
      return { success: true, migratedCount: 0, total: 0 }
    }
    let migratedCount = 0

    if (env.NODE_ENV === 'test' || !isFirebaseInitialized || !db) {
      for (const r of routines) {
        if (!r || !r.name) continue
        const rId = r.id || `rt-migrated-${Math.random().toString(36).substring(2, 7)}`
        const key = `${uid}:${rId}`
        if (!inMemoryRoutines.has(key)) {
          inMemoryRoutines.set(key, { ...r, id: rId, uid, createdAt: r.createdAt || new Date().toISOString() })
          migratedCount++
        }
      }
      return { success: true, migratedCount, total: routines.length }
    }

    try {
      const col = db.collection('users').doc(uid).collection('routines')
      const batch = db.batch()
      const serverTimestamp = admin.firestore.FieldValue.serverTimestamp()

      for (const r of routines) {
        if (!r || !r.name) continue
        const rId = r.id && typeof r.id === 'string' ? r.id.trim() : `rt-migrated-${Math.random().toString(36).substring(2, 7)}`
        const docRef = col.doc(rId)
        const snap = await docRef.get()
        if (!snap.exists) {
          batch.set(docRef, {
            ...r,
            id: rId,
            uid,
            createdAt: r.createdAt ? new Date(r.createdAt) : serverTimestamp,
            updatedAt: serverTimestamp,
          })
          migratedCount++
        }
      }
      if (migratedCount > 0) await batch.commit()
      return { success: true, migratedCount, total: routines.length }
    } catch (error) {
      console.error(`[RoutineService] Migration failed for ${uid}:`, error.message)
      throw new AppError('Routine migration batch failed.', 503)
    }
  }
}

export default RoutineService
