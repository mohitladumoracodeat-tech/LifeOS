import admin, { db, isFirebaseInitialized } from '../config/firebaseAdmin.js'
import { env } from '../config/env.js'
import { AppError } from '../utils/AppError.js'

const inMemoryHealthLogs = new Map()

export class HealthTelemetryService {
  static resetTestStore() {
    inMemoryHealthLogs.clear()
  }

  static async getDailyLogs(uid) {
    if (env.NODE_ENV === 'test' || !isFirebaseInitialized || !db) {
      return Array.from(inMemoryHealthLogs.values()).filter((h) => h.uid === uid).sort((a, b) => new Date(b.date) - new Date(a.date))
    }

    try {
      const snapshot = await db.collection('users').doc(uid).collection('health_logs').get()
      return snapshot.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => new Date(b.date) - new Date(a.date))
    } catch (error) {
      throw new AppError('Failed to retrieve health metrics.', 503)
    }
  }

  static async logDailyMetrics(uid, data) {
    const date = data.date || new Date().toISOString().split('T')[0]
    const id = `hlth-${date}`

    const record = {
      id,
      uid,
      date,
      waterGlasses: Number(data.waterGlasses) || 0, // standard glass = 250ml
      waterGoal: Number(data.waterGoal) || 8,
      sleepHours: Number(data.sleepHours) || 0,
      sleepQuality: data.sleepQuality || 'Good', // Excellent, Good, Fair, Poor
      exerciseMinutes: Number(data.exerciseMinutes) || 0,
      workoutType: data.workoutType || 'Strength & Conditioning',
      steps: Number(data.steps) || 0,
      notes: data.notes || '',
      updatedAt: new Date().toISOString(),
    }

    if (env.NODE_ENV === 'test' || !isFirebaseInitialized || !db) {
      inMemoryHealthLogs.set(`${uid}:${id}`, record)
      return record
    }

    try {
      await db.collection('users').doc(uid).collection('health_logs').doc(id).set(record, { merge: true })
      return record
    } catch (error) {
      throw new AppError('Failed to record health telemetry.', 503)
    }
  }

  static async getHealthSummary(uid) {
    const logs = await this.getDailyLogs(uid)
    const today = new Date().toISOString().split('T')[0]
    const todayLog = logs.find((l) => l.date === today) || {
      date: today,
      waterGlasses: 6,
      waterGoal: 8,
      sleepHours: 7.5,
      sleepQuality: 'Good',
      exerciseMinutes: 45,
      workoutType: 'Functional Strength',
      steps: 8420,
    }

    return {
      today: todayLog,
      history: logs.slice(0, 7),
    }
  }
}
