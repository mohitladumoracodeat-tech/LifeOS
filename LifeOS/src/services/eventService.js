/**
 * eventService.js
 * Frontend Service for Calendar Events with Cloud Sync and LocalStorage resilience.
 */

import { api } from './api.js'
import { auth } from './firebase.js'

const STORAGE_KEY = 'lifeos_events_db'
const MIGRATION_PREFIX = 'lifeos_events_migrated_'

const INITIAL_EVENTS = [
  {
    id: 'ev-1',
    title: 'LifeOS Architecture Review & Telemetry Audit',
    time: '04:30 PM',
    date: 'Today',
    duration: '45m',
    type: 'Work',
    location: 'Virtual Matrix',
    description: 'Comprehensive review of microservices, cloud database sync, and UI responsiveness.',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'ev-2',
    title: 'Functional Movement & Mobility Protocol',
    time: '06:00 PM',
    date: 'Today',
    duration: '60m',
    type: 'Health',
    location: 'Athletic Center',
    description: 'Thoracic mobility sequence, core stability, and zone 2 aerobic conditioning.',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'ev-3',
    title: 'Distributed Systems & Microservices Seminar',
    time: '08:00 PM',
    date: 'Tomorrow',
    duration: '40m',
    type: 'Learning',
    location: 'Knowledge Vault',
    description: 'Advanced patterns for event-driven architectures and distributed resilience.',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'ev-4',
    title: 'Weekly Life Operating System Calibration',
    time: '10:00 AM',
    date: 'Sunday',
    duration: '60m',
    type: 'Strategy',
    location: 'Personal HQ',
    description: 'Quarterly OKR review, habit calibration, and priority matrix re-weighting.',
    createdAt: new Date().toISOString(),
  },
]

function emitEventsChanged() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('lifeos-events-changed'))
  }
}

function getSafeStorage() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) return window.localStorage
    if (typeof localStorage !== 'undefined') return localStorage
  } catch { }
  return null
}

function getStoredEvents() {
  const storage = getSafeStorage()
  try {
    const raw = storage ? storage.getItem(STORAGE_KEY) : null
    if (raw === null) {
      if (storage) storage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_EVENTS))
      return INITIAL_EVENTS
    }
    if (!raw.trim()) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch (err) {
    console.error('[eventService] Error reading events from localStorage:', err)
    return []
  }
}

function saveStoredEvents(events) {
  const storage = getSafeStorage()
  try {
    if (storage) {
      storage.setItem(STORAGE_KEY, JSON.stringify(Array.isArray(events) ? events : []))
    }
    emitEventsChanged()
  } catch (err) {
    console.error('[eventService] Error saving events to localStorage:', err)
  }
}

export const eventService = {
  async getEvents(params = {}) {
    const local = getStoredEvents()
    const currentUser = auth.currentUser
    if (currentUser) {
      const migrationKey = `${MIGRATION_PREFIX}${currentUser.uid}`
      const hasMigrated = getSafeStorage()?.getItem(migrationKey)
      if (!hasMigrated && local.length > 0) {
        try {
          await api.post('/events/migrate', { events: local })
          getSafeStorage()?.setItem(migrationKey, 'true')
        } catch (e) {
          console.warn('[eventService] Initial event migration deferred:', e.message)
        }
      }

      try {
        const response = await api.get('/events', { params })
        if (response.data?.status === 'success' && Array.isArray(response.data?.data?.events)) {
          const cloudEvents = response.data.data.events
          saveStoredEvents(cloudEvents)
          return cloudEvents
        }
      } catch (err) {
        console.warn('[eventService] Cloud fetch failed, serving local cache:', err.message)
      }
    }
    return local
  },

  async createEvent(eventData) {
    const title = (eventData.title || '').trim()
    if (!title) throw new Error('Event title cannot be empty.')

    const events = getStoredEvents()
    const now = new Date().toISOString()
    const newEvent = {
      id: `ev-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 7)}`,
      title,
      time: eventData.time || '10:00 AM',
      date: eventData.date || 'Today',
      duration: eventData.duration || '30m',
      type: eventData.type || 'Work',
      location: eventData.location || 'Virtual Matrix',
      description: eventData.description || '',
      allDay: Boolean(eventData.allDay),
      createdAt: now,
      updatedAt: now,
    }

    const updated = [newEvent, ...events]
    saveStoredEvents(updated)

    if (auth.currentUser) {
      try {
        const response = await api.post('/events', newEvent)
        if (response.data?.data?.event) {
          const cloudEvent = response.data.data.event
          const synced = updated.map((e) => (e.id === newEvent.id ? cloudEvent : e))
          saveStoredEvents(synced)
          return cloudEvent
        }
      } catch (err) {
        console.warn('[eventService] Created event locally (cloud deferred):', err.message)
      }
    }
    return newEvent
  },

  async updateEvent(id, updates) {
    const events = getStoredEvents()
    const updated = events.map((e) => (e.id === id ? { ...e, ...updates, updatedAt: new Date().toISOString() } : e))
    saveStoredEvents(updated)

    if (auth.currentUser) {
      try {
        await api.patch(`/events/${id}`, updates)
      } catch (err) {
        console.warn('[eventService] Cloud update failed, stored locally:', err.message)
      }
    }
    return updated.find((e) => e.id === id)
  },

  async deleteEvent(id) {
    const events = getStoredEvents()
    const filtered = events.filter((e) => e.id !== id)
    saveStoredEvents(filtered)

    if (auth.currentUser) {
      try {
        await api.delete(`/events/${id}`)
      } catch (err) {
        console.warn('[eventService] Cloud delete failed, removed locally:', err.message)
      }
    }
    return true
  },
}
