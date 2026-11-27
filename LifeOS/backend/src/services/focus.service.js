import admin, { db, isFirebaseInitialized } from '../config/firebaseAdmin.js'
import { env } from '../config/env.js'
import { AppError } from '../utils/AppError.js'

const inMemorySessions = new Map()

export class FocusService {
  static resetTestStore() {
    inMemorySessions.clear()
  }

  static async getUserSessions(uid) {
    if (env.NODE_ENV === 'test' || !isFirebaseInitialized || !db) {
      return Array.from(inMemorySessions.values()).filter((s) => s.uid === uid).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    }

    try {
      const snapshot = await db.collection('users').doc(uid).collection('focus_sessions').get()
      return snapshot.docs.map((d) => ({
        id: d.id,
        ...d.data(),
        createdAt: d.data().createdAt?.toDate ? d.data().createdAt.toDate().toISOString() : d.data().createdAt || new Date().toISOString(),
      })).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    } catch (error) {
      throw new AppError('Failed to fetch focus sessions.', 503)
    }
  }

  static async logSession(uid, data) {
    const nowIso = new Date().toISOString()
    const id = `foc-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 6)}`
    const record = {
      id,
      uid,
      duration: Number(data.duration) || 25, // minutes
      mode: data.mode || 'Pomodoro',
      taskLinked: data.taskLinked || 'Deep Work Protocol',
      completed: data.completed !== undefined ? Boolean(data.completed) : true,
      notes: data.notes || '',
      createdAt: nowIso,
    }

    if (env.NODE_ENV === 'test' || !isFirebaseInitialized || !db) {
      inMemorySessions.set(`${uid}:${id}`, record)
      return record
    }

    try {
      await db.collection('users').doc(uid).collection('focus_sessions').doc(id).set({
        ...record,
        createdAt: admin.firestore.Timestamp.fromDate(new Date(nowIso)),
      })
      return record
    } catch (error) {
      throw new AppError('Failed to log focus session.', 503)
    }
  }

  static async getFocusStats(uid) {
    const sessions = await this.getUserSessions(uid)
    const totalMinutes = sessions.reduce((acc, s) => acc + (Number(s.duration) || 0), 0)
    const completedSessions = sessions.filter((s) => s.completed).length

    return {
      totalMinutes,
      totalHours: Number((totalMinutes / 60).toFixed(1)),
      sessionCount: sessions.length,
      completedSessions,
      recentSessions: sessions.slice(0, 10),
    }
  }
}
