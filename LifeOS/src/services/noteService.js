import { api } from './api.js'
import { auth } from './firebase.js'

const STORAGE_KEY = 'lifeos_notes_db'
const FOLDERS_KEY = 'lifeos_note_folders_db'

const INITIAL_NOTES = [
  {
    id: 'nt-1',
    title: 'First Principles: Mental Models & Systems Architecture',
    content:
      '<p>1. <strong>Inversion:</strong> Figure out what you want to avoid.</p><p>2. <strong>Second-Order Thinking:</strong> And then what?</p><p>3. <strong>Compounding:</strong> Tiny marginal gains multiplied by time equal astronomical results.</p>',
    category: 'Philosophy',
    tags: ['Mindset', 'Systems', 'Cognition'],
    isPinned: true,
    isFavorite: true,
    isArchived: false,
    isDeleted: false,
    folderId: null,
    color: 'default',
    linkedItems: { tasks: [], goals: [], events: [] },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'nt-2',
    title: 'LifeOS Production Deployment Checklist',
    content:
      '<ul><li>Verify Cloud Firestore native multi-region security rules</li><li>Optimize Vite production chunk splits</li><li>Configure custom domain and SSL certificates</li><li>Run Lighthouse accessibility audit (score &gt; 95)</li></ul>',
    category: 'Engineering',
    tags: ['Cloud', 'DevOps', 'Frontend'],
    isPinned: true,
    isFavorite: false,
    isArchived: false,
    isDeleted: false,
    folderId: null,
    color: 'sage',
    linkedItems: { tasks: [], goals: [], events: [] },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'nt-3',
    title: 'High-Performance Executive Protocol',
    content:
      '<p>Sleep &gt; 7.5 hours. Zone 2 training 3x weekly. 2x 90m deep work blocks before checking communication channels.</p>',
    category: 'Health',
    tags: ['Productivity', 'Circadian'],
    isPinned: false,
    isFavorite: false,
    isArchived: false,
    isDeleted: false,
    folderId: null,
    color: 'default',
    linkedItems: { tasks: [], goals: [], events: [] },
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
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : INITIAL_NOTES
  } catch {
    return INITIAL_NOTES
  }
}

function saveStored(notes) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(notes))
    window.dispatchEvent(new CustomEvent('lifeos-notes-changed'))
  } catch {
    // ignore storage quota errors
  }
}

function getStoredFolders() {
  try {
    const raw = localStorage.getItem(FOLDERS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function saveStoredFolders(folders) {
  try {
    localStorage.setItem(FOLDERS_KEY, JSON.stringify(folders))
  } catch {
    // ignore
  }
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
      } catch {
        // fallback to local
      }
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
      isFavorite: Boolean(data.isFavorite),
      isArchived: Boolean(data.isArchived),
      isDeleted: false,
      deletedAt: null,
      folderId: data.folderId || null,
      color: data.color || 'default',
      linkedItems: data.linkedItems || { tasks: [], goals: [], events: [] },
      createdAt: now,
      updatedAt: now,
    }
    const updated = [newNote, ...local]
    saveStored(updated)

    if (auth.currentUser) {
      try {
        const res = await api.post('/notes', newNote)
        if (res.data?.data?.note) return res.data.data.note
      } catch {
        // stored locally
      }
    }
    return newNote
  },

  async updateNote(id, updates) {
    const local = getStored()
    const now = new Date().toISOString()
    const updated = local.map((n) =>
      n.id === id ? { ...n, ...updates, updatedAt: now } : n
    )
    saveStored(updated)

    if (auth.currentUser) {
      try {
        await api.patch(`/notes/${id}`, updates)
      } catch {
        // stored locally
      }
    }
    return updated.find((n) => n.id === id)
  },

  async duplicateNote(note) {
    if (!note) return null
    return this.createNote({
      title: `${note.title || 'Untitled Note'} (Copy)`,
      content: note.content || '',
      category: note.category || 'Personal',
      tags: Array.isArray(note.tags) ? [...note.tags] : [],
      isPinned: false,
      isFavorite: Boolean(note.isFavorite),
      isArchived: false,
      folderId: note.folderId || null,
      color: note.color || 'default',
      linkedItems: note.linkedItems || { tasks: [], goals: [], events: [] },
    })
  },

  async softDeleteNote(id) {
    return this.updateNote(id, {
      isDeleted: true,
      deletedAt: new Date().toISOString(),
      isPinned: false,
    })
  },

  async restoreNote(id) {
    return this.updateNote(id, {
      isDeleted: false,
      deletedAt: null,
      isArchived: false,
    })
  },

  async deleteNote(id) {
    const local = getStored()
    const filtered = local.filter((n) => n.id !== id)
    saveStored(filtered)

    if (auth.currentUser) {
      try {
        await api.delete(`/notes/${id}`)
      } catch {
        // removed locally
      }
    }
    return true
  },

  // Folders & Subfolders
  getFolders() {
    return getStoredFolders()
  },

  createFolder(name, parentId = null) {
    const folders = getStoredFolders()
    const newFolder = {
      id: `fld-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 5)}`,
      name: name.trim(),
      parentId: parentId || null,
      createdAt: new Date().toISOString(),
    }
    const next = [...folders, newFolder]
    saveStoredFolders(next)
    return newFolder
  },

  renameFolder(id, name) {
    const folders = getStoredFolders()
    const next = folders.map((f) => (f.id === id ? { ...f, name: name.trim() } : f))
    saveStoredFolders(next)
    return next
  },

  deleteFolder(id) {
    const folders = getStoredFolders()
    // Collect folder + nested subfolders
    const toRemove = new Set([id])
    let added = true
    while (added) {
      added = false
      for (const f of folders) {
        if (f.parentId && toRemove.has(f.parentId) && !toRemove.has(f.id)) {
          toRemove.add(f.id)
          added = true
        }
      }
    }
    const nextFolders = folders.filter((f) => !toRemove.has(f.id))
    saveStoredFolders(nextFolders)

    // Preserve all notes by moving them to Root (folderId: null)
    const notes = getStored()
    const nextNotes = notes.map((n) =>
      toRemove.has(n.folderId) ? { ...n, folderId: null } : n
    )
    saveStored(nextNotes)
    return { nextFolders, nextNotes }
  },
}
