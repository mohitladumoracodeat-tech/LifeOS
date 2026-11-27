import admin, { db, isFirebaseInitialized } from '../config/firebaseAdmin.js'
import { env } from '../config/env.js'
import { AppError } from '../utils/AppError.js'

const inMemoryNotes = new Map()

export class NoteService {
  static resetTestStore() {
    inMemoryNotes.clear()
  }

  static normalizeTimestamps(item) {
    if (!item) return null
    return {
      ...item,
      createdAt: item.createdAt?.toDate ? item.createdAt.toDate().toISOString() : item.createdAt || new Date().toISOString(),
      updatedAt: item.updatedAt?.toDate ? item.updatedAt.toDate().toISOString() : item.updatedAt || new Date().toISOString(),
    }
  }

  static async getUserNotes(uid, query = {}) {
    if (env.NODE_ENV === 'test' || !isFirebaseInitialized || !db) {
      let notes = Array.from(inMemoryNotes.values()).filter((n) => n.uid === uid)
      if (query.category) notes = notes.filter((n) => n.category === query.category)
      if (query.isPinned !== undefined) notes = notes.filter((n) => Boolean(n.isPinned) === (query.isPinned === 'true'))
      return notes.sort((a, b) => (b.isPinned ? 1 : 0) - (a.isPinned ? 1 : 0) || new Date(b.updatedAt) - new Date(a.updatedAt))
    }

    try {
      const snapshot = await db.collection('users').doc(uid).collection('notes').get()
      let notes = snapshot.docs.map((doc) => this.normalizeTimestamps({ id: doc.id, ...doc.data() }))
      if (query.category) notes = notes.filter((n) => n.category === query.category)
      if (query.isPinned !== undefined) notes = notes.filter((n) => Boolean(n.isPinned) === (query.isPinned === 'true'))
      return notes.sort((a, b) => (b.isPinned ? 1 : 0) - (a.isPinned ? 1 : 0) || new Date(b.updatedAt) - new Date(a.updatedAt))
    } catch (error) {
      console.error(`[NoteService] Failed to fetch notes for ${uid}:`, error.message)
      throw new AppError('Unable to retrieve notes from database.', 503)
    }
  }

  static async getUserNoteById(uid, noteId) {
    if (env.NODE_ENV === 'test' || !isFirebaseInitialized || !db) {
      const note = inMemoryNotes.get(`${uid}:${noteId}`)
      if (!note || note.uid !== uid) {
        throw new AppError(`Note with id "${noteId}" not found.`, 404)
      }
      return note
    }

    try {
      const doc = await db.collection('users').doc(uid).collection('notes').doc(noteId).get()
      if (!doc.exists) {
        throw new AppError(`Note with id "${noteId}" not found.`, 404)
      }
      const data = doc.data()
      if (data.uid && data.uid !== uid) {
        throw new AppError('Access to note forbidden.', 403)
      }
      return this.normalizeTimestamps({ id: doc.id, ...data })
    } catch (error) {
      if (error instanceof AppError) throw error
      console.error(`[NoteService] Failed to fetch note ${noteId}:`, error.message)
      throw new AppError('Database retrieval failed.', 503)
    }
  }

  static async createNote(uid, data) {
    const nowIso = new Date().toISOString()
    const id = data.id || `nt-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 7)}`

    const noteRecord = {
      id,
      uid,
      title: (data.title || 'Untitled Note').trim(),
      content: data.content || '',
      category: data.category || 'Personal',
      tags: Array.isArray(data.tags) ? data.tags : [],
      isPinned: Boolean(data.isPinned),
      createdAt: data.createdAt || nowIso,
      updatedAt: nowIso,
    }

    if (env.NODE_ENV === 'test' || !isFirebaseInitialized || !db) {
      inMemoryNotes.set(`${uid}:${id}`, noteRecord)
      return noteRecord
    }

    try {
      await db.collection('users').doc(uid).collection('notes').doc(id).set({
        ...noteRecord,
        createdAt: admin.firestore.Timestamp.fromDate(new Date(noteRecord.createdAt)),
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      })
      return noteRecord
    } catch (error) {
      console.error(`[NoteService] Failed to create note:`, error.message)
      throw new AppError('Database write failed during note creation.', 503)
    }
  }

  static async updateNote(uid, noteId, updates) {
    const existing = await this.getUserNoteById(uid, noteId)
    const nowIso = new Date().toISOString()

    const updated = {
      ...existing,
      ...updates,
      updatedAt: nowIso,
    }

    if (env.NODE_ENV === 'test' || !isFirebaseInitialized || !db) {
      inMemoryNotes.set(`${uid}:${noteId}`, updated)
      return updated
    }

    try {
      const docRef = db.collection('users').doc(uid).collection('notes').doc(noteId)
      const firestoreUpdates = {
        ...updates,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      }
      delete firestoreUpdates.id
      delete firestoreUpdates.uid

      await docRef.update(firestoreUpdates)
      return updated
    } catch (error) {
      console.error(`[NoteService] Failed to update note ${noteId}:`, error.message)
      throw new AppError('Database update failed.', 503)
    }
  }

  static async deleteNote(uid, noteId) {
    await this.getUserNoteById(uid, noteId)

    if (env.NODE_ENV === 'test' || !isFirebaseInitialized || !db) {
      inMemoryNotes.delete(`${uid}:${noteId}`)
      return { success: true }
    }

    try {
      await db.collection('users').doc(uid).collection('notes').doc(noteId).delete()
      return { success: true }
    } catch (error) {
      console.error(`[NoteService] Failed to delete note ${noteId}:`, error.message)
      throw new AppError('Database delete failed.', 503)
    }
  }

  static async batchMigrate(uid, notes = []) {
    if (!Array.isArray(notes) || notes.length === 0) return { migrated: 0 }
    let count = 0
    for (const n of notes) {
      await this.createNote(uid, n)
      count++
    }
    return { migrated: count }
  }
}
