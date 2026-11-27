import { api } from './api.js'
import { auth } from './firebase.js'

const STORAGE_KEY = 'lifeos_notes_db'

const INITIAL_NOTES = [
  {
    id: 'nt-1',
    title: 'First Principles: Mental Models & Systems Architecture',
    content: '1. Inversion: Figure out what you want to avoid.\n2. Second-Order Thinking: And then what?\n3. Compounding: Tiny marginal gains multiplied by time equal astronomical results.',
    category: 'Philosophy',
    tags: ['Mindset', 'Systems', 'Cognition'],
    isPinned: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'nt-2',
    title: 'LifeOS Production Deployment Checklist',
    content: '- Verify Cloud Firestore native multi-region security rules\n- Optimize Vite production chunk splits\n- Configure custom domain and SSL certificates\n- Run Lighthouse accessibility audit (score > 95)',
    category: 'Engineering',
    tags: ['Cloud', 'DevOps', 'Frontend'],
    isPinned: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'nt-3',
    title: 'High-Performance Executive Protocol',
    content: 'Sleep > 7.5 hours. Zone 2 training 3x weekly. 2x 90m deep work blocks before checking communication channels.',
    category: 'Health',
    tags: ['Productivity', 'Circadian'],
    isPinned: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
]

function getStored() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_NOTES))
      return INITIAL_NOTES
    }
    return JSON.parse(raw)
  } catch {
    return INITIAL_NOTES
  }
}

function saveStored(notes) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(notes))
    window.dispatchEvent(new CustomEvent('lifeos-notes-changed'))
  } catch {}
}

export const noteService = {
  async getNotes(params = {}) {
    const local = getStored()
    if (auth.currentUser) {
      try {
        const res = await api.get('/notes', { params })
        if (res.data?.status === 'success' && Array.isArray(res.data?.data?.notes)) {
          saveStored(res.data.data.notes)
          return res.data.data.notes
        }
      } catch {}
    }
    return local
  },

  async createNote(data) {
    const local = getStored()
    const now = new Date().toISOString()
    const newNote = {
      id: `nt-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 6)}`,
      title: data.title || 'Untitled Note',
      content: data.content || '',
      category: data.category || 'Personal',
      tags: Array.isArray(data.tags) ? data.tags : [],
      isPinned: Boolean(data.isPinned),
      createdAt: now,
      updatedAt: now,
    }
    const updated = [newNote, ...local]
    saveStored(updated)

    if (auth.currentUser) {
      try {
        const res = await api.post('/notes', newNote)
        if (res.data?.data?.note) return res.data.data.note
      } catch {}
    }
    return newNote
  },

  async updateNote(id, updates) {
    const local = getStored()
    const updated = local.map((n) => (n.id === id ? { ...n, ...updates, updatedAt: new Date().toISOString() } : n))
    saveStored(updated)

    if (auth.currentUser) {
      try {
        await api.patch(`/notes/${id}`, updates)
      } catch {}
    }
    return updated.find((n) => n.id === id)
  },

  async deleteNote(id) {
    const local = getStored()
    const filtered = local.filter((n) => n.id !== id)
    saveStored(filtered)

    if (auth.currentUser) {
      try {
        await api.delete(`/notes/${id}`)
      } catch {}
    }
    return true
  },
}
