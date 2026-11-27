import admin, { db, isFirebaseInitialized } from '../config/firebaseAdmin.js'
import { env } from '../config/env.js'
import { AppError } from '../utils/AppError.js'

const inMemoryJournal = new Map()

export class JournalService {
  static resetTestStore() {
    inMemoryJournal.clear()
  }

  static normalizeTimestamps(item) {
    if (!item) return null
    return {
      ...item,
      createdAt: item.createdAt?.toDate ? item.createdAt.toDate().toISOString() : item.createdAt || new Date().toISOString(),
      updatedAt: item.updatedAt?.toDate ? item.updatedAt.toDate().toISOString() : item.updatedAt || new Date().toISOString(),
    }
  }

  static async getUserJournalEntries(uid, query = {}) {
    if (env.NODE_ENV === 'test' || !isFirebaseInitialized || !db) {
      let entries = Array.from(inMemoryJournal.values()).filter((j) => j.uid === uid)
      if (query.mood) entries = entries.filter((j) => j.mood === query.mood)
      return entries.sort((a, b) => new Date(b.date || b.createdAt) - new Date(a.date || a.createdAt))
    }

    try {
      const snapshot = await db.collection('users').doc(uid).collection('journal').get()
      let entries = snapshot.docs.map((doc) => this.normalizeTimestamps({ id: doc.id, ...doc.data() }))
      if (query.mood) entries = entries.filter((j) => j.mood === query.mood)
      return entries.sort((a, b) => new Date(b.date || b.createdAt) - new Date(a.date || a.createdAt))
    } catch (error) {
      console.error(`[JournalService] Failed to fetch journal for ${uid}:`, error.message)
      throw new AppError('Unable to retrieve journal entries from database.', 503)
    }
  }

  static async getUserJournalById(uid, entryId) {
    if (env.NODE_ENV === 'test' || !isFirebaseInitialized || !db) {
      const entry = inMemoryJournal.get(`${uid}:${entryId}`)
      if (!entry || entry.uid !== uid) {
        throw new AppError(`Journal entry with id "${entryId}" not found.`, 404)
      }
      return entry
    }

    try {
      const doc = await db.collection('users').doc(uid).collection('journal').doc(entryId).get()
      if (!doc.exists) {
        throw new AppError(`Journal entry with id "${entryId}" not found.`, 404)
      }
      const data = doc.data()
      if (data.uid && data.uid !== uid) {
        throw new AppError('Access to journal entry forbidden.', 403)
      }
      return this.normalizeTimestamps({ id: doc.id, ...data })
    } catch (error) {
      if (error instanceof AppError) throw error
      console.error(`[JournalService] Failed to fetch journal entry ${entryId}:`, error.message)
      throw new AppError('Database retrieval failed.', 503)
    }
  }

  static async createJournalEntry(uid, data) {
    const nowIso = new Date().toISOString()
    const id = data.id || `jn-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 7)}`

    const entryRecord = {
      id,
      uid,
      title: (data.title || 'Daily Log & Reflection').trim(),
      date: data.date || nowIso.split('T')[0],
      mood: data.mood || 'Focused', // Focused, Energized, Calm, Reflective, Fatigued
      energy: Number(data.energy) || 8, // 1 to 10
      gratitude: Array.isArray(data.gratitude) ? data.gratitude : (data.gratitude ? [data.gratitude] : []),
      highlights: data.highlights || '',
      lessons: data.lessons || '',
      reflection: data.reflection || '',
      createdAt: data.createdAt || nowIso,
      updatedAt: nowIso,
    }

    if (env.NODE_ENV === 'test' || !isFirebaseInitialized || !db) {
      inMemoryJournal.set(`${uid}:${id}`, entryRecord)
      return entryRecord
    }

    try {
      await db.collection('users').doc(uid).collection('journal').doc(id).set({
        ...entryRecord,
        createdAt: admin.firestore.Timestamp.fromDate(new Date(entryRecord.createdAt)),
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      })
      return entryRecord
    } catch (error) {
      console.error(`[JournalService] Failed to create journal entry:`, error.message)
      throw new AppError('Database write failed during journal creation.', 503)
    }
  }

  static async updateJournalEntry(uid, entryId, updates) {
    const existing = await this.getUserJournalById(uid, entryId)
    const nowIso = new Date().toISOString()

    const updated = {
      ...existing,
      ...updates,
      updatedAt: nowIso,
    }

    if (env.NODE_ENV === 'test' || !isFirebaseInitialized || !db) {
      inMemoryJournal.set(`${uid}:${entryId}`, updated)
      return updated
    }

    try {
      const docRef = db.collection('users').doc(uid).collection('journal').doc(entryId)
      const firestoreUpdates = {
        ...updates,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      }
      delete firestoreUpdates.id
      delete firestoreUpdates.uid

      await docRef.update(firestoreUpdates)
      return updated
    } catch (error) {
      console.error(`[JournalService] Failed to update journal ${entryId}:`, error.message)
      throw new AppError('Database update failed.', 503)
    }
  }

  static async deleteJournalEntry(uid, entryId) {
    await this.getUserJournalById(uid, entryId)

    if (env.NODE_ENV === 'test' || !isFirebaseInitialized || !db) {
      inMemoryJournal.delete(`${uid}:${entryId}`)
      return { success: true }
    }

    try {
      await db.collection('users').doc(uid).collection('journal').doc(entryId).delete()
      return { success: true }
    } catch (error) {
      console.error(`[JournalService] Failed to delete journal ${entryId}:`, error.message)
      throw new AppError('Database delete failed.', 503)
    }
  }

  static async batchMigrate(uid, entries = []) {
    if (!Array.isArray(entries) || entries.length === 0) return { migrated: 0 }
    let count = 0
    for (const e of entries) {
      await this.createJournalEntry(uid, e)
      count++
    }
    return { migrated: count }
  }
}
