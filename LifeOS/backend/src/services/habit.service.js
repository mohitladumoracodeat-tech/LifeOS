import admin, { db, isFirebaseInitialized } from '../config/firebaseAdmin.js'
import { env } from '../config/env.js'
import { AppError } from '../utils/AppError.js'

const inMemoryHabits = new Map()

export class HabitService {
  static resetTestStore() {
    inMemoryHabits.clear()
  }

  static normalizeTimestamps(item) {
    if (!item) return null
    return {
      ...item,
      createdAt: item.createdAt?.toDate ? item.createdAt.toDate().toISOString() : item.createdAt || new Date().toISOString(),
      updatedAt: item.updatedAt?.toDate ? item.updatedAt.toDate().toISOString() : item.updatedAt || new Date().toISOString(),
    }
  }

  static async getUserHabits(uid, query = {}) {
    if (env.NODE_ENV === 'test' || !isFirebaseInitialized || !db) {
      let habits = Array.from(inMemoryHabits.values()).filter((h) => h.uid === uid)
      if (query.category) habits = habits.filter((h) => h.category === query.category)
      if (query.frequency) habits = habits.filter((h) => h.frequency === query.frequency)
      return habits.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    }

    try {
      const snapshot = await db.collection('users').doc(uid).collection('habits').get()
      let habits = snapshot.docs.map((doc) => this.normalizeTimestamps({ id: doc.id, ...doc.data() }))
      if (query.category) habits = habits.filter((h) => h.category === query.category)
      if (query.frequency) habits = habits.filter((h) => h.frequency === query.frequency)
      return habits.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    } catch (error) {
      console.error(`[HabitService] Failed to fetch habits for ${uid}:`, error.message)
      throw new AppError('Unable to retrieve habits from database.', 503)
    }
  }

  static async getUserHabitById(uid, habitId) {
    if (env.NODE_ENV === 'test' || !isFirebaseInitialized || !db) {
      const habit = inMemoryHabits.get(`${uid}:${habitId}`)
      if (!habit || habit.uid !== uid) {
        throw new AppError(`Habit with id "${habitId}" not found.`, 404)
      }
      return habit
    }

    try {
      const doc = await db.collection('users').doc(uid).collection('habits').doc(habitId).get()
      if (!doc.exists) {
        throw new AppError(`Habit with id "${habitId}" not found.`, 404)
      }
      const data = doc.data()
      if (data.uid && data.uid !== uid) {
        throw new AppError('Access to habit forbidden.', 403)
      }
      return this.normalizeTimestamps({ id: doc.id, ...data })
    } catch (error) {
      if (error instanceof AppError) throw error
      throw new AppError('Database service unavailable.', 503)
    }
  }

  static createUserHabit(uid, habitData) {
    const habitId = habitData.id && typeof habitData.id === 'string' && habitData.id.trim()
      ? habitData.id.trim()
      : `hb-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 7)}`

    const canonicalName = (habitData.name || habitData.title || '').trim()
    const now = new Date().toISOString()
    const streak = Number(habitData.streak) || 0
    const longestStreak = Number(habitData.longestStreak) || Number(habitData.bestStreak) || streak
    const currentValue = Number(habitData.currentValueToday) || Number(habitData.currentValue) || 0

    const habitRecord = {
      ...habitData,
      id: habitId,
      uid,
      name: canonicalName,
      title: canonicalName,
      streak,
      bestStreak: longestStreak,
      longestStreak,
      currentValue,
      currentValueToday: currentValue,
      isPaused: Boolean(habitData.isPaused),
      isArchived: Boolean(habitData.isArchived),
      customDays: Array.isArray(habitData.customDays) ? habitData.customDays : [1, 2, 3, 4, 5, 6, 7],
      history: habitData.history || {},
      notes: Array.isArray(habitData.notes) ? habitData.notes : [],
    }

    if (env.NODE_ENV === 'test' || !isFirebaseInitialized || !db) {
      const full = { ...habitRecord, createdAt: now, updatedAt: now }
      inMemoryHabits.set(`${uid}:${habitId}`, full)
      return full
    }

    try {
      const docRef = db.collection('users').doc(uid).collection('habits').doc(habitId)
      const serverTimestamp = admin.firestore.FieldValue.serverTimestamp()
      return docRef.set({
        ...habitRecord,
        createdAt: serverTimestamp,
        updatedAt: serverTimestamp,
      }).then(() => this.getUserHabitById(uid, habitId))
    } catch (error) {
      console.error(`[HabitService] Create error for ${uid}:`, error.message)
      throw new AppError('Database write operation failed.', 503)
    }
  }

  static async updateUserHabit(uid, habitId, updates) {
    const existing = await this.getUserHabitById(uid, habitId)
    const sanitized = { ...updates }
    delete sanitized.uid
    delete sanitized.id
    delete sanitized.createdAt

    if (sanitized.name || sanitized.title) {
      const canonical = (sanitized.name || sanitized.title).trim()
      sanitized.name = canonical
      sanitized.title = canonical
    }
    if (sanitized.longestStreak !== undefined || sanitized.bestStreak !== undefined) {
      const best = Number(sanitized.longestStreak) || Number(sanitized.bestStreak) || 0
      sanitized.longestStreak = best
      sanitized.bestStreak = best
    }
    if (sanitized.currentValueToday !== undefined || sanitized.currentValue !== undefined) {
      const val = Number(sanitized.currentValueToday) || Number(sanitized.currentValue) || 0
      sanitized.currentValueToday = val
      sanitized.currentValue = val
    }

    const now = new Date().toISOString()
    if (env.NODE_ENV === 'test' || !isFirebaseInitialized || !db) {
      const updated = { ...existing, ...sanitized, updatedAt: now }
      inMemoryHabits.set(`${uid}:${habitId}`, updated)
      return updated
    }

    try {
      const docRef = db.collection('users').doc(uid).collection('habits').doc(habitId)
      const serverTimestamp = admin.firestore.FieldValue.serverTimestamp()
      await docRef.update({
        ...sanitized,
        updatedAt: serverTimestamp,
      })
      return this.getUserHabitById(uid, habitId)
    } catch (error) {
      console.error(`[HabitService] Update error for ${habitId}:`, error.message)
      throw new AppError('Database update operation failed.', 503)
    }
  }

  static async deleteUserHabit(uid, habitId) {
    await this.getUserHabitById(uid, habitId)
    if (env.NODE_ENV === 'test' || !isFirebaseInitialized || !db) {
      inMemoryHabits.delete(`${uid}:${habitId}`)
      return { success: true, id: habitId }
    }

    try {
      await db.collection('users').doc(uid).collection('habits').doc(habitId).delete()
      return { success: true, id: habitId }
    } catch (error) {
      console.error(`[HabitService] Delete error for ${habitId}:`, error.message)
      throw new AppError('Database deletion failed.', 503)
    }
  }

  static async migrateUserHabits(uid, habits = []) {
    if (!Array.isArray(habits) || habits.length === 0) {
      return { success: true, migratedCount: 0, total: 0 }
    }
    let migratedCount = 0

    if (env.NODE_ENV === 'test' || !isFirebaseInitialized || !db) {
      for (const h of habits) {
        if (!h || (!h.title && !h.name)) continue
        const canonicalName = (h.name || h.title || '').trim()
        const hId = h.id || `hb-migrated-${Math.random().toString(36).substring(2, 7)}`
        const key = `${uid}:${hId}`
        if (!inMemoryHabits.has(key)) {
          const streak = Number(h.streak) || 0
          const longest = Number(h.longestStreak) || Number(h.bestStreak) || streak
          const val = Number(h.currentValueToday) || Number(h.currentValue) || 0
          inMemoryHabits.set(key, {
            ...h,
            id: hId,
            uid,
            name: canonicalName,
            title: canonicalName,
            streak,
            bestStreak: longest,
            longestStreak: longest,
            currentValue: val,
            currentValueToday: val,
            isArchived: Boolean(h.isArchived),
            isPaused: Boolean(h.isPaused),
            createdAt: h.createdAt || new Date().toISOString(),
          })
          migratedCount++
        }
      }
      return { success: true, migratedCount, total: habits.length }
    }

    try {
      const col = db.collection('users').doc(uid).collection('habits')
      const batch = db.batch()
      const serverTimestamp = admin.firestore.FieldValue.serverTimestamp()

      for (const h of habits) {
        if (!h || (!h.title && !h.name)) continue
        const canonicalName = (h.name || h.title || '').trim()
        const hId = h.id && typeof h.id === 'string' ? h.id.trim() : `hb-migrated-${Math.random().toString(36).substring(2, 7)}`
        const docRef = col.doc(hId)
        const snap = await docRef.get()
        if (!snap.exists) {
          const streak = Number(h.streak) || 0
          const longest = Number(h.longestStreak) || Number(h.bestStreak) || streak
          const val = Number(h.currentValueToday) || Number(h.currentValue) || 0
          batch.set(docRef, {
            ...h,
            id: hId,
            uid,
            name: canonicalName,
            title: canonicalName,
            streak,
            bestStreak: longest,
            longestStreak: longest,
            currentValue: val,
            currentValueToday: val,
            isArchived: Boolean(h.isArchived),
            isPaused: Boolean(h.isPaused),
            history: h.history || {},
            notes: Array.isArray(h.notes) ? h.notes : [],
            createdAt: h.createdAt ? new Date(h.createdAt) : serverTimestamp,
            updatedAt: serverTimestamp,
          })
          migratedCount++
        }
      }
      if (migratedCount > 0) await batch.commit()
      return { success: true, migratedCount, total: habits.length }
    } catch (error) {
      console.error(`[HabitService] Migration failed for ${uid}:`, error.message)
      throw new AppError('Habit migration batch failed.', 503)
    }
  }
}

export default HabitService
