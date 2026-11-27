import { api } from './api.js'
import { auth } from './firebase.js'

const STORAGE_KEY = 'lifeos_reminders_db'

const INITIAL_REMINDERS = [
  { id: 'rem-1', title: 'Submit Quarterly SaaS Telemetry Report', dueTime: '05:00 PM', dueDate: 'Today', priority: 'high', completed: false },
  { id: 'rem-2', title: 'Electrolyte & Hydration Re-up', dueTime: '02:00 PM', dueDate: 'Today', priority: 'medium', completed: true },
  { id: 'rem-3', title: 'Backup Encrypted Vault & Config', dueTime: '08:00 PM', dueDate: 'Sunday', priority: 'low', completed: false },
]

function getStored() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_REMINDERS))
      return INITIAL_REMINDERS
    }
    return JSON.parse(raw)
  } catch {
    return INITIAL_REMINDERS
  }
}

export const reminderService = {
  async getReminders() {
    const local = getStored()
    if (auth.currentUser) {
      try {
        const res = await api.get('/reminders')
        if (res.data?.status === 'success' && Array.isArray(res.data?.data?.reminders)) {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(res.data.data.reminders))
          return res.data.data.reminders
        }
      } catch {}
    }
    return local
  },

  async createReminder(data) {
    const local = getStored()
    const newRem = {
      id: `rem-${Date.now().toString(36)}`,
      title: data.title,
      dueTime: data.dueTime || '12:00 PM',
      dueDate: data.dueDate || 'Today',
      priority: data.priority || 'medium',
      completed: false,
    }
    const updated = [newRem, ...local]
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated))
    window.dispatchEvent(new CustomEvent('lifeos-reminders-changed'))

    if (auth.currentUser) {
      try {
        await api.post('/reminders', newRem)
      } catch {}
    }
    return newRem
  },

  async toggleReminder(id) {
    const local = getStored()
    const updated = local.map((r) => (r.id === id ? { ...r, completed: !r.completed } : r))
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated))
    window.dispatchEvent(new CustomEvent('lifeos-reminders-changed'))

    if (auth.currentUser) {
      try {
        await api.patch(`/reminders/${id}/toggle`)
      } catch {}
    }
    return updated.find((r) => r.id === id)
  },

  async deleteReminder(id) {
    const local = getStored()
    const filtered = local.filter((r) => r.id !== id)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered))
    window.dispatchEvent(new CustomEvent('lifeos-reminders-changed'))

    if (auth.currentUser) {
      try {
        await api.delete(`/reminders/${id}`)
      } catch {}
    }
    return true
  },
}
