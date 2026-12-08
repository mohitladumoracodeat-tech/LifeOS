import { api } from './api.js'
import { auth } from './firebase.js'
import { taskService } from './taskService.js'
import { goalService } from './goalService.js'
import { habitService } from './habitService.js'
import { routineService } from './routineService.js'
import { eventService } from './eventService.js'
import { noteService } from './noteService.js'
import { journalService } from './journalService.js'
import { focusService } from './focusService.js'

export const DEFAULT_AI_SETTINGS = {
  responseStyle: 'balanced', // concise | balanced | detailed
  language: 'English',
  memoryEnabled: true,
  saveHistory: true,
  voiceAutoSpeak: false,
}

function getUid() {
  return auth?.currentUser?.uid || 'guest'
}

function getChatsKey() {
  return `lifeos_ai_chats_${getUid()}`
}

function getSettingsKey() {
  return `lifeos_ai_settings_${getUid()}`
}

function getUsageKey() {
  return `lifeos_ai_usage_${getUid()}`
}

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

function writeJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

export const aiService = {
  // --- User-Scoped Settings & Usage (Local-Only, No Cross-Device Sync) ---
  getSettings() {
    const saved = readJson(getSettingsKey(), {})
    return { ...DEFAULT_AI_SETTINGS, ...(saved && typeof saved === 'object' ? saved : {}) }
  },

  saveSettings(patch) {
    const next = { ...this.getSettings(), ...patch }
    writeJson(getSettingsKey(), next)
    return next
  },

  getUsage() {
    return readJson(getUsageKey(), { cloudQueries: 0, localInsights: 0, lastUsedAt: null })
  },

  incrementUsage(isCloud) {
    const current = this.getUsage()
    const next = {
      cloudQueries: current.cloudQueries + (isCloud ? 1 : 0),
      localInsights: current.localInsights + (isCloud ? 0 : 1),
      lastUsedAt: new Date().toISOString(),
    }
    writeJson(getUsageKey(), next)
    return next
  },

  // --- User-Scoped Chat History (Local-Only) ---
  getChats() {
    const list = readJson(getChatsKey(), [])
    return Array.isArray(list) ? list : []
  },

  getChatStorageUsage() {
    try {
      const storedChats = localStorage.getItem(getChatsKey()) || ''
      return { bytes: storedChats.length * 2, available: true }
    } catch (error) {
      console.error('Unable to read local chat storage usage:', error)
      return { bytes: 0, available: false }
    }
  },

  createChat(title = 'New Conversation') {
    const chat = {
      id: `chat-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      title,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      messages: [],
    }
    const settings = this.getSettings()
    if (settings.saveHistory) {
      const chats = this.getChats()
      writeJson(getChatsKey(), [chat, ...chats])
    }
    return chat
  },

  saveChat(chat) {
    const settings = this.getSettings()
    if (!settings.saveHistory) return false
    const chats = this.getChats()
    const idx = chats.findIndex((c) => c.id === chat.id)
    const updated = { ...chat, updatedAt: new Date().toISOString() }
    if (idx >= 0) {
      chats[idx] = updated
    } else {
      chats.unshift(updated)
    }
    return writeJson(getChatsKey(), chats)
  },

  renameChat(id, newTitle) {
    const trimmed = (newTitle || '').trim()
    if (!trimmed) return false
    const chats = this.getChats()
    const next = chats.map((c) =>
      c.id === id ? { ...c, title: trimmed, updatedAt: new Date().toISOString() } : c
    )
    return writeJson(getChatsKey(), next)
  },

  clearChat(id) {
    const chats = this.getChats()
    const next = chats.map((c) =>
      c.id === id ? { ...c, messages: [], updatedAt: new Date().toISOString() } : c
    )
    return writeJson(getChatsKey(), next)
  },

  deleteChat(id) {
    const chats = this.getChats()
    const next = chats.filter((c) => c.id !== id)
    return writeJson(getChatsKey(), next)
  },

  deleteAllChats() {
    return writeJson(getChatsKey(), [])
  },

  // --- Real Persisted Data Snapshot ---
  async getLiveSnapshot() {
    const [tasks, goals, habits, routines, events, notes, journal, focusStats] =
      await Promise.all([
        taskService.getTasks().catch(() => []),
        goalService.getGoals().catch(() => []),
        habitService.getHabits().catch(() => []),
        routineService.getRoutines().catch(() => []),
        eventService.getEvents().catch(() => []),
        noteService.getNotes().catch(() => []),
        journalService.getEntries().catch(() => []),
        focusService.getStats().catch(() => ({
          dailyMinutes: 0,
          weeklyMinutes: 0,
          sessionCount: 0,
          streak: 0,
        })),
      ])

    const safeTasks = Array.isArray(tasks) ? tasks : []
    const safeGoals = Array.isArray(goals) ? goals : []
    const safeHabits = Array.isArray(habits) ? habits : []
    const safeRoutines = Array.isArray(routines) ? routines : []
    const safeEvents = Array.isArray(events) ? events : []
    const safeNotes = Array.isArray(notes) ? notes.filter((n) => !n.isDeleted) : []
    const safeJournal = Array.isArray(journal) ? journal : []

    return {
      tasks: safeTasks,
      goals: safeGoals,
      habits: safeHabits,
      routines: safeRoutines,
      events: safeEvents,
      notes: safeNotes,
      journal: safeJournal,
      focusStats,
    }
  },

  // --- Primary AI Query (POST /ai/query) with Honest Local Insights Fallback ---
  async queryAssistant(prompt, context = {}) {
    const settings = this.getSettings()
    const p = (prompt || '').toLowerCase()
    const needsLifeOSContext =
      /task|goal|habit|routine|focus|calendar|event|note|journal|schedule|plan|my |today|week/.test(p)

    const hasToken =
      Boolean(auth?.currentUser) ||
      (typeof localStorage !== 'undefined' && Boolean(localStorage.getItem('lifeos_auth_token')))

    if (hasToken) {
      try {
        let minimalContext = { ...context, responseStyle: settings.responseStyle, language: settings.language }
        if (needsLifeOSContext) {
          const snap = await this.getLiveSnapshot()
          minimalContext = {
            ...minimalContext,
            pendingTasks: snap.tasks.filter((t) => !t.completed).slice(0, 8).map((t) => ({ title: t.title, priority: t.priority, dueDate: t.dueDate })),
            activeGoals: snap.goals.filter((g) => g.status !== 'Completed').slice(0, 5).map((g) => ({ title: g.title, progress: g.progress })),
            focusTodayMinutes: snap.focusStats.dailyMinutes || 0,
          }
        }
        const res = await api.post('/ai/query', { prompt, context: minimalContext })
        if (res.data?.status === 'success' && res.data?.data) {
          this.incrementUsage(true)
          return {
            ...res.data.data,
            isRealAI: Boolean(res.data.data.isRealAI ?? true),
            provider: res.data.data.provider || 'Cloud AI (/ai/query)',
          }
        }
      } catch (err) {
        console.warn('[aiService] Cloud AI query unavailable:', err.message)
      }
    }

    // Honest Local Insights calculated from real persisted data (NOT an AI model)
    this.incrementUsage(false)
    if (!needsLifeOSContext) {
      return {
        reply:
          `[Cloud AI Offline — General-Purpose AI Unavailable]\n` +
          `General-purpose questions (e.g., "${prompt}") and live web search require the backend \`POST /ai/query\` service with a configured AI provider API key.\n` +
          `You can still ask about your local LifeOS Tasks, Goals, Habits, Focus, and Calendar.`,
        suggestions: ['Summarize my pending tasks', 'Check my goal progress', 'Review today’s focus & habits'],
        isRealAI: false,
        provider: 'Local Insights (API Offline)',
      }
    }

    const snap = await this.getLiveSnapshot()
    const pendingTasks = snap.tasks.filter((t) => !t.completed)
    const highPriorityTasks = pendingTasks.filter((t) => t.priority === 'High')
    const activeGoals = snap.goals.filter((g) => g.status !== 'Completed')
    let reply = ''
    let suggestions = [
      'Summarize my pending tasks',
      'Check my goal progress',
      'Review today’s focus & habits',
    ]

    if (p.includes('task') || p.includes('priorit')) {
      reply =
        `[Local Insights — Cloud AI Offline]\n` +
        `• Pending Tasks: ${pendingTasks.length} (${highPriorityTasks.length} High priority)\n` +
        (highPriorityTasks.length > 0
          ? `• Top High-Priority: ${highPriorityTasks
              .slice(0, 3)
              .map((t) => t.title)
              .join(', ')}`
          : '• No High-priority tasks currently pending.')
      suggestions = ['Plan my daily focus', 'Check my goal progress', 'Review calendar events']
    } else if (p.includes('goal')) {
      reply =
        `[Local Insights — Cloud AI Offline]\n` +
        `• Active Goals: ${activeGoals.length} of ${snap.goals.length} total\n` +
        (activeGoals.length > 0
          ? activeGoals
              .slice(0, 3)
              .map((g) => `• ${g.title} (${g.progress ?? 0}% complete)`)
              .join('\n')
          : '• No active goals found.')
      suggestions = ['Summarize my pending tasks', 'Review today’s focus & habits']
    } else {
      reply =
        `[Local Insights — Cloud AI Offline]\n` +
        `• Tasks: ${pendingTasks.length} pending / ${snap.tasks.length} total\n` +
        `• Goals: ${activeGoals.length} active\n` +
        `• Habits: ${snap.habits.length} tracked • Routines: ${snap.routines.length}\n` +
        `• Focus Today: ${snap.focusStats.dailyMinutes || 0}m (${snap.focusStats.sessionCount || 0} sessions)\n` +
        `Note: Cloud AI (/ai/query) is currently offline, so this summary is computed directly from your local persisted records.`
    }

    return {
      reply,
      suggestions,
      isRealAI: false,
      provider: 'Local Insights (API Offline)',
    }
  },
}
