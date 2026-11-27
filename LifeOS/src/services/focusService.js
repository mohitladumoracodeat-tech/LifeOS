import { api } from './api.js'
import { auth } from './firebase.js'

const STORAGE_KEY = 'lifeos_focus_db'

function getStored() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

export const focusService = {
  async getSessions() {
    const local = getStored()
    if (auth.currentUser) {
      try {
        const res = await api.get('/focus')
        if (res.data?.status === 'success' && Array.isArray(res.data?.data?.sessions)) {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(res.data.data.sessions))
          return res.data.data.sessions
        }
      } catch {}
    }
    return local
  },

  async logSession(data) {
    const local = getStored()
    const record = {
      id: `foc-${Date.now().toString(36)}`,
      duration: Number(data.duration) || 25,
      mode: data.mode || 'Pomodoro',
      taskLinked: data.taskLinked || 'Deep Work Sprint',
      completed: true,
      createdAt: new Date().toISOString(),
    }
    const updated = [record, ...local]
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated))
    window.dispatchEvent(new CustomEvent('lifeos-focus-changed'))

    if (auth.currentUser) {
      try {
        await api.post('/focus', record)
      } catch {}
    }
    return record
  },

  async getStats() {
    const sessions = await this.getSessions()
    const totalMinutes = sessions.reduce((acc, s) => acc + (Number(s.duration) || 0), 0)
    return {
      totalMinutes,
      totalHours: Number((totalMinutes / 60).toFixed(1)),
      sessionCount: sessions.length,
      recentSessions: sessions.slice(0, 5),
    }
  },
}
