/**
 * habitService.js
 * Frontend Service for Habits with strict LocalStorage resilience, duplicate prevention, and event broadcasting.
 * Supports multiple target tracking, streaks, calendar history heatmaps, notes, and Dashboard synchronization.
 */

import { api } from './api.js'
import { auth } from './firebase.js'

const STORAGE_KEY = 'lifeos_habits_db'
const MIGRATION_PREFIX = 'lifeos_habits_migrated_'

export const habitCategoryEnum = ['Health', 'Mindfulness', 'Productivity', 'Fitness', 'Sleep', 'Learning', 'Discipline']
export const habitFrequencyEnum = ['Daily', 'Weekly', 'Custom']

/**
 * Returns a local calendar date string in YYYY-MM-DD format (no UTC shifts).
 */
export function getLocalDateString(date = new Date()) {
  if (!date || isNaN(new Date(date).getTime())) return ''
  const d = new Date(date)
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/**
 * Generates synthetic realistic history for initial seed habits to populate calendar views.
 */
function generateSeedHistory(streakDays, targetValue = 1) {
  const history = {}
  const today = new Date()

  // Seed completions for the streak window
  for (let i = 0; i < Math.min(streakDays, 45); i++) {
    const d = new Date(today)
    d.setDate(today.getDate() - i)
    const key = getLocalDateString(d)
    history[key] = {
      completed: true,
      value: targetValue,
      timestamp: d.toISOString(),
    }
  }

  // Add occasional historical completions further back
  for (let i = streakDays + 2; i < 60; i += 2) {
    const d = new Date(today)
    d.setDate(today.getDate() - i)
    const key = getLocalDateString(d)
    history[key] = {
      completed: true,
      value: targetValue,
      timestamp: d.toISOString(),
    }
  }

  return history
}

const INITIAL_HABITS = [
  {
    id: 'hb-1',
    name: 'Hydration Target (2.5L)',
    description: 'Systemic cellular hydration target. Maintain fluid balance and electrolyte equilibrium.',
    category: 'Health',
    streak: 18,
    longestStreak: 24,
    target: '2.5L water',
    targetValue: 8,
    unit: 'glasses',
    currentValueToday: 8,
    completedToday: true,
    frequency: 'Daily',
    frequencyType: 'Daily',
    customDays: [1, 2, 3, 4, 5, 6, 7],
    icon: 'Droplets',
    color: 'cyan',
    isPaused: false,
    history: generateSeedHistory(18, 8),
    notes: [
      { id: 'hn-1', date: getLocalDateString(new Date()), text: 'Added pink Himalayan salt for optimal mineral uptake.', createdAt: new Date().toISOString() },
    ],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'hb-2',
    name: 'Morning Meditation & Breathwork',
    description: 'Alpha brain wave induction and parasympathetic nervous system priming.',
    category: 'Mindfulness',
    streak: 12,
    longestStreak: 21,
    target: '15 mins mindfulness',
    targetValue: 15,
    unit: 'mins',
    currentValueToday: 15,
    completedToday: true,
    frequency: 'Daily',
    frequencyType: 'Daily',
    customDays: [1, 2, 3, 4, 5, 6, 7],
    icon: 'Sparkles',
    color: 'violet',
    isPaused: false,
    history: generateSeedHistory(12, 15),
    notes: [
      { id: 'hn-2', date: getLocalDateString(new Date()), text: 'Noticed significant reduction in early morning cognitive cortisol.', createdAt: new Date().toISOString() },
    ],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'hb-3',
    name: 'Deep Work Architecture Block',
    description: 'Pure focused programming and algorithmic problem solving with zero distraction.',
    category: 'Productivity',
    streak: 28,
    longestStreak: 35,
    target: '90 mins uninterrupted',
    targetValue: 90,
    unit: 'mins',
    currentValueToday: 0,
    completedToday: false,
    frequency: 'Daily',
    frequencyType: 'Daily',
    customDays: [1, 2, 3, 4, 5],
    icon: 'Brain',
    color: 'indigo',
    isPaused: false,
    history: generateSeedHistory(28, 90),
    notes: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'hb-4',
    name: 'Physical Exercise & Mobility',
    description: 'Hypertrophy resistance training or cardiovascular zone-2 aerobic conditioning.',
    category: 'Fitness',
    streak: 14,
    longestStreak: 20,
    target: '45 mins strength/cardio',
    targetValue: 45,
    unit: 'mins',
    currentValueToday: 45,
    completedToday: true,
    frequency: 'Daily',
    frequencyType: 'Daily',
    customDays: [1, 2, 3, 4, 5, 6],
    icon: 'Activity',
    color: 'emerald',
    isPaused: false,
    history: generateSeedHistory(14, 45),
    notes: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'hb-5',
    name: 'Evening Digital Sunset & Reading',
    description: 'Screens off at 9:30 PM. Read paper book to stimulate natural melatonin secretion.',
    category: 'Sleep',
    streak: 7,
    longestStreak: 16,
    target: '30 mins non-screen reading',
    targetValue: 30,
    unit: 'pages',
    currentValueToday: 0,
    completedToday: false,
    frequency: 'Daily',
    frequencyType: 'Daily',
    customDays: [1, 2, 3, 4, 5, 6, 7],
    icon: 'Moon',
    color: 'amber',
    isPaused: false,
    history: generateSeedHistory(7, 30),
    notes: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
]

function emitHabitsChanged() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('lifeos-habits-changed'))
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
    // In restricted iframe or non-storage environments
  }
  return null
}

/**
 * Calculates current streak and longest streak accurately from history map.
 */
export function calculateStreaks(history = {}, frequency = 'Daily', customDays = [1, 2, 3, 4, 5, 6, 7]) {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const todayStr = getLocalDateString(today)

  let currentStreak = 0
  let longestStreak = 0
  let tempStreak = 0

  // Check if today is completed
  const todayEntry = history[todayStr]
  const isTodayCompleted = Boolean(todayEntry && todayEntry.completed)

  // Start calculating backwards from either today or yesterday
  const checkDate = new Date(today)
  if (!isTodayCompleted) {
    // If not completed today, streak might still be intact from yesterday
    checkDate.setDate(checkDate.getDate() - 1)
  }

  // Count consecutive days backwards
  let keepCounting = true
  let maxScan = 365
  while (keepCounting && maxScan > 0) {
    const dateStr = getLocalDateString(checkDate)
    const dayOfWeek = checkDate.getDay() === 0 ? 7 : checkDate.getDay() // 1 = Mon ... 7 = Sun

    // If frequency is custom and this day is not scheduled, skip without breaking
    if (frequency === 'Custom' && Array.isArray(customDays) && customDays.length > 0 && !customDays.includes(dayOfWeek)) {
      checkDate.setDate(checkDate.getDate() - 1)
      maxScan--
      continue
    }

    const entry = history[dateStr]
    if (entry && entry.completed) {
      currentStreak++
      checkDate.setDate(checkDate.getDate() - 1)
    } else {
      keepCounting = false
    }
    maxScan--
  }

  // Calculate longest streak by scanning all historical dates sorted
  const sortedDates = Object.keys(history)
    .filter((k) => history[k]?.completed)
    .sort()

  if (sortedDates.length > 0) {
    tempStreak = 1
    longestStreak = 1
    for (let i = 1; i < sortedDates.length; i++) {
      const prev = new Date(sortedDates[i - 1])
      const curr = new Date(sortedDates[i])
      const diffDays = Math.round((curr - prev) / (1000 * 60 * 60 * 24))

      if (diffDays === 1) {
        tempStreak++
        longestStreak = Math.max(longestStreak, tempStreak)
      } else if (diffDays > 1) {
        tempStreak = 1
      }
    }
  }

  return {
    currentStreak,
    longestStreak: Math.max(longestStreak, currentStreak),
  }
}

function normalizeHabit(habit) {
  if (!habit || typeof habit !== 'object') return null

  const canonicalName = (habit.name || habit.title || 'Unnamed Habit').trim()
  const targetValue = Number(habit.targetValue) || 1
  const unit = habit.unit || (targetValue > 1 ? 'times' : 'goal')
  const history = typeof habit.history === 'object' && habit.history !== null ? { ...habit.history } : {}
  const todayStr = getLocalDateString(new Date())

  // Check today's completion status from history or completedToday flag
  let completedToday = Boolean(habit.completedToday)
  let currentValueToday = Number(habit.currentValueToday) || Number(habit.currentValue) || 0

  if (history[todayStr]) {
    completedToday = Boolean(history[todayStr].completed)
    currentValueToday = Number(history[todayStr].value) || (completedToday ? targetValue : 0)
  } else if (completedToday) {
    currentValueToday = targetValue
    history[todayStr] = {
      completed: true,
      value: targetValue,
      timestamp: new Date().toISOString(),
    }
  }

  const { currentStreak, longestStreak } = calculateStreaks(
    history,
    habit.frequency || 'Daily',
    habit.customDays
  )

  const hasHistory = history && Object.keys(history).length > 0
  const finalStreak = hasHistory ? currentStreak : (habit.streak !== undefined ? Number(habit.streak) || 0 : currentStreak)
  const legacyBest = Number(habit.bestStreak) || 0
  const legacyLongest = Number(habit.longestStreak) || 0
  const finalLongest = Math.max(legacyBest, legacyLongest, Number(habit.streak) || 0, longestStreak)

  return {
    id: habit.id || `hb-${Date.now().toString(36)}`,
    name: canonicalName,
    title: canonicalName,
    description: habit.description || '',
    category: habit.category || 'Productivity',
    target: habit.target || `${targetValue} ${unit}`,
    targetValue,
    unit,
    currentValueToday,
    currentValue: currentValueToday,
    completedToday,
    frequency: habit.frequency || 'Daily',
    frequencyType: habit.frequencyType || habit.frequency || 'Daily',
    customDays: Array.isArray(habit.customDays) ? habit.customDays : [1, 2, 3, 4, 5, 6, 7],
    icon: habit.icon || 'Flame',
    color: habit.color || 'amber',
    streak: finalStreak,
    longestStreak: finalLongest,
    bestStreak: finalLongest,
    isPaused: Boolean(habit.isPaused),
    isArchived: Boolean(habit.isArchived),
    history,
    notes: Array.isArray(habit.notes) ? habit.notes : [],
    createdAt: habit.createdAt || new Date().toISOString(),
    updatedAt: habit.updatedAt || new Date().toISOString(),
  }
}

function getStoredHabits() {
  const storage = getSafeStorage()
  try {
    const raw = storage ? storage.getItem(STORAGE_KEY) : null

    // Genuinely missing key -> seed once
    if (raw === null) {
      const normalized = INITIAL_HABITS.map(normalizeHabit)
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
      return parsed.map(normalizeHabit).filter(Boolean)
    }

    console.warn('[habitService] Stored habits data was non-array, resetting storage to []')
    if (storage) {
      storage.setItem(STORAGE_KEY, JSON.stringify([]))
    }
    return []
  } catch (err) {
    console.error('[habitService] Failed to parse stored habits, healing storage:', err)
    if (storage) {
      storage.setItem(STORAGE_KEY, JSON.stringify([]))
    }
    return []
  }
}

function saveStoredHabits(habits) {
  const storage = getSafeStorage()
  try {
    const safeArray = Array.isArray(habits) ? habits.map(normalizeHabit).filter(Boolean) : []
    if (storage) {
      storage.setItem(STORAGE_KEY, JSON.stringify(safeArray))
    }
    emitHabitsChanged()
  } catch (err) {
    console.error('[habitService] Error saving habits:', err)
  }
}

function generateUniqueId(existing = []) {
  let id = `hb-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 7)}`
  while (existing.some((h) => h.id === id)) {
    id = `hb-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 7)}`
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

export const habitService = {
  /**
   * Safe, non-destructive migration of existing LocalStorage habits into Cloud Firestore.
   */
  async checkAndMigrateHabits(user) {
    if (!user || !user.uid || typeof localStorage === 'undefined') return
    const migrationKey = `${MIGRATION_PREFIX}${user.uid}`
    if (localStorage.getItem(migrationKey) === 'true') return

    try {
      const localHabits = getStoredHabits()
      if (Array.isArray(localHabits) && localHabits.length > 0) {
        const response = await api.post('/habits/migrate', { habits: localHabits })
        if (response.data?.success) {
          localStorage.setItem(migrationKey, 'true')
        }
      } else {
        localStorage.setItem(migrationKey, 'true')
      }
    } catch (err) {
      console.warn('[habitService] Migration deferred:', err.message)
    }
  },

  /**
   * Returns all stored habits.
   */
  async getHabits(query = {}) {
    const user = getAuthTokenOrUser()
    if (user) {
      try {
        await this.checkAndMigrateHabits(user)
        const response = await api.get('/habits', { params: query })
        const cloud = response.data?.data?.habits
        if (Array.isArray(cloud)) {
          saveStoredHabits(cloud)
          return cloud
        }
      } catch (err) {
        console.warn('[habitService] Cloud getHabits fallback:', err.message)
      }
    }
    return Promise.resolve(getStoredHabits())
  },

  /**
   * Retrieves single habit by ID.
   */
  async getHabitById(id) {
    const user = getAuthTokenOrUser()
    if (user) {
      try {
        const response = await api.get(`/habits/${id}`)
        if (response.data?.data?.habit) {
          return response.data.data.habit
        }
      } catch (err) {
        console.warn(`[habitService] Cloud getHabitById fallback for ${id}:`, err.message)
      }
    }
    const habits = getStoredHabits()
    const found = habits.find((h) => h.id === id)
    if (!found) {
      return Promise.reject(new Error(`Habit "${id}" not found.`))
    }
    return Promise.resolve(found)
  },

  /**
   * Toggle completion for today.
   * Exact signature and behavior preserved for DashboardPage compatibility.
   */
  async toggleHabitToday(id) {
    const habits = getStoredHabits()
    const index = habits.findIndex((h) => h.id === id)
    if (index === -1) {
      return Promise.reject(new Error(`Habit "${id}" not found.`))
    }

    const current = habits[index]
    const todayStr = getLocalDateString(new Date())
    const nextCompleted = !current.completedToday
    const targetVal = current.targetValue || 1
    const nextValue = nextCompleted ? targetVal : 0

    const updatedHistory = {
      ...(current.history || {}),
      [todayStr]: {
        completed: nextCompleted,
        value: nextValue,
        timestamp: new Date().toISOString(),
      },
    }

    const { currentStreak, longestStreak } = calculateStreaks(
      updatedHistory,
      current.frequency,
      current.customDays
    )

    const updated = {
      ...current,
      completedToday: nextCompleted,
      currentValueToday: nextValue,
      currentValue: nextValue,
      streak: currentStreak,
      longestStreak: Math.max(current.longestStreak || 0, longestStreak),
      bestStreak: Math.max(current.longestStreak || 0, longestStreak),
      history: updatedHistory,
      updatedAt: new Date().toISOString(),
    }

    const normalized = normalizeHabit(updated)
    const user = getAuthTokenOrUser()
    if (user) {
      try {
        await api.patch(`/habits/${id}`, normalized)
      } catch (err) {
        console.warn(`[habitService] Cloud toggleHabitToday fallback for ${id}:`, err.message)
      }
    }

    habits[index] = normalized
    saveStoredHabits(habits)
    return Promise.resolve(normalized)
  },

  /**
   * Log progress for any specific date (supports multiple completions, partial quantity, and notes).
   */
  async logHabitProgress(id, dateStr = getLocalDateString(), valueOrDelta = 1, isAbsolute = false, note = '') {
    const habits = getStoredHabits()
    const index = habits.findIndex((h) => h.id === id)
    if (index === -1) {
      return Promise.reject(new Error(`Habit "${id}" not found.`))
    }

    const current = habits[index]
    const targetVal = current.targetValue || 1
    const history = { ...(current.history || {}) }
    const currentRecord = history[dateStr] || { completed: false, value: 0 }

    const nextValue = Math.max(0, isAbsolute ? valueOrDelta : (currentRecord.value || 0) + valueOrDelta)
    const isCompleted = nextValue >= targetVal

    history[dateStr] = {
      completed: isCompleted,
      value: nextValue,
      note: note || currentRecord.note || '',
      timestamp: new Date().toISOString(),
    }

    const todayStr = getLocalDateString(new Date())
    const isToday = dateStr === todayStr

    const { currentStreak, longestStreak } = calculateStreaks(
      history,
      current.frequency,
      current.customDays
    )

    const updated = {
      ...current,
      completedToday: isToday ? isCompleted : current.completedToday,
      currentValueToday: isToday ? nextValue : current.currentValueToday,
      currentValue: isToday ? nextValue : current.currentValueToday,
      streak: currentStreak,
      longestStreak: Math.max(current.longestStreak || 0, longestStreak),
      bestStreak: Math.max(current.longestStreak || 0, longestStreak),
      history,
      updatedAt: new Date().toISOString(),
    }

    const normalized = normalizeHabit(updated)
    const user = getAuthTokenOrUser()
    if (user) {
      try {
        await api.patch(`/habits/${id}`, normalized)
      } catch (err) {
        console.warn(`[habitService] Cloud logHabitProgress fallback for ${id}:`, err.message)
      }
    }

    habits[index] = normalized
    saveStoredHabits(habits)
    return Promise.resolve(normalized)
  },

  /**
   * Create a new habit.
   */
  async createHabit(habitData) {
    const name = (habitData.name || habitData.title || '').trim()
    if (!name) {
      return Promise.reject(new Error('Habit name cannot be empty.'))
    }

    const habits = getStoredHabits()
    const now = new Date().toISOString()

    // Rapid duplicate submission prevention
    const recentDuplicate = habits.find(
      (h) => (h.name === name || h.title === name) && new Date(now) - new Date(h.createdAt || 0) < 1500
    )
    if (recentDuplicate) {
      return Promise.resolve(recentDuplicate)
    }

    const targetValue = Number(habitData.targetValue) || 1
    const unit = habitData.unit || (targetValue > 1 ? 'times' : 'goal')
    const target = habitData.target || `${targetValue} ${unit}`

    const newHabit = normalizeHabit({
      id: generateUniqueId(habits),
      name,
      title: name,
      description: (habitData.description || '').trim(),
      category: habitData.category || 'Productivity',
      target,
      targetValue,
      unit,
      currentValueToday: 0,
      currentValue: 0,
      completedToday: false,
      frequency: habitData.frequency || 'Daily',
      frequencyType: habitData.frequencyType || habitData.frequency || 'Daily',
      customDays: Array.isArray(habitData.customDays) ? habitData.customDays : [1, 2, 3, 4, 5, 6, 7],
      icon: habitData.icon || 'Flame',
      color: habitData.color || 'amber',
      streak: 0,
      longestStreak: 0,
      bestStreak: 0,
      isPaused: false,
      isArchived: false,
      history: {},
      notes: [],
      createdAt: now,
      updatedAt: now,
    })

    const user = getAuthTokenOrUser()
    if (user) {
      try {
        const response = await api.post('/habits', newHabit)
        if (response.data?.data?.habit) {
          const cloudHabit = normalizeHabit(response.data.data.habit)
          const updatedList = [cloudHabit, ...habits.filter((h) => h.id !== cloudHabit.id)]
          saveStoredHabits(updatedList)
          return Promise.resolve(cloudHabit)
        }
      } catch (err) {
        console.warn('[habitService] Cloud createHabit fallback:', err.message)
      }
    }

    const updatedList = [newHabit, ...habits]
    saveStoredHabits(updatedList)
    return Promise.resolve(newHabit)
  },

  /**
   * Update habit.
   */
  async updateHabit(id, updates = {}) {
    const habits = getStoredHabits()
    const index = habits.findIndex((h) => h.id === id)
    if (index === -1) {
      return Promise.reject(new Error(`Habit "${id}" not found.`))
    }

    const current = habits[index]
    const merged = {
      ...current,
      ...updates,
      updatedAt: new Date().toISOString(),
    }

    const normalized = normalizeHabit(merged)
    const user = getAuthTokenOrUser()
    if (user) {
      try {
        const response = await api.patch(`/habits/${id}`, normalized)
        if (response.data?.data?.habit) {
          const cloud = normalizeHabit(response.data.data.habit)
          habits[index] = cloud
          saveStoredHabits(habits)
          return Promise.resolve(cloud)
        }
      } catch (err) {
        console.warn(`[habitService] Cloud updateHabit fallback for ${id}:`, err.message)
      }
    }

    habits[index] = normalized
    saveStoredHabits(habits)
    return Promise.resolve(normalized)
  },

  /**
   * Archive a habit. Preserves all history, logs, and streaks.
   */
  async archiveHabit(id) {
    return this.updateHabit(id, { isArchived: true })
  },

  /**
   * Restore an archived habit.
   */
  async restoreHabit(id) {
    return this.updateHabit(id, { isArchived: false })
  },

  /**
   * Toggle archive status of a habit.
   */
  async toggleArchiveHabit(id) {
    const habits = getStoredHabits()
    const habit = habits.find((h) => h.id === id)
    if (!habit) {
      return Promise.reject(new Error(`Habit "${id}" not found.`))
    }
    return this.updateHabit(id, { isArchived: !habit.isArchived })
  },

  /**
   * Duplicate a habit.
   */
  async duplicateHabit(id) {
    const habits = getStoredHabits()
    const original = habits.find((h) => h.id === id)
    if (!original) {
      return Promise.reject(new Error(`Habit "${id}" not found.`))
    }

    const now = new Date().toISOString()
    const duplicated = normalizeHabit({
      ...original,
      id: generateUniqueId(habits),
      name: `${original.name} (Copy)`,
      streak: 0,
      longestStreak: 0,
      completedToday: false,
      currentValueToday: 0,
      history: {},
      notes: [],
      createdAt: now,
      updatedAt: now,
    })

    const updated = [duplicated, ...habits]
    saveStoredHabits(updated)
    return Promise.resolve(duplicated)
  },

  /**
   * Toggle pause/resume state of a habit.
   */
  async togglePauseHabit(id) {
    const habits = getStoredHabits()
    const index = habits.findIndex((h) => h.id === id)
    if (index === -1) {
      return Promise.reject(new Error(`Habit "${id}" not found.`))
    }

    const current = habits[index]
    const nextPaused = !current.isPaused

    const updated = {
      ...current,
      isPaused: nextPaused,
      updatedAt: new Date().toISOString(),
    }

    habits[index] = normalizeHabit(updated)
    saveStoredHabits(habits)
    return Promise.resolve(habits[index])
  },

  /**
   * Add a note to a habit.
   */
  async addHabitNote(id, noteText, dateStr = getLocalDateString()) {
    const habits = getStoredHabits()
    const index = habits.findIndex((h) => h.id === id)
    if (index === -1) {
      return Promise.reject(new Error(`Habit "${id}" not found.`))
    }

    const current = habits[index]
    const note = {
      id: `nt-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 5)}`,
      date: dateStr,
      text: (noteText || '').trim(),
      createdAt: new Date().toISOString(),
    }

    const updated = {
      ...current,
      notes: [note, ...(current.notes || [])],
      updatedAt: new Date().toISOString(),
    }

    habits[index] = normalizeHabit(updated)
    saveStoredHabits(habits)
    return Promise.resolve(habits[index])
  },

  /**
   * Delete a note from a habit.
   */
  async deleteHabitNote(id, noteId) {
    const habits = getStoredHabits()
    const index = habits.findIndex((h) => h.id === id)
    if (index === -1) {
      return Promise.reject(new Error(`Habit "${id}" not found.`))
    }

    const current = habits[index]
    const updated = {
      ...current,
      notes: (current.notes || []).filter((n) => n.id !== noteId),
      updatedAt: new Date().toISOString(),
    }

    habits[index] = normalizeHabit(updated)
    saveStoredHabits(habits)
    return Promise.resolve(habits[index])
  },

  /**
   * Delete a habit.
   */
  async deleteHabit(id) {
    const user = getAuthTokenOrUser()
    if (user) {
      try {
        await api.delete(`/habits/${id}`)
      } catch (err) {
        console.warn(`[habitService] Cloud deleteHabit fallback for ${id}:`, err.message)
      }
    }
    const habits = getStoredHabits()
    const filtered = habits.filter((h) => h.id !== id)
    saveStoredHabits(filtered)
    return Promise.resolve(true)
  },

  /**
   * Calculate live stats for Habits.
   */
  calculateStats(habits = []) {
    const unarchived = habits.filter((h) => !h.isArchived)
    const total = unarchived.length
    const archived = habits.filter((h) => h.isArchived).length
    const active = unarchived.filter((h) => !h.isPaused).length
    const paused = unarchived.filter((h) => h.isPaused).length
    const completedToday = unarchived.filter((h) => !h.isPaused && h.completedToday).length
    const activeStreak = unarchived.reduce((max, h) => Math.max(max, h.streak || 0), 0)
    const longestStreak = unarchived.reduce((max, h) => Math.max(max, h.longestStreak || 0, h.streak || 0), 0)
    const completionRate = active > 0 ? Math.round((completedToday / active) * 100) : 0

    // Weekly and Monthly completions across all unarchived habits
    const today = new Date()
    const todayStr = getLocalDateString(today)
    let totalCompletionsThisWeek = 0
    let totalCompletionsThisMonth = 0

    const currentMonthPrefix = todayStr.substring(0, 7) // YYYY-MM
    const startOfWeek = new Date(today)
    const dayOfWeek = today.getDay() === 0 ? 6 : today.getDay() - 1 // 0 = Mon
    startOfWeek.setDate(today.getDate() - dayOfWeek)
    const startOfWeekStr = getLocalDateString(startOfWeek)

    unarchived.forEach((h) => {
      const history = h.history || {}
      Object.entries(history).forEach(([dateStr, entry]) => {
        if (entry && entry.completed) {
          if (dateStr >= startOfWeekStr && dateStr <= todayStr) {
            totalCompletionsThisWeek++
          }
          if (dateStr.startsWith(currentMonthPrefix) && dateStr <= todayStr) {
            totalCompletionsThisMonth++
          }
        }
      })
    })

    return {
      total,
      archived,
      active,
      paused,
      completedToday,
      activeStreak,
      longestStreak,
      completionRate,
      totalCompletionsThisWeek,
      totalCompletionsThisMonth,
    }
  },

  /**
   * Generates calendar month matrix for visual heatmap/calendar rendering.
   */
  getCalendarMatrix(habit, year, month) {
    if (!habit) return []
    const lastDay = new Date(year, month + 1, 0)
    const totalDays = lastDay.getDate()
    const todayStr = getLocalDateString(new Date())

    const targetVal = habit.targetValue || 1
    const history = habit.history || {}
    const isPausedHabit = Boolean(habit.isPaused)

    const days = []
    for (let day = 1; day <= totalDays; day++) {
      const date = new Date(year, month, day)
      const dateStr = getLocalDateString(date)
      const isFuture = dateStr > todayStr
      const isToday = dateStr === todayStr

      const entry = history[dateStr]
      const value = entry ? Number(entry.value) || 0 : 0
      const isCompleted = entry ? Boolean(entry.completed) : false
      const note = entry ? entry.note || '' : ''

      let state = 'missed'
      if (isFuture) {
        state = 'upcoming'
      } else if (isPausedHabit) {
        state = 'paused'
      } else if (isCompleted) {
        state = 'completed'
      } else if (value > 0) {
        state = 'partial'
      } else {
        state = 'missed'
      }

      days.push({
        dayNumber: day,
        dateStr,
        isToday,
        isFuture,
        state,
        value,
        targetValue: targetVal,
        percentage: targetVal > 0 ? Math.min(100, Math.round((value / targetVal) * 100)) : 0,
        note,
      })
    }

    return days
  },
}
