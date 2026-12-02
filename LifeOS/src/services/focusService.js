import { api } from './api.js'
import { auth } from './firebase.js'

const LEGACY_STORAGE_KEY = 'lifeos_focus_db'

export const DEFAULT_FOCUS_SETTINGS = {
  focusDuration: 15,
  deepDuration: 50,
  shortBreakDuration: 30,
  longBreakDuration: 60,
  dailyTargetMinutes: 120,
  autoStartBreak: false,
  autoStartFocus: false,
  timerSoundEnabled: true,
  notificationsEnabled: false,
  soundVolume: 0.5,
}

function getUid() {
  return auth?.currentUser?.uid || 'guest'
}

function getSessionsKey() {
  return `lifeos_focus_db_${getUid()}`
}

function getSettingsKey() {
  return `lifeos_focus_settings_${getUid()}`
}

function getTimerKey() {
  return `lifeos_focus_timer_${getUid()}`
}

function toLocalDateKey(dateInput) {
  const d = new Date(dateInput)
  if (Number.isNaN(d.getTime())) return ''
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function getStoredSessions() {
  try {
    const key = getSessionsKey()
    const raw = localStorage.getItem(key)
    if (raw) {
      const parsed = JSON.parse(raw)
      return Array.isArray(parsed) ? parsed : []
    }
    // Preserve legacy records on first read if user-scoped key is empty
    const legacyRaw = localStorage.getItem(LEGACY_STORAGE_KEY)
    if (legacyRaw) {
      const parsedLegacy = JSON.parse(legacyRaw)
      if (Array.isArray(parsedLegacy) && parsedLegacy.length > 0) {
        localStorage.setItem(key, JSON.stringify(parsedLegacy))
        return parsedLegacy
      }
    }
    return []
  } catch {
    return []
  }
}

function saveStoredSessions(sessions) {
  try {
    localStorage.setItem(getSessionsKey(), JSON.stringify(Array.isArray(sessions) ? sessions : []))
  } catch {
    // ignore storage quota errors
  }
}

function clampInt(val, min, max, fallback) {
  const n = Math.round(Number(val))
  if (!Number.isFinite(n)) return fallback
  return Math.max(min, Math.min(max, n))
}

export const focusService = {
  async getSessions() {
    const local = getStoredSessions()
    if (auth?.currentUser) {
      try {
        const res = await api.get('/focus')
        if (res.data?.status === 'success' && Array.isArray(res.data?.data?.sessions)) {
          const remote = res.data.data.sessions
          // Merge local-only metadata (notes, distractions, linkedGoalTitle, etc.) by id
          const localById = new Map(local.map((s) => [s.id, s]))
          const merged = remote.map((r) => ({ ...(localById.get(r.id) || {}), ...r }))
          saveStoredSessions(merged)
          return merged
        }
      } catch {
        // fallback to local scoped storage
      }
    }
    return local
  },

  async logSession(data) {
    const local = getStoredSessions()
    const completionKey = data.completionKey || null
    if (completionKey && local.some((s) => s.completionKey === completionKey)) {
      return local.find((s) => s.completionKey === completionKey)
    }

    const actualMinutes = Math.max(
      1,
      Math.round(Number(data.actualDurationMinutes ?? data.duration) || 25)
    )
    const plannedMinutes = Math.max(
      1,
      Math.round(Number(data.plannedDurationMinutes ?? data.duration) || actualMinutes)
    )

    const record = {
      id: data.id || `foc-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      duration: actualMinutes,
      actualDurationMinutes: actualMinutes,
      plannedDurationMinutes: plannedMinutes,
      mode: data.mode || 'Pomodoro',
      taskLinked: data.linkedTaskTitle || data.taskLinked || 'Deep Work Sprint',
      linkedTaskId: data.linkedTaskId || null,
      linkedTaskTitle: data.linkedTaskTitle || null,
      linkedGoalId: data.linkedGoalId || null,
      linkedGoalTitle: data.linkedGoalTitle || null,
      notes: data.notes || '',
      distractions: Array.isArray(data.distractions) ? data.distractions : [],
      distractionCount: Array.isArray(data.distractions) ? data.distractions.length : 0,
      startTime: data.startTime || new Date(Date.now() - actualMinutes * 60000).toISOString(),
      endTime: data.endTime || new Date().toISOString(),
      completed: data.completed !== false,
      completionKey,
      createdAt: data.createdAt || new Date().toISOString(),
    }

    const updated = [record, ...local]
    saveStoredSessions(updated)
    window.dispatchEvent(new CustomEvent('lifeos-focus-changed'))

    if (auth?.currentUser) {
      try {
        // Preserve existing /focus API contract fields
        await api.post('/focus', {
          id: record.id,
          duration: record.duration,
          mode: record.mode,
          taskLinked: record.taskLinked,
          completed: record.completed,
          createdAt: record.createdAt,
        })
      } catch {
        // persisted locally; will remain available
      }
    }
    return record
  },

  getSettings() {
    try {
      const raw = localStorage.getItem(getSettingsKey())
      if (!raw) return { ...DEFAULT_FOCUS_SETTINGS }
      const parsed = JSON.parse(raw)
      const migratePreviousDefaults = (value, previousDefaults, nextDefault) =>
        previousDefaults.includes(Number(value)) ? nextDefault : value

      return {
        ...DEFAULT_FOCUS_SETTINGS,
        ...parsed,
        focusDuration: clampInt(
          migratePreviousDefaults(parsed.focusDuration, [25, 30], DEFAULT_FOCUS_SETTINGS.focusDuration),
          1,
          180,
          DEFAULT_FOCUS_SETTINGS.focusDuration
        ),
        deepDuration: clampInt(parsed.deepDuration, 1, 180, DEFAULT_FOCUS_SETTINGS.deepDuration),
        shortBreakDuration: clampInt(
          migratePreviousDefaults(parsed.shortBreakDuration, [5, 60], DEFAULT_FOCUS_SETTINGS.shortBreakDuration),
          1,
          60,
          DEFAULT_FOCUS_SETTINGS.shortBreakDuration
        ),
        longBreakDuration: clampInt(
          migratePreviousDefaults(parsed.longBreakDuration, [15, 120], DEFAULT_FOCUS_SETTINGS.longBreakDuration),
          1,
          180,
          DEFAULT_FOCUS_SETTINGS.longBreakDuration
        ),
        dailyTargetMinutes: clampInt(parsed.dailyTargetMinutes, 10, 720, DEFAULT_FOCUS_SETTINGS.dailyTargetMinutes),
        soundVolume: Math.max(0, Math.min(1, Number(parsed.soundVolume ?? DEFAULT_FOCUS_SETTINGS.soundVolume))),
      }
    } catch {
      return { ...DEFAULT_FOCUS_SETTINGS }
    }
  },

  saveSettings(partial) {
    const current = this.getSettings()
    const next = {
      ...current,
      ...partial,
      focusDuration: clampInt(partial.focusDuration ?? current.focusDuration, 1, 180, current.focusDuration),
      deepDuration: clampInt(partial.deepDuration ?? current.deepDuration, 1, 180, current.deepDuration),
      shortBreakDuration: clampInt(partial.shortBreakDuration ?? current.shortBreakDuration, 1, 60, current.shortBreakDuration),
      longBreakDuration: clampInt(partial.longBreakDuration ?? current.longBreakDuration, 1, 180, current.longBreakDuration),
      dailyTargetMinutes: clampInt(partial.dailyTargetMinutes ?? current.dailyTargetMinutes, 10, 720, current.dailyTargetMinutes),
      soundVolume: Math.max(0, Math.min(1, Number(partial.soundVolume ?? current.soundVolume))),
    }
    try {
      localStorage.setItem(getSettingsKey(), JSON.stringify(next))
    } catch {
      // ignore
    }
    return next
  },

  getTimerState() {
    try {
      const raw = localStorage.getItem(getTimerKey())
      return raw ? JSON.parse(raw) : null
    } catch {
      return null
    }
  },

  saveTimerState(state) {
    try {
      localStorage.setItem(getTimerKey(), JSON.stringify(state))
    } catch {
      // ignore
    }
  },

  clearTimerState() {
    try {
      localStorage.removeItem(getTimerKey())
    } catch {
      // ignore
    }
  },

  async getStats() {
    const sessions = await this.getSessions()
    const completedSessions = sessions.filter((s) => s.completed !== false)

    const today = new Date()
    const todayKey = toLocalDateKey(today)

    const weekAgo = new Date(today)
    weekAgo.setDate(today.getDate() - 6)
    const weekStartKey = toLocalDateKey(weekAgo)

    const monthPrefix = todayKey.slice(0, 7) // YYYY-MM

    let totalMinutes = 0
    let dailyMinutes = 0
    let weeklyMinutes = 0
    let monthlyMinutes = 0
    let totalDistractions = 0
    const calendarMap = {}

    completedSessions.forEach((s) => {
      const mins = Number(s.actualDurationMinutes ?? s.duration) || 0
      totalMinutes += mins
      totalDistractions += Number(s.distractionCount ?? (Array.isArray(s.distractions) ? s.distractions.length : 0)) || 0

      const dateKey = toLocalDateKey(s.endTime || s.createdAt)
      if (!dateKey) return

      if (!calendarMap[dateKey]) {
        calendarMap[dateKey] = { minutes: 0, sessions: 0 }
      }
      calendarMap[dateKey].minutes += mins
      calendarMap[dateKey].sessions += 1

      if (dateKey === todayKey) dailyMinutes += mins
      if (dateKey >= weekStartKey && dateKey <= todayKey) weeklyMinutes += mins
      if (dateKey.startsWith(monthPrefix)) monthlyMinutes += mins
    })

    // Calculate current streak (consecutive local days ending today or yesterday)
    let streak = 0
    const cursor = new Date(today)
    if (!calendarMap[toLocalDateKey(cursor)]) {
      cursor.setDate(cursor.getDate() - 1)
    }
    while (calendarMap[toLocalDateKey(cursor)]) {
      streak += 1
      cursor.setDate(cursor.getDate() - 1)
    }

    const sessionCount = completedSessions.length
    const averageDuration = sessionCount > 0 ? Math.round(totalMinutes / sessionCount) : 0

    return {
      totalMinutes,
      totalHours: Number((totalMinutes / 60).toFixed(1)),
      dailyMinutes,
      weeklyMinutes,
      monthlyMinutes,
      sessionCount,
      streak,
      averageDuration,
      totalDistractions,
      calendarMap,
      recentSessions: completedSessions.slice(0, 10),
      allSessions: completedSessions,
    }
  },
}
