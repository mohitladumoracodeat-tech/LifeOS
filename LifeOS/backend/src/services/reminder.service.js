import admin, { db, isFirebaseInitialized } from '../config/firebaseAdmin.js'
import { env } from '../config/env.js'
import { AppError } from '../utils/AppError.js'

const inMemoryReminders = new Map()

export class ReminderService {
  static resetTestStore() {
    inMemoryReminders.clear()
  }

  static async getUserReminders(uid) {
    if (env.NODE_ENV === 'test' || !isFirebaseInitialized || !db) {
      return Array.from(inMemoryReminders.values()).filter((r) => r.uid === uid).sort((a, b) => (a.completed ? 1 : 0) - (b.completed ? 1 : 0) || new Date(a.dueTime) - new Date(b.dueTime))
    }

    try {
      const snapshot = await db.collection('users').doc(uid).collection('reminders').get()
      return snapshot.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (a.completed ? 1 : 0) - (b.completed ? 1 : 0))
    } catch (error) {
      throw new AppError('Failed to fetch reminders.', 503)
    }
  }

  static async createReminder(uid, data) {
    const id = data.id || `rem-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 6)}`
    const record = {
      id,
      uid,
      title: (data.title || 'Reminder').trim(),
      dueTime: data.dueTime || '12:00 PM',
      dueDate: data.dueDate || new Date().toISOString().split('T')[0],
      priority: data.priority || 'medium',
      completed: Boolean(data.completed),
      createdAt: new Date().toISOString(),
    }

    if (env.NODE_ENV === 'test' || !isFirebaseInitialized || !db) {
      inMemoryReminders.set(`${uid}:${id}`, record)
      return record
    }

    try {
      await db.collection('users').doc(uid).collection('reminders').doc(id).set(record)
      return record
    } catch (error) {
      throw new AppError('Failed to create reminder.', 503)
    }
  }

  static async toggleReminder(uid, reminderId) {
    if (env.NODE_ENV === 'test' || !isFirebaseInitialized || !db) {
      const rem = inMemoryReminders.get(`${uid}:${reminderId}`)
      if (!rem) throw new AppError('Reminder not found.', 404)
      rem.completed = !rem.completed
      inMemoryReminders.set(`${uid}:${reminderId}`, rem)
      return rem
    }

    try {
      const ref = db.collection('users').doc(uid).collection('reminders').doc(reminderId)
      const doc = await ref.get()
      if (!doc.exists) throw new AppError('Reminder not found.', 404)
      const completed = !doc.data().completed
      await ref.update({ completed })
      return { id: reminderId, ...doc.data(), completed }
    } catch (error) {
      throw new AppError('Failed to update reminder.', 503)
    }
  }

  static async deleteReminder(uid, reminderId) {
    if (env.NODE_ENV === 'test' || !isFirebaseInitialized || !db) {
      inMemoryReminders.delete(`${uid}:${reminderId}`)
      return { success: true }
    }

    try {
      await db.collection('users').doc(uid).collection('reminders').doc(reminderId).delete()
      return { success: true }
    } catch (error) {
      throw new AppError('Failed to delete reminder.', 503)
    }
  }
}
