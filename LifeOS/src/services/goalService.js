/**
 * goalService.js
 * Frontend Service for Goals with Cloud Sync, Firestore persistence, and strict LocalStorage resilience.
 */

import { api } from './api.js'
import { auth } from './firebase.js'

const STORAGE_KEY = 'lifeos_goals_db'
const MIGRATION_PREFIX = 'lifeos_goals_migrated_'

const INITIAL_GOALS = [
  {
    id: 'gl-1',
    title: 'Scale LifeOS Microservices & SaaS Architecture',
    category: 'Career',
    progress: 75,
    targetDate: '2026-12-31',
    status: 'Active',
    tier: 'P1 High',
    description: 'Complete full architecture migration, cloud database sync, and high-velocity telemetry.',
    milestones: [
      { id: 'm-1', title: 'Complete Firebase & Cloud Firestore backend', completed: true },
      { id: 'm-2', title: 'Integrate offline-first dual caching', completed: true },
      { id: 'm-3', title: 'Execute full production deployment', completed: false },
    ],
    createdAt: new Date().toISOString(),
  },
  {
    id: 'gl-2',
    title: 'Complete Half-Marathon (21.1 km in < 1h 55m)',
    category: 'Health',
    progress: 65,
    targetDate: '2026-11-30',
    status: 'Active',
    tier: 'P1 High',
    description: 'Progressive endurance program with zone 2 aerobic base building and VO2 max sprints.',
    milestones: [
      { id: 'm-201', title: 'Achieve 15km continuous zone 2 run', completed: true },
      { id: 'm-202', title: 'Lactate threshold testing', completed: true },
      { id: 'm-203', title: 'Official race participation', completed: false },
    ],
    createdAt: new Date().toISOString(),
  },
  {
    id: 'gl-3',
    title: 'Read 24 High-Impact Non-Fiction Books',
    category: 'Learning',
    progress: 85,
    targetDate: '2026-12-31',
    status: 'Active',
    tier: 'P2 Medium',
    description: 'Systems thinking, mental models, decentralized networks, and neuroscience literature.',
    milestones: [
      { id: 'm-301', title: 'Complete first 18 books with notes', completed: true },
      { id: 'm-302', title: 'Synthesize mental models repository', completed: true },
      { id: 'm-303', title: 'Finish remaining 6 target titles', completed: false },
    ],
    createdAt: new Date().toISOString(),
  },
  {
    id: 'gl-4',
    title: 'Establish 90% Circadian Sleep Consistency',
    category: 'Wellness',
    progress: 70,
    targetDate: '2026-12-31',
    status: 'Active',
    tier: 'P2 Medium',
    description: 'Fixed 22:30 lights out, morning sunlight exposure, zero caffeine after 14:00.',
    milestones: [
      { id: 'm-401', title: 'Maintain 30-day streak of fixed bedtime', completed: true },
      { id: 'm-402', title: 'Eliminate screen light 60m before bed', completed: false },
    ],
    createdAt: new Date().toISOString(),
  },
]

function emitGoalsChanged() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('lifeos-goals-changed'))
  }
}

function getSafeStorage() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) return window.localStorage
    if (typeof localStorage !== 'undefined') return localStorage
  } catch { }
  return null
}

function getStoredGoals() {
  const storage = getSafeStorage()
  try {
    const raw = storage ? storage.getItem(STORAGE_KEY) : null
    if (raw === null) {
      if (storage) storage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_GOALS))
      return INITIAL_GOALS
    }
    if (!raw.trim()) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch (err) {
    console.error('[goalService] Error reading goals from localStorage:', err)
    return []
  }
}

function saveStoredGoals(goals) {
  const storage = getSafeStorage()
  try {
    if (storage) {
      storage.setItem(STORAGE_KEY, JSON.stringify(Array.isArray(goals) ? goals : []))
    }
    emitGoalsChanged()
  } catch (err) {
    console.error('[goalService] Error saving goals to localStorage:', err)
  }
}

export const goalService = {
  async getGoals(params = {}) {
    const local = getStoredGoals()
    const currentUser = auth.currentUser
    if (currentUser) {
      const migrationKey = `${MIGRATION_PREFIX}${currentUser.uid}`
      const hasMigrated = getSafeStorage()?.getItem(migrationKey)
      if (!hasMigrated && local.length > 0) {
        try {
          await api.post('/goals/migrate', { goals: local })
          getSafeStorage()?.setItem(migrationKey, 'true')
        } catch (e) {
          console.warn('[goalService] Initial goal migration deferred:', e.message)
        }
      }

      try {
        const response = await api.get('/goals', { params })
        if (response.data?.status === 'success' && Array.isArray(response.data?.data?.goals)) {
          const cloudGoals = response.data.data.goals
          saveStoredGoals(cloudGoals)
          return cloudGoals
        }
      } catch (err) {
        console.warn('[goalService] Cloud fetch failed, serving local cache:', err.message)
      }
    }
    return local
  },

  async getGoalById(id) {
    const local = getStoredGoals()
    const existing = local.find((g) => g.id === id)
    if (auth.currentUser) {
      try {
        const response = await api.get(`/goals/${id}`)
        if (response.data?.status === 'success' && response.data?.data?.goal) {
          return response.data.data.goal
        }
      } catch { }
    }
    return existing || null
  },

  async createGoal(goalData) {
    const title = (goalData.title || '').trim()
    if (!title) throw new Error('Goal title cannot be empty.')

    const goals = getStoredGoals()
    const now = new Date().toISOString()
    const newGoal = {
      id: `gl-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 7)}`,
      title,
      description: goalData.description || '',
      category: goalData.category || 'Career',
      progress: Math.min(100, Math.max(0, Number(goalData.progress) || 0)),
      targetDate: goalData.targetDate || '2026-12-31',
      status: goalData.status || 'Active',
      tier: goalData.tier || 'P1 High',
      milestones: Array.isArray(goalData.milestones) ? goalData.milestones : [],
      createdAt: now,
      updatedAt: now,
    }

    // Save locally
    const updated = [newGoal, ...goals]
    saveStoredGoals(updated)

    // Save to Cloud
    if (auth.currentUser) {
      try {
        const response = await api.post('/goals', newGoal)
        if (response.data?.data?.goal) {
          const cloudGoal = response.data.data.goal
          const synced = updated.map((g) => (g.id === newGoal.id ? cloudGoal : g))
          saveStoredGoals(synced)
          return cloudGoal
        }
      } catch (err) {
        console.warn('[goalService] Created goal locally (cloud deferred):', err.message)
      }
    }
    return newGoal
  },

  async updateGoal(id, updates) {
    const goals = getStoredGoals()
    const updated = goals.map((g) => (g.id === id ? { ...g, ...updates, updatedAt: new Date().toISOString() } : g))
    saveStoredGoals(updated)

    if (auth.currentUser) {
      try {
        await api.patch(`/goals/${id}`, updates)
      } catch (err) {
        console.warn('[goalService] Cloud update failed, kept in local cache:', err.message)
      }
    }
    return updated.find((g) => g.id === id)
  },

  async deleteGoal(id) {
    const goals = getStoredGoals()
    const filtered = goals.filter((g) => g.id !== id)
    saveStoredGoals(filtered)

    if (auth.currentUser) {
      try {
        await api.delete(`/goals/${id}`)
      } catch (err) {
        console.warn('[goalService] Cloud delete failed, removed locally:', err.message)
      }
    }
    return true
  },

  calculateStats(goals = []) {
    const total = goals.length
    const active = goals.filter((g) => g.status === 'Active').length
    const completed = goals.filter((g) => (g.progress || 0) >= 100 || g.status === 'Completed').length
    const avgProgress = total > 0 ? Math.round(goals.reduce((sum, g) => sum + (g.progress || 0), 0) / total) : 0
    return { total, active, completed, avgProgress }
  },
}
