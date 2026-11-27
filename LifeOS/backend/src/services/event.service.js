import admin, { db, isFirebaseInitialized } from '../config/firebaseAdmin.js'
import { env } from '../config/env.js'
import { AppError } from '../utils/AppError.js'

const inMemoryEvents = new Map()

export class EventService {
  static resetTestStore() {
    inMemoryEvents.clear()
  }

  static normalizeTimestamps(item) {
    if (!item) return null
    return {
      ...item,
      createdAt: item.createdAt?.toDate ? item.createdAt.toDate().toISOString() : item.createdAt || new Date().toISOString(),
      updatedAt: item.updatedAt?.toDate ? item.updatedAt.toDate().toISOString() : item.updatedAt || new Date().toISOString(),
    }
  }

  static async getUserEvents(uid, query = {}) {
    if (env.NODE_ENV === 'test' || !isFirebaseInitialized || !db) {
      let events = Array.from(inMemoryEvents.values()).filter((e) => e.uid === uid)
      if (query.type) events = events.filter((e) => e.type === query.type)
      return events.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    }

    try {
      const snapshot = await db.collection('users').doc(uid).collection('events').get()
      let events = snapshot.docs.map((doc) => this.normalizeTimestamps({ id: doc.id, ...doc.data() }))
      if (query.type) events = events.filter((e) => e.type === query.type)
      return events.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    } catch (error) {
      console.error(`[EventService] Failed to fetch events for ${uid}:`, error.message)
      throw new AppError('Unable to retrieve events from database.', 503)
    }
  }

  static async getUserEventById(uid, eventId) {
    if (env.NODE_ENV === 'test' || !isFirebaseInitialized || !db) {
      const event = inMemoryEvents.get(`${uid}:${eventId}`)
      if (!event || event.uid !== uid) {
        throw new AppError(`Event with id "${eventId}" not found.`, 404)
      }
      return event
    }

    try {
      const doc = await db.collection('users').doc(uid).collection('events').doc(eventId).get()
      if (!doc.exists) {
        throw new AppError(`Event with id "${eventId}" not found.`, 404)
      }
      const data = doc.data()
      if (data.uid && data.uid !== uid) {
        throw new AppError('Access to event forbidden.', 403)
      }
      return this.normalizeTimestamps({ id: doc.id, ...data })
    } catch (error) {
      if (error instanceof AppError) throw error
      console.error(`[EventService] Failed to fetch event ${eventId}:`, error.message)
      throw new AppError('Database retrieval failed.', 503)
    }
  }

  static async createEvent(uid, data) {
    const nowIso = new Date().toISOString()
    const id = data.id || `ev-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 7)}`

    const eventRecord = {
      id,
      uid,
      title: data.title.trim(),
      time: data.time || '10:00 AM',
      date: data.date || 'Today',
      duration: data.duration || '30m',
      type: data.type || 'Work',
      location: data.location || 'Virtual Matrix',
      description: data.description || '',
      allDay: Boolean(data.allDay),
      createdAt: data.createdAt || nowIso,
      updatedAt: nowIso,
    }

    if (env.NODE_ENV === 'test' || !isFirebaseInitialized || !db) {
      inMemoryEvents.set(`${uid}:${id}`, eventRecord)
      return eventRecord
    }

    try {
      await db.collection('users').doc(uid).collection('events').doc(id).set({
        ...eventRecord,
        createdAt: admin.firestore.Timestamp.fromDate(new Date(eventRecord.createdAt)),
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      })
      return eventRecord
    } catch (error) {
      console.error(`[EventService] Failed to create event:`, error.message)
      throw new AppError('Database write failed during event creation.', 503)
    }
  }

  static async updateEvent(uid, eventId, updates) {
    const existing = await this.getUserEventById(uid, eventId)
    const nowIso = new Date().toISOString()

    const updated = {
      ...existing,
      ...updates,
      updatedAt: nowIso,
    }

    if (env.NODE_ENV === 'test' || !isFirebaseInitialized || !db) {
      inMemoryEvents.set(`${uid}:${eventId}`, updated)
      return updated
    }

    try {
      const docRef = db.collection('users').doc(uid).collection('events').doc(eventId)
      const firestoreUpdates = {
        ...updates,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      }
      delete firestoreUpdates.id
      delete firestoreUpdates.uid

      await docRef.update(firestoreUpdates)
      return updated
    } catch (error) {
      console.error(`[EventService] Failed to update event ${eventId}:`, error.message)
      throw new AppError('Database update failed.', 503)
    }
  }

  static async deleteEvent(uid, eventId) {
    await this.getUserEventById(uid, eventId)

    if (env.NODE_ENV === 'test' || !isFirebaseInitialized || !db) {
      inMemoryEvents.delete(`${uid}:${eventId}`)
      return { success: true }
    }

    try {
      await db.collection('users').doc(uid).collection('events').doc(eventId).delete()
      return { success: true }
    } catch (error) {
      console.error(`[EventService] Failed to delete event ${eventId}:`, error.message)
      throw new AppError('Database delete failed.', 503)
    }
  }

  static async batchMigrate(uid, events = []) {
    if (!Array.isArray(events) || events.length === 0) return { migrated: 0 }
    let count = 0
    for (const e of events) {
      await this.createEvent(uid, e)
      count++
    }
    return { migrated: count }
  }
}
