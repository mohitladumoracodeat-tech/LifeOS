import admin, { db, isFirebaseInitialized } from '../config/firebaseAdmin.js'
import { env } from '../config/env.js'
import { AppError } from '../utils/AppError.js'

const inMemoryGoals = new Map()

export class GoalService {
  static resetTestStore() {
    inMemoryGoals.clear()
  }

  static normalizeTimestamps(item) {
    if (!item) return null
    return {
      ...item,
      createdAt: item.createdAt?.toDate ? item.createdAt.toDate().toISOString() : item.createdAt || new Date().toISOString(),
      updatedAt: item.updatedAt?.toDate ? item.updatedAt.toDate().toISOString() : item.updatedAt || new Date().toISOString(),
    }
  }

  static async getUserGoals(uid, query = {}) {
    if (env.NODE_ENV === 'test' || !isFirebaseInitialized || !db) {
      let goals = Array.from(inMemoryGoals.values()).filter((g) => g.uid === uid)
      if (query.category) goals = goals.filter((g) => g.category === query.category)
      if (query.status) goals = goals.filter((g) => g.status === query.status)
      return goals.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    }

    try {
      const snapshot = await db.collection('users').doc(uid).collection('goals').get()
      let goals = snapshot.docs.map((doc) => this.normalizeTimestamps({ id: doc.id, ...doc.data() }))
      if (query.category) goals = goals.filter((g) => g.category === query.category)
      if (query.status) goals = goals.filter((g) => g.status === query.status)
      return goals.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    } catch (error) {
      console.error(`[GoalService] Failed to fetch goals for ${uid}:`, error.message)
      throw new AppError('Unable to retrieve goals from database.', 503)
    }
  }

  static async getUserGoalById(uid, goalId) {
    if (env.NODE_ENV === 'test' || !isFirebaseInitialized || !db) {
      const goal = inMemoryGoals.get(`${uid}:${goalId}`)
      if (!goal || goal.uid !== uid) {
        throw new AppError(`Goal with id "${goalId}" not found.`, 404)
      }
      return goal
    }

    try {
      const doc = await db.collection('users').doc(uid).collection('goals').doc(goalId).get()
      if (!doc.exists) {
        throw new AppError(`Goal with id "${goalId}" not found.`, 404)
      }
      const data = doc.data()
      if (data.uid && data.uid !== uid) {
        throw new AppError('Access to goal forbidden.', 403)
      }
      return this.normalizeTimestamps({ id: doc.id, ...data })
    } catch (error) {
      if (error instanceof AppError) throw error
      console.error(`[GoalService] Failed to fetch goal ${goalId}:`, error.message)
      throw new AppError('Database retrieval failed.', 503)
    }
  }

  static async createGoal(uid, data) {
    const nowIso = new Date().toISOString()
    const id = data.id || `gl-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 7)}`

    const goalRecord = {
      id,
      uid,
      title: data.title.trim(),
      description: data.description || '',
      category: data.category || 'Career',
      progress: Math.min(100, Math.max(0, Number(data.progress) || 0)),
      targetDate: data.targetDate || 'Dec 2026',
      status: data.status || 'Active',
      tier: data.tier || 'P1 High',
      milestones: Array.isArray(data.milestones) ? data.milestones : [],
      createdAt: data.createdAt || nowIso,
      updatedAt: nowIso,
    }

    if (env.NODE_ENV === 'test' || !isFirebaseInitialized || !db) {
      inMemoryGoals.set(`${uid}:${id}`, goalRecord)
      return goalRecord
    }

    try {
      await db.collection('users').doc(uid).collection('goals').doc(id).set({
        ...goalRecord,
        createdAt: admin.firestore.Timestamp.fromDate(new Date(goalRecord.createdAt)),
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      })
      return goalRecord
    } catch (error) {
      console.error(`[GoalService] Failed to create goal:`, error.message)
      throw new AppError('Database write failed during goal creation.', 503)
    }
  }

  static async updateGoal(uid, goalId, updates) {
    const existing = await this.getUserGoalById(uid, goalId)
    const nowIso = new Date().toISOString()

    const updated = {
      ...existing,
      ...updates,
      updatedAt: nowIso,
    }
    if (updates.progress !== undefined) {
      updated.progress = Math.min(100, Math.max(0, Number(updates.progress) || 0))
    }

    if (env.NODE_ENV === 'test' || !isFirebaseInitialized || !db) {
      inMemoryGoals.set(`${uid}:${goalId}`, updated)
      return updated
    }

    try {
      const docRef = db.collection('users').doc(uid).collection('goals').doc(goalId)
      const firestoreUpdates = {
        ...updates,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      }
      delete firestoreUpdates.id
      delete firestoreUpdates.uid

      await docRef.update(firestoreUpdates)
      return updated
    } catch (error) {
      console.error(`[GoalService] Failed to update goal ${goalId}:`, error.message)
      throw new AppError('Database update failed.', 503)
    }
  }

  static async deleteGoal(uid, goalId) {
    await this.getUserGoalById(uid, goalId)

    if (env.NODE_ENV === 'test' || !isFirebaseInitialized || !db) {
      inMemoryGoals.delete(`${uid}:${goalId}`)
      return { success: true }
    }

    try {
      await db.collection('users').doc(uid).collection('goals').doc(goalId).delete()
      return { success: true }
    } catch (error) {
      console.error(`[GoalService] Failed to delete goal ${goalId}:`, error.message)
      throw new AppError('Database delete failed.', 503)
    }
  }

  static async batchMigrate(uid, goals = []) {
    if (!Array.isArray(goals) || goals.length === 0) return { migrated: 0 }
    let count = 0
    for (const g of goals) {
      await this.createGoal(uid, g)
      count++
    }
    return { migrated: count }
  }
}
