import { api } from './api.js'
import { auth } from './firebase.js'

const STORAGE_KEY = 'lifeos_journal_db'

const INITIAL_JOURNAL = [
  {
    id: 'jn-1',
    title: 'Deep Execution & Mental Clarity Calibration',
    date: new Date().toISOString().split('T')[0],
    mood: 'Focused',
    energy: 9,
    gratitude: ['Health and uninterrupted focus time', 'Ability to construct resilient software systems', 'Supportive network'],
    highlights: 'Shipped comprehensive cloud database foundation and connected Firebase backend.',
    lessons: 'Consistent small iterations compound much faster than chaotic sporadic sprints.',
    reflection: 'Maintained deep calm throughout complex problem-solving. Energy sustained through structured hydration.',
    createdAt: new Date().toISOString(),
  },
]

function getStored() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_JOURNAL))
      return INITIAL_JOURNAL
    }
    return JSON.parse(raw)
  } catch {
    return INITIAL_JOURNAL
  }
}

function saveStored(entries) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries))
    window.dispatchEvent(new CustomEvent('lifeos-journal-changed'))
  } catch {}
}

export const journalService = {
  async getEntries(params = {}) {
    const local = getStored()
    if (auth.currentUser) {
      try {
        const res = await api.get('/journal', { params })
        if (res.data?.status === 'success' && Array.isArray(res.data?.data?.entries)) {
          saveStored(res.data.data.entries)
          return res.data.data.entries
        }
      } catch {}
    }
    return local
  },

  async createEntry(data) {
    const local = getStored()
    const now = new Date().toISOString()
    const newEntry = {
      id: `jn-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 6)}`,
      title: data.title || 'Daily Log & Reflection',
      date: data.date || now.split('T')[0],
      mood: data.mood || 'Focused',
      energy: Number(data.energy) || 8,
      gratitude: Array.isArray(data.gratitude) ? data.gratitude : [data.gratitude || 'Clear mind'],
      highlights: data.highlights || '',
      lessons: data.lessons || '',
      reflection: data.reflection || '',
      createdAt: now,
      updatedAt: now,
    }
    const updated = [newEntry, ...local]
    saveStored(updated)

    if (auth.currentUser) {
      try {
        const res = await api.post('/journal', newEntry)
        if (res.data?.data?.entry) return res.data.data.entry
      } catch {}
    }
    return newEntry
  },

  async deleteEntry(id) {
    const local = getStored()
    const filtered = local.filter((e) => e.id !== id)
    saveStored(filtered)

    if (auth.currentUser) {
      try {
        await api.delete(`/journal/${id}`)
      } catch {}
    }
    return true
  },
}
