/**
 * routineService.js
 * Frontend Service for Routines with strict LocalStorage resilience, duplicate prevention, and event broadcasting.
 * Supports complete execution tracking, steps reordering, historical sessions, and Dashboard synchronization.
 */

import { api } from './api.js'
import { auth } from './firebase.js'

const STORAGE_KEY = 'lifeos_routines_db'
const MIGRATION_PREFIX = 'lifeos_routines_migrated_'

export const routinePeriodEnum = ['Morning', 'Afternoon', 'Evening', 'Night', 'Anytime']
export const routineStatusEnum = ['Pending', 'In Progress', 'Completed', 'Paused', 'Inactive']
export const routineCategoryEnum = ['Circadian', 'Deep Work', 'Execution', 'Recovery', 'Wellness', 'Productivity', 'Fitness', 'Learning']

const DEFAULT_STEPS_BY_NAME = {
  'Morning Priming Protocol': [
    { id: 'st-1', title: 'Circadian Sunlight Exposure & Hydration', durationMinutes: 10, description: 'Direct natural sunlight exposure and 500ml electrolyte water.' },
    { id: 'st-2', title: 'Mindful Breathwork & Joint Mobility', durationMinutes: 15, description: 'Box breathing sequence followed by thoracic spine mobility.' },
    { id: 'st-3', title: 'Cold Thermal Shock & Neuro-Priming', durationMinutes: 10, description: 'Contrast cold shower to stimulate noradrenaline and alertness.' },
    { id: 'st-4', title: 'Daily OKR Vector Alignment', durationMinutes: 10, description: 'Review high-impact priorities before notification influx.' },
  ],
  'Deep Work Matrix Sprint 1': [
    { id: 'st-201', title: 'Digital Sunset & Notification Blackout', durationMinutes: 5, description: 'Full distraction blocking across all devices.' },
    { id: 'st-202', title: 'Primary Architecture Deep Focus Block', durationMinutes: 75, description: 'Uninterrupted creative/technical flow execution.' },
    { id: 'st-203', title: 'Cognitive Debrief & Progress Logging', durationMinutes: 10, description: 'Document milestones and clear mental buffer.' },
  ],
  'Afternoon Execution Flow': [
    { id: 'st-301', title: 'Inbox & Telemetry Triage', durationMinutes: 15, description: 'Batch process asynchronous communication.' },
    { id: 'st-302', title: 'Code Review & Sprint Execution', durationMinutes: 30, description: 'Execute scheduled tactical milestones.' },
    { id: 'st-303', title: 'Task Vector Realignment', durationMinutes: 15, description: 'Update task states for remainder of the day.' },
  ],
  'Evening Cognitive Shutdown': [
    { id: 'st-401', title: 'Work Ingestion Reconciliation', durationMinutes: 10, description: 'Verify all tasks are closed or rescheduled.' },
    { id: 'st-402', title: 'Blue Light Attenuation & Environment Dimming', durationMinutes: 10, description: 'Switch environment to warm ambient lighting.' },
    { id: 'st-403', title: 'Non-Screen Reading & Brain Wave Calming', durationMinutes: 10, description: 'Physical book reading to trigger melatonin synthesis.' },
  ],
}

const INITIAL_ROUTINES = [
  {
    id: 'rt-1',
    name: 'Morning Priming Protocol',
    description: 'Algorithmic circadian synchronization routine for peak mental clarity and physical readiness.',
    scheduledTime: '06:30 AM',
    duration: '45m',
    durationMinutes: 45,
    period: 'Morning',
    category: 'Circadian',
    color: 'amber',
    icon: 'Sun',
    totalSteps: 4,
    completedSteps: 4,
    status: 'Completed',
    startDate: '2026-01-01',
    steps: DEFAULT_STEPS_BY_NAME['Morning Priming Protocol'],
    executionHistory: [
      {
        id: 'ex-101',
        executedAt: new Date(Date.now() - 3600000 * 5).toISOString(),
        durationSeconds: 2700,
        stepsCompleted: 4,
        totalSteps: 4,
        status: 'Completed',
        notes: 'Protocol finished with optimal heart rate variability.',
      },
    ],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'rt-2',
    name: 'Deep Work Matrix Sprint 1',
    description: 'High-cognitive load block designed for complex architecture and deep programming tasks.',
    scheduledTime: '09:00 AM',
    duration: '90m',
    durationMinutes: 90,
    period: 'Morning',
    category: 'Deep Work',
    color: 'indigo',
    icon: 'Brain',
    totalSteps: 3,
    completedSteps: 3,
    status: 'Completed',
    startDate: '2026-01-01',
    steps: DEFAULT_STEPS_BY_NAME['Deep Work Matrix Sprint 1'],
    executionHistory: [
      {
        id: 'ex-102',
        executedAt: new Date(Date.now() - 3600000 * 2).toISOString(),
        durationSeconds: 5400,
        stepsCompleted: 3,
        totalSteps: 3,
        status: 'Completed',
        notes: 'Zero context switching achieved throughout the sprint.',
      },
    ],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'rt-3',
    name: 'Afternoon Execution Flow',
    description: 'Medium cognitive demand block for tactical communication, code reviews, and coordination.',
    scheduledTime: '02:00 PM',
    duration: '60m',
    durationMinutes: 60,
    period: 'Afternoon',
    category: 'Execution',
    color: 'emerald',
    icon: 'Zap',
    totalSteps: 3,
    completedSteps: 2,
    status: 'In Progress',
    startDate: '2026-01-01',
    steps: DEFAULT_STEPS_BY_NAME['Afternoon Execution Flow'],
    executionHistory: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'rt-4',
    name: 'Evening Cognitive Shutdown',
    description: 'Deliberate down-regulation sequence to prepare nervous system for deep restorative sleep.',
    scheduledTime: '09:30 PM',
    duration: '30m',
    durationMinutes: 30,
    period: 'Evening',
    category: 'Recovery',
    color: 'violet',
    icon: 'Moon',
    totalSteps: 3,
    completedSteps: 0,
    status: 'Pending',
    startDate: '2026-01-01',
    steps: DEFAULT_STEPS_BY_NAME['Evening Cognitive Shutdown'],
    executionHistory: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
]

function emitRoutinesChanged() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('lifeos-routines-changed'))
  }
}

function getSafeStorage() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage
    }
    if (typeof localStorage !== 'undefined') {
      return localStorage
    }
  } catch {
    // restricted environment
  }
  return null
}

function normalizeRoutine(routine) {
  if (!routine || typeof routine !== 'object') return null

  // Ensure steps array exists and is valid
  let steps = Array.isArray(routine.steps) ? [...routine.steps] : []
  if (steps.length === 0) {
    if (DEFAULT_STEPS_BY_NAME[routine.name]) {
      steps = [...DEFAULT_STEPS_BY_NAME[routine.name]]
    } else {
      const stepCount = Number(routine.totalSteps) || 3
      steps = Array.from({ length: stepCount }, (_, i) => ({
        id: `st-${routine.id || 'gen'}-${i + 1}`,
        title: `Step ${i + 1}: Sequence Action`,
        durationMinutes: 10,
        description: 'Standard protocol action unit.',
        completed: i < (Number(routine.completedSteps) || 0),
      }))
    }
  }

  const totalSteps = steps.length
  const completedSteps = Math.min(Math.max(0, Number(routine.completedSteps) || 0), totalSteps)

  // Calculate durationMinutes
  let durationMinutes = Number(routine.durationMinutes) || 0
  if (!durationMinutes) {
    if (typeof routine.duration === 'string') {
      const parsed = parseInt(routine.duration, 10)
      durationMinutes = isNaN(parsed) ? 30 : parsed
    } else if (typeof routine.duration === 'number') {
      durationMinutes = routine.duration
    } else {
      durationMinutes = steps.reduce((sum, s) => sum + (Number(s.durationMinutes) || 10), 0)
    }
  }

  // Derive Period if missing
  let period = routine.period
  if (!period) {
    const time = (routine.scheduledTime || '').toUpperCase()
    if (time.includes('AM')) {
      period = 'Morning'
    } else if (time.includes('12:') || time.includes('01:') || time.includes('02:') || time.includes('03:') || time.includes('04:') || time.includes('05:')) {
      period = 'Afternoon'
    } else if (time.includes('06:') || time.includes('07:') || time.includes('08:') || time.includes('09:')) {
      period = 'Evening'
    } else {
      period = 'Night'
    }
  }

  return {
    id: routine.id || `rt-${Date.now().toString(36)}`,
    name: routine.name || 'Unnamed Protocol',
    description: routine.description || '',
    scheduledTime: routine.scheduledTime || '08:00 AM',
    duration: typeof routine.duration === 'string' ? routine.duration : `${durationMinutes}m`,
    durationMinutes,
    period,
    frequency: routine.frequency || 'Daily',
    daysOfWeek: Array.isArray(routine.daysOfWeek) ? routine.daysOfWeek : [],
    category: routine.category || 'Productivity',
    color: routine.color || 'sage',
    icon: routine.icon || 'Repeat',
    totalSteps,
    completedSteps,
    status: routine.status || (completedSteps === totalSteps && totalSteps > 0 ? 'Completed' : completedSteps > 0 ? 'In Progress' : 'Pending'),
    startDate: routine.startDate || new Date().toISOString().split('T')[0],
    endDate: routine.endDate || '',
    streak: Number(routine.streak) || 0,
    lastExecutedAt: routine.lastExecutedAt || '',
    steps,
    executionHistory: Array.isArray(routine.executionHistory) ? routine.executionHistory : [],
    createdAt: routine.createdAt || new Date().toISOString(),
    updatedAt: routine.updatedAt || new Date().toISOString(),
  }
}

function getStoredRoutines() {
  const storage = getSafeStorage()
  try {
    const raw = storage ? storage.getItem(STORAGE_KEY) : null

    // Missing key -> seed once
    if (raw === null) {
      const normalized = INITIAL_ROUTINES.map(normalizeRoutine)
      if (storage) {
        storage.setItem(STORAGE_KEY, JSON.stringify(normalized))
      }
      return normalized
    }

    if (!raw.trim()) {
      if (storage) {
        storage.setItem(STORAGE_KEY, JSON.stringify([]))
      }
      return []
    }

    const parsed = JSON.parse(raw)
    if (Array.isArray(parsed)) {
      return parsed.map(normalizeRoutine).filter(Boolean)
    }

    console.warn('[routineService] Stored routines was non-array, resetting storage to []')
    if (storage) {
      storage.setItem(STORAGE_KEY, JSON.stringify([]))
    }
    return []
  } catch (err) {
    console.error('[routineService] Error parsing routines, healing storage:', err)
    if (storage) {
      storage.setItem(STORAGE_KEY, JSON.stringify([]))
    }
    return []
  }
}

function saveStoredRoutines(routines) {
  const storage = getSafeStorage()
  try {
    const safeArray = Array.isArray(routines) ? routines.map(normalizeRoutine).filter(Boolean) : []
    if (storage) {
      storage.setItem(STORAGE_KEY, JSON.stringify(safeArray))
    }
    emitRoutinesChanged()
  } catch (err) {
    console.error('[routineService] Error saving routines:', err)
  }
}

function generateUniqueId(existing = []) {
  let id = `rt-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 7)}`
  while (existing.some((r) => r.id === id)) {
    id = `rt-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 7)}`
  }
  return id
}

function getAuthTokenOrUser() {
  if (typeof window === 'undefined') return null
  try {
    if (auth?.currentUser) return auth.currentUser
    const token = localStorage.getItem('lifeos_auth_token')
    if (token) return { uid: 'token_user', token }
  } catch {}
  return null
}

function getLocalDateString(date = new Date()) {
  const d = new Date(date)
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export const routineService = {
  /**
   * Safe, non-destructive migration of existing LocalStorage routines into Cloud Firestore.
   */
  async checkAndMigrateRoutines(user) {
    if (!user || !user.uid || typeof localStorage === 'undefined') return
    const migrationKey = `${MIGRATION_PREFIX}${user.uid}`
    if (localStorage.getItem(migrationKey) === 'true') return

    try {
      const localRoutines = getStoredRoutines()
      if (Array.isArray(localRoutines) && localRoutines.length > 0) {
        const response = await api.post('/routines/migrate', { routines: localRoutines })
        if (response.data?.success) {
          localStorage.setItem(migrationKey, 'true')
        }
      } else {
        localStorage.setItem(migrationKey, 'true')
      }
    } catch (err) {
      console.warn('[routineService] Migration deferred:', err.message)
    }
  },

  /**
   * Returns all stored routines.
   */
  async getRoutines(query = {}) {
    const user = getAuthTokenOrUser()
    if (user) {
      try {
        await this.checkAndMigrateRoutines(user)
        const response = await api.get('/routines', { params: query })
        const cloud = response.data?.data?.routines
        if (Array.isArray(cloud)) {
          saveStoredRoutines(cloud)
          return cloud
        }
      } catch (err) {
        console.warn('[routineService] Cloud getRoutines fallback:', err.message)
      }
    }
    return Promise.resolve(getStoredRoutines())
  },

  /**
   * Retrieves single routine by its ID.
   */
  async getRoutineById(id) {
    const user = getAuthTokenOrUser()
    if (user) {
      try {
        const response = await api.get(`/routines/${id}`)
        if (response.data?.data?.routine) {
          return response.data.data.routine
        }
      } catch (err) {
        console.warn(`[routineService] Cloud getRoutineById fallback for ${id}:`, err.message)
      }
    }
    const routines = getStoredRoutines()
    const found = routines.find((r) => r.id === id)
    if (!found) {
      return Promise.reject(new Error(`Routine "${id}" not found.`))
    }
    return Promise.resolve(found)
  },

  /**
   * Advance routine step by step (cycles to 0 once fully completed).
   * Exact signature and behavior preserved for Dashboard compatibility.
   */
  async advanceRoutine(id) {
    const routines = getStoredRoutines()
    const index = routines.findIndex((r) => r.id === id)
    if (index === -1) {
      return Promise.reject(new Error(`Routine "${id}" not found.`))
    }

    const current = routines[index]
    const total = current.totalSteps || 3
    let nextSteps = (current.completedSteps || 0) + 1
    if (nextSteps > total) {
      nextSteps = 0 // cycle reset
    }

    let nextStatus = 'Pending'
    if (nextSteps === total) {
      nextStatus = 'Completed'
    } else if (nextSteps > 0) {
      nextStatus = 'In Progress'
    }

    // Synchronize individual step flags if steps exist
    const updatedSteps = (current.steps || []).map((step, idx) => ({
      ...step,
      completed: idx < nextSteps,
    }))

    const updated = {
      ...current,
      completedSteps: nextSteps,
      status: nextStatus,
      steps: updatedSteps,
      updatedAt: new Date().toISOString(),
    }

    routines[index] = updated
    saveStoredRoutines(routines)
    return Promise.resolve(updated)
  },

  /**
   * Create a new routine with full support for steps, categories, icons, and schedule periods.
   */
  async createRoutine(routineData) {
    const name = (routineData.name || routineData.title || '').trim()
    if (!name) {
      return Promise.reject(new Error('Routine name cannot be empty.'))
    }

    const routines = getStoredRoutines()
    const now = new Date().toISOString()

    // Duplicate submission check within 1500ms
    const recentDuplicate = routines.find(
      (r) => r.name === name && new Date(now) - new Date(r.createdAt || 0) < 1500
    )
    if (recentDuplicate) {
      return Promise.resolve(recentDuplicate)
    }

    // Process steps
    let steps = Array.isArray(routineData.steps) && routineData.steps.length > 0
      ? routineData.steps.map((st, i) => ({
          id: st.id || `st-${Date.now().toString(36)}-${i + 1}`,
          title: (st.title || `Step ${i + 1}`).trim(),
          durationMinutes: Number(st.durationMinutes) || 10,
          description: st.description || '',
          completed: false,
        }))
      : [
          { id: `st-init-1`, title: 'Preparation & Trigger Cue', durationMinutes: 5, description: 'Set up physical and cognitive conditions.' },
          { id: `st-init-2`, title: 'Core Execution Phase', durationMinutes: 20, description: 'High-focus procedural execution.' },
          { id: `st-init-3`, title: 'Completion Log & Transition', durationMinutes: 5, description: 'Verify outputs and transition gracefully.' },
        ]

    const durationMinutes = Number(routineData.durationMinutes) || steps.reduce((sum, s) => sum + s.durationMinutes, 0) || 30
    const duration = routineData.duration || `${durationMinutes}m`

    const newRoutine = normalizeRoutine({
      id: generateUniqueId(routines),
      name,
      description: (routineData.description || '').trim(),
      scheduledTime: routineData.scheduledTime || '08:00 AM',
      duration,
      durationMinutes,
      period: routineData.period || 'Morning',
      category: routineData.category || 'Productivity',
      color: routineData.color || 'indigo',
      icon: routineData.icon || 'Repeat',
      totalSteps: steps.length,
      completedSteps: 0,
      status: 'Pending',
      startDate: routineData.startDate || new Date().toISOString().split('T')[0],
      endDate: routineData.endDate || '',
      steps,
      executionHistory: [],
      createdAt: now,
      updatedAt: now,
    })

    const normalized = normalizeRoutine(newRoutine)
    const user = getAuthTokenOrUser()
    if (user) {
      try {
        const response = await api.post('/routines', normalized)
        if (response.data?.data?.routine) {
          const cloud = response.data.data.routine
          saveStoredRoutines([cloud, ...routines.filter((r) => r.id !== cloud.id)])
          return Promise.resolve(cloud)
        }
      } catch (err) {
        console.warn('[routineService] Cloud createRoutine fallback:', err.message)
      }
    }

    const updated = [normalized, ...routines]
    saveStoredRoutines(updated)
    return Promise.resolve(normalized)
  },

  /**
   * Update an existing routine.
   */
  async updateRoutine(id, updates = {}) {
    const routines = getStoredRoutines()
    const index = routines.findIndex((r) => r.id === id)
    if (index === -1) {
      return Promise.reject(new Error(`Routine "${id}" not found.`))
    }

    const current = routines[index]
    const merged = {
      ...current,
      ...updates,
      updatedAt: new Date().toISOString(),
    }

    // Recompute totalSteps and completedSteps
    if (Array.isArray(updates.steps)) {
      merged.steps = updates.steps
      merged.totalSteps = updates.steps.length
      merged.completedSteps = updates.steps.filter((s) => s.completed).length
      if (merged.completedSteps === merged.totalSteps && merged.totalSteps > 0) {
        merged.status = 'Completed'
      } else if (merged.completedSteps > 0) {
        merged.status = 'In Progress'
      }
    }

    const normalized = normalizeRoutine(merged)
    routines[index] = normalized
    saveStoredRoutines(routines)
    return Promise.resolve(normalized)
  },

  /**
   * Duplicate a routine.
   */
  async duplicateRoutine(id) {
    const routines = getStoredRoutines()
    const original = routines.find((r) => r.id === id)
    if (!original) {
      return Promise.reject(new Error(`Routine "${id}" not found.`))
    }

    const now = new Date().toISOString()
    const duplicated = normalizeRoutine({
      ...original,
      id: generateUniqueId(routines),
      name: `${original.name} (Copy)`,
      completedSteps: 0,
      status: 'Pending',
      steps: (original.steps || []).map((s, i) => ({
        ...s,
        id: `st-dup-${Date.now().toString(36)}-${i + 1}`,
        completed: false,
      })),
      executionHistory: [],
      createdAt: now,
      updatedAt: now,
    })

    const updated = [duplicated, ...routines]
    saveStoredRoutines(updated)
    return Promise.resolve(duplicated)
  },

  /**
   * Toggle pause/resume on a routine.
   */
  async togglePauseRoutine(id) {
    const routines = getStoredRoutines()
    const index = routines.findIndex((r) => r.id === id)
    if (index === -1) {
      return Promise.reject(new Error(`Routine "${id}" not found.`))
    }

    const current = routines[index]
    let nextStatus = current.status === 'Paused' ? 'Pending' : 'Paused'
    if (nextStatus === 'Pending' && current.completedSteps > 0) {
      nextStatus = current.completedSteps === current.totalSteps ? 'Completed' : 'In Progress'
    }

    const updated = {
      ...current,
      status: nextStatus,
      updatedAt: new Date().toISOString(),
    }

    routines[index] = updated
    saveStoredRoutines(routines)
    return Promise.resolve(updated)
  },

  /**
   * Reset routine progress for a fresh cycle.
   */
  async resetRoutineSteps(id) {
    const routines = getStoredRoutines()
    const index = routines.findIndex((r) => r.id === id)
    if (index === -1) {
      return Promise.reject(new Error(`Routine "${id}" not found.`))
    }

    const current = routines[index]
    const updated = {
      ...current,
      completedSteps: 0,
      status: 'Pending',
      steps: (current.steps || []).map((s) => ({ ...s, completed: false })),
      updatedAt: new Date().toISOString(),
    }

    routines[index] = updated
    saveStoredRoutines(routines)
    return Promise.resolve(updated)
  },

  /**
   * Record an execution session (from the live Execution Player).
   */
  async recordExecution(id, executionData) {
    const routines = getStoredRoutines()
    const index = routines.findIndex((r) => r.id === id)
    if (index === -1) {
      return Promise.reject(new Error(`Routine "${id}" not found.`))
    }

    const current = routines[index]
    const session = {
      id: `ex-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 5)}`,
      executedAt: executionData.executedAt || new Date().toISOString(),
      durationSeconds: Number(executionData.durationSeconds) || 0,
      stepsCompleted: Number(executionData.stepsCompleted) || 0,
      totalSteps: Number(executionData.totalSteps) || current.totalSteps,
      status: executionData.status || 'Completed',
      notes: (executionData.notes || '').trim(),
    }

    const history = [session, ...(current.executionHistory || [])]
    const allCompleted = session.stepsCompleted >= current.totalSteps

    const updated = {
      ...current,
      completedSteps: session.stepsCompleted,
      status: allCompleted ? 'Completed' : session.stepsCompleted > 0 ? 'In Progress' : 'Pending',
      executionHistory: history,
      steps: (current.steps || []).map((st, i) => ({
        ...st,
        completed: i < session.stepsCompleted,
      })),
      lastExecutedAt: session.executedAt,
      updatedAt: new Date().toISOString(),
    }

    routines[index] = updated
    saveStoredRoutines(routines)
    return Promise.resolve(updated)
  },

  /**
   * Directly toggle complete / undo completion of a routine.
   * Prevents duplicate entries on the same day and allows safe undo.
   */
  async toggleCompleteRoutine(id) {
    const routines = getStoredRoutines()
    const index = routines.findIndex((r) => r.id === id)
    if (index === -1) {
      return Promise.reject(new Error(`Routine "${id}" not found.`))
    }

    const current = routines[index]
    const total = current.totalSteps || (current.steps ? current.steps.length : 3)
    const isCurrentlyCompleted = current.status === 'Completed' || (current.completedSteps >= total && total > 0)
    const todayStr = getLocalDateString(new Date())

    let updated
    if (isCurrentlyCompleted) {
      // Undo completion: revert to In Progress / Pending, reset steps completion
      // Only remove today's completion session; preserve all past historical sessions
      const history = Array.isArray(current.executionHistory)
        ? current.executionHistory.filter((session) => {
            if (!session.executedAt) return true
            return getLocalDateString(new Date(session.executedAt)) !== todayStr
          })
        : []

      updated = {
        ...current,
        completedSteps: 0,
        status: 'Pending',
        steps: (current.steps || []).map((s) => ({ ...s, completed: false })),
        executionHistory: history,
        updatedAt: new Date().toISOString(),
      }
    } else {
      // Mark as Completed: all steps completed and ensure an execution entry exists for today
      const history = Array.isArray(current.executionHistory) ? [...current.executionHistory] : []
      const alreadyLoggedToday = history.some((s) => s.executedAt && getLocalDateString(new Date(s.executedAt)) === todayStr)

      if (!alreadyLoggedToday) {
        history.unshift({
          id: `ex-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 5)}`,
          executedAt: new Date().toISOString(),
          durationSeconds: (current.durationMinutes || 30) * 60,
          stepsCompleted: total,
          totalSteps: total,
          status: 'Completed',
          notes: 'Routine completed.',
        })
      }

      updated = {
        ...current,
        completedSteps: total,
        status: 'Completed',
        steps: (current.steps || []).map((s) => ({ ...s, completed: true })),
        executionHistory: history,
        lastExecutedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }
    }

    routines[index] = updated
    saveStoredRoutines(routines)
    return Promise.resolve(updated)
  },

  /**
   * Delete a routine.
   */
  async deleteRoutine(id) {
    const user = getAuthTokenOrUser()
    if (user) {
      try {
        await api.delete(`/routines/${id}`)
      } catch (err) {
        console.warn(`[routineService] Cloud deleteRoutine fallback for ${id}:`, err.message)
      }
    }
    const routines = getStoredRoutines()
    const filtered = routines.filter((r) => r.id !== id)
    saveStoredRoutines(filtered)
    return Promise.resolve(true)
  },

  /**
   * Calculate live stats for Routines.
   * Real metrics only.
   */
  calculateStats(routines = []) {
    const total = routines.length
    const completed = routines.filter((r) => r.status === 'Completed').length
    const inProgress = routines.filter((r) => r.status === 'In Progress').length
    const pending = routines.filter((r) => r.status === 'Pending').length
    const paused = routines.filter((r) => r.status === 'Paused').length
    const inactive = routines.filter((r) => r.status === 'Inactive').length
    const active = total - paused - inactive

    const completionRate = active > 0 ? Math.round((completed / active) * 100) : 0
    const totalDurationMinutes = routines.reduce((sum, r) => sum + (Number(r.durationMinutes) || 30), 0)

    // Calculate real streaks
    const streaks = routines.map((r) => {
      if (typeof r.streak === 'number' && r.streak > 0) return r.streak
      if (r.status === 'Completed') return 1
      return 0
    })
    const maxStreak = streaks.length > 0 ? Math.max(...streaks) : 0

    return {
      total,
      active,
      completed,
      completedToday: completed,
      pendingToday: active - completed > 0 ? active - completed : 0,
      inProgress,
      pending,
      paused,
      completionRate,
      totalDurationMinutes,
      maxStreak,
    }
  },
}
