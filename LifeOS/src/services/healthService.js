import { api } from './api.js'
import { auth } from './firebase.js'

const STORAGE_KEY = 'lifeos_health_db'

const DEFAULT_METRICS = {
  waterGlasses: 6,
  waterGoal: 8,
  sleepHours: 7.5,
  sleepQuality: 'Good',
  exerciseMinutes: 45,
  workoutType: 'Functional Strength',
  steps: 8420,
}

function getStored() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : DEFAULT_METRICS
  } catch {
    return DEFAULT_METRICS
  }
}

export const healthService = {
  async getSummary() {
    const local = getStored()
    if (auth.currentUser) {
      try {
        const res = await api.get('/health-telemetry/summary')
        if (res.data?.status === 'success' && res.data?.data?.summary) {
          return res.data.data.summary
        }
      } catch {}
    }
    return { today: local, history: [] }
  },

  async logMetrics(metrics) {
    const current = getStored()
    const updated = { ...current, ...metrics, updatedAt: new Date().toISOString() }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated))
    window.dispatchEvent(new CustomEvent('lifeos-health-changed'))

    if (auth.currentUser) {
      try {
        await api.post('/health-telemetry', updated)
      } catch {}
    }
    return updated
  },
}
