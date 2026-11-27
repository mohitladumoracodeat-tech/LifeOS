import admin, { db, isFirebaseInitialized } from '../config/firebaseAdmin.js'
import { env } from '../config/env.js'
import { AppError } from '../utils/AppError.js'

// In-memory task store for isolated unit / integration test mode
// Key: `${uid}:${taskId}` => taskObject
const inMemoryTasks = new Map()

export class TaskService {
  /**
   * Resets in-memory task store (useful for clean automated test runs).
   */
  static resetTestStore() {
    inMemoryTasks.clear()
  }

  /**
   * Normalizes Firestore document timestamps to ISO strings.
   */
  static normalizeTimestamps(task) {
    if (!task) return null
    return {
      ...task,
      createdAt: task.createdAt?.toDate ? task.createdAt.toDate().toISOString() : task.createdAt || new Date().toISOString(),
      updatedAt: task.updatedAt?.toDate ? task.updatedAt.toDate().toISOString() : task.updatedAt || new Date().toISOString(),
    }
  }

  /**
   * Fetches all tasks belonging to the authenticated user.
   */
  static async getUserTasks(uid, query = {}) {
    if (env.NODE_ENV === 'test' || !isFirebaseInitialized || !db) {
      let tasks = Array.from(inMemoryTasks.values()).filter((t) => t.uid === uid)

      if (query.status) {
        tasks = tasks.filter((t) => t.status === query.status)
      }
      if (query.priority) {
        tasks = tasks.filter((t) => t.priority === query.priority)
      }
      if (query.category) {
        tasks = tasks.filter((t) => t.category === query.category)
      }
      if (query.isArchived !== undefined) {
        const archivedBool = query.isArchived === 'true' || query.isArchived === true
        tasks = tasks.filter((t) => Boolean(t.isArchived) === archivedBool)
      }
      if (query.search) {
        const s = query.search.toLowerCase()
        tasks = tasks.filter((t) => (t.title || '').toLowerCase().includes(s) || (t.description || '').toLowerCase().includes(s))
      }

      return tasks.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    }

    try {
      const tasksRef = db.collection('users').doc(uid).collection('tasks')
      const snapshot = await tasksRef.get()

      let tasks = snapshot.docs.map((doc) => this.normalizeTimestamps({ id: doc.id, ...doc.data() }))

      if (query.status) {
        tasks = tasks.filter((t) => t.status === query.status)
      }
      if (query.priority) {
        tasks = tasks.filter((t) => t.priority === query.priority)
      }
      if (query.category) {
        tasks = tasks.filter((t) => t.category === query.category)
      }
      if (query.isArchived !== undefined) {
        const archivedBool = query.isArchived === 'true' || query.isArchived === true
        tasks = tasks.filter((t) => Boolean(t.isArchived) === archivedBool)
      }
      if (query.search) {
        const s = query.search.toLowerCase()
        tasks = tasks.filter((t) => (t.title || '').toLowerCase().includes(s) || (t.description || '').toLowerCase().includes(s))
      }

      return tasks.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    } catch (error) {
      console.error(`[TaskService Error] Failed to fetch tasks for user ${uid}:`, error.message)
      throw new AppError('Unable to retrieve tasks from database.', 503)
    }
  }

  /**
   * Fetches a single task with strict ownership verification.
   */
  static async getUserTaskById(uid, taskId) {
    if (env.NODE_ENV === 'test' || !isFirebaseInitialized || !db) {
      const task = inMemoryTasks.get(`${uid}:${taskId}`)
      if (!task || task.uid !== uid) {
        throw new AppError(`Task with id "${taskId}" not found.`, 404)
      }
      return task
    }

    try {
      const docRef = db.collection('users').doc(uid).collection('tasks').doc(taskId)
      const docSnap = await docRef.get()

      if (!docSnap.exists) {
        throw new AppError(`Task with id "${taskId}" not found.`, 404)
      }

      const data = docSnap.data()
      if (data.uid && data.uid !== uid) {
        throw new AppError('Access to the requested task resource is forbidden.', 403)
      }

      return this.normalizeTimestamps({ id: docSnap.id, ...data })
    } catch (error) {
      if (error instanceof AppError) throw error
      console.error(`[TaskService Error] Failed to fetch task ${taskId} for user ${uid}:`, error.message)
      throw new AppError('Database service unavailable.', 503)
    }
  }

  /**
   * Creates a new task under the user's private collection.
   */
  static async createUserTask(uid, taskData) {
    const taskId = taskData.id && typeof taskData.id === 'string' && taskData.id.trim()
      ? taskData.id.trim()
      : `task-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 7)}`

    const now = new Date().toISOString()
    const taskRecord = {
      ...taskData,
      id: taskId,
      uid,
      isArchived: Boolean(taskData.isArchived),
      subtasks: Array.isArray(taskData.subtasks) ? taskData.subtasks : [],
      tags: Array.isArray(taskData.tags) ? taskData.tags : [],
      activities: Array.isArray(taskData.activities) && taskData.activities.length > 0
        ? taskData.activities
        : [
            {
              id: `act-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`,
              timestamp: now,
              type: 'created',
              description: `Task "${taskData.title}" initialized`,
            },
          ],
    }

    if (env.NODE_ENV === 'test' || !isFirebaseInitialized || !db) {
      const fullTask = {
        ...taskRecord,
        createdAt: now,
        updatedAt: now,
      }
      inMemoryTasks.set(`${uid}:${taskId}`, fullTask)
      return fullTask
    }

    try {
      const docRef = db.collection('users').doc(uid).collection('tasks').doc(taskId)
      const serverTimestamp = admin.firestore.FieldValue.serverTimestamp()

      await docRef.set({
        ...taskRecord,
        createdAt: serverTimestamp,
        updatedAt: serverTimestamp,
      })

      return this.getUserTaskById(uid, taskId)
    } catch (error) {
      console.error(`[TaskService Error] Failed to create task for user ${uid}:`, error.message)
      throw new AppError('Database write operation failed.', 503)
    }
  }

  /**
   * Updates an existing task with strict ownership checks.
   */
  static async updateUserTask(uid, taskId, updates) {
    const existing = await this.getUserTaskById(uid, taskId)

    const sanitizedUpdates = { ...updates }
    delete sanitizedUpdates.uid
    delete sanitizedUpdates.id
    delete sanitizedUpdates.createdAt

    const now = new Date().toISOString()

    if (env.NODE_ENV === 'test' || !isFirebaseInitialized || !db) {
      const updated = {
        ...existing,
        ...sanitizedUpdates,
        updatedAt: now,
      }
      inMemoryTasks.set(`${uid}:${taskId}`, updated)
      return updated
    }

    try {
      const docRef = db.collection('users').doc(uid).collection('tasks').doc(taskId)
      const serverTimestamp = admin.firestore.FieldValue.serverTimestamp()

      await docRef.update({
        ...sanitizedUpdates,
        updatedAt: serverTimestamp,
      })

      return this.getUserTaskById(uid, taskId)
    } catch (error) {
      console.error(`[TaskService Error] Failed to update task ${taskId} for user ${uid}:`, error.message)
      throw new AppError('Database update operation failed.', 503)
    }
  }

  /**
   * Permanently deletes a task belonging to the user.
   */
  static async deleteUserTask(uid, taskId) {
    await this.getUserTaskById(uid, taskId)

    if (env.NODE_ENV === 'test' || !isFirebaseInitialized || !db) {
      inMemoryTasks.delete(`${uid}:${taskId}`)
      return { success: true, id: taskId }
    }

    try {
      const docRef = db.collection('users').doc(uid).collection('tasks').doc(taskId)
      await docRef.delete()
      return { success: true, id: taskId }
    } catch (error) {
      console.error(`[TaskService Error] Failed to delete task ${taskId} for user ${uid}:`, error.message)
      throw new AppError('Database deletion failed.', 503)
    }
  }

  /**
   * Migrates an array of LocalStorage tasks into the user's Firestore subcollection idempotently.
   */
  static async migrateUserTasks(uid, tasks = []) {
    if (!Array.isArray(tasks) || tasks.length === 0) {
      return { success: true, migratedCount: 0, total: 0 }
    }

    let migratedCount = 0

    if (env.NODE_ENV === 'test' || !isFirebaseInitialized || !db) {
      for (const task of tasks) {
        if (!task || !task.title) continue
        const taskId = task.id || `task-migrated-${Math.random().toString(36).substring(2, 7)}`
        const key = `${uid}:${taskId}`
        if (!inMemoryTasks.has(key)) {
          inMemoryTasks.set(key, {
            ...task,
            id: taskId,
            uid,
            createdAt: task.createdAt || new Date().toISOString(),
            updatedAt: task.updatedAt || new Date().toISOString(),
          })
          migratedCount++
        }
      }
      return { success: true, migratedCount, total: tasks.length }
    }

    try {
      const tasksCol = db.collection('users').doc(uid).collection('tasks')
      const batch = db.batch()
      const serverTimestamp = admin.firestore.FieldValue.serverTimestamp()

      for (const task of tasks) {
        if (!task || !task.title) continue
        const taskId = task.id && typeof task.id === 'string'
          ? task.id.trim()
          : `task-migrated-${Math.random().toString(36).substring(2, 7)}`

        const docRef = tasksCol.doc(taskId)
        const existing = await docRef.get()

        // Non-destructive: Do not overwrite an existing Firestore task
        if (!existing.exists) {
          batch.set(docRef, {
            ...task,
            id: taskId,
            uid,
            isArchived: Boolean(task.isArchived),
            subtasks: Array.isArray(task.subtasks) ? task.subtasks : [],
            tags: Array.isArray(task.tags) ? task.tags : [],
            activities: Array.isArray(task.activities) ? task.activities : [],
            createdAt: task.createdAt ? new Date(task.createdAt) : serverTimestamp,
            updatedAt: serverTimestamp,
          })
          migratedCount++
        }
      }

      if (migratedCount > 0) {
        await batch.commit()
      }

      return { success: true, migratedCount, total: tasks.length }
    } catch (error) {
      console.error(`[TaskService Error] Migration batch failed for user ${uid}:`, error.message)
      throw new AppError('Task migration batch failed.', 503)
    }
  }
}

export default TaskService
