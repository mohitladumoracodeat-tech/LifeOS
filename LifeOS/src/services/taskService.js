/**
 * taskService.js
 * Dedicated Data Management Service for Tasks.
 * Implements Cloud Firestore persistence via Express Backend REST API,
 * with resilient LocalStorage data caching, non-destructive migration, and schema validation.
 */

import { taskSchema } from '../modules/tasks/taskSchema.js'
import { api } from './api.js'
import { auth } from './firebase.js'

const STORAGE_KEY = 'lifeos_tasks_db'
const MIGRATION_PREFIX = 'lifeos_tasks_migrated_'

// Realistic initial sample tasks for first-time application bootstrap
const INITIAL_TASKS = [
  {
    id: 'task-101',
    title: 'Architect LifeOS Distributed Event Pipeline',
    description: 'Design the micro-service event architecture for real-time telemetry ingestion and multi-node synchronization.',
    priority: 'Urgent',
    status: 'In Progress',
    category: 'Work',
    startDate: '2026-11-20',
    dueDate: '2026-11-28',
    startTime: '09:00',
    endTime: '12:30',
    tags: ['Architecture', 'System', 'High-Priority'],
    subtasks: [
      { id: 'sub-1', title: 'Define event bus contract schemas', completed: true },
      { id: 'sub-2', title: 'Benchmark broker throughput at 10k eps', completed: true },
      { id: 'sub-3', title: 'Draft disaster recovery failover specs', completed: false },
      { id: 'sub-4', title: 'Review security envelope encryption', completed: false },
    ],
    recurrence: 'None',
    reminder: '1h Before',
    notes: 'Must ensure compliance with ISO-27001 data isolation requirements. Coordinate with security architect on Friday.',
    isArchived: false,
    createdAt: '2026-11-20T08:30:00.000Z',
    updatedAt: '2026-11-25T14:15:00.000Z',
    activities: [
      { id: 'act-1', timestamp: '2026-11-20T08:30:00.000Z', type: 'created', description: 'Task initialized by Mohit' },
      { id: 'act-2', timestamp: '2026-11-22T10:00:00.000Z', type: 'status', description: 'Status updated to In Progress' },
      { id: 'act-3', timestamp: '2026-11-24T16:20:00.000Z', type: 'subtask', description: 'Completed "Benchmark broker throughput"' },
    ],
  },
  {
    id: 'task-102',
    title: 'Refactor UI Design Tokens & Theme Variables',
    description: 'Harmonize Tailwind CSS v3 dark/light palettes, glassmorphism filters, and neon glow presets across all module cards.',
    priority: 'High',
    status: 'Completed',
    category: 'Work',
    startDate: '2026-11-18',
    dueDate: '2026-11-24',
    startTime: '13:00',
    endTime: '17:00',
    tags: ['Design-System', 'Tailwind', 'UX'],
    subtasks: [
      { id: 'sub-201', title: 'Audit color contrast ratios for WCAG AAA', completed: true },
      { id: 'sub-202', title: 'Consolidate card shadow tokens', completed: true },
      { id: 'sub-203', title: 'Build SweetAlert2 custom theme skin', completed: true },
    ],
    recurrence: 'None',
    reminder: 'None',
    notes: 'Completed ahead of schedule with 100% theme transition compliance.',
    isArchived: false,
    createdAt: '2026-11-18T10:00:00.000Z',
    updatedAt: '2026-11-24T17:00:00.000Z',
    activities: [
      { id: 'act-10', timestamp: '2026-11-18T10:00:00.000Z', type: 'created', description: 'Task initialized by Mohit' },
      { id: 'act-11', timestamp: '2026-11-24T17:00:00.000Z', type: 'status', description: 'Task marked as Completed' },
    ],
  },
  {
    id: 'task-103',
    title: 'Biometric VO2 Max & Lactate Threshold Testing',
    description: 'Complete high-intensity cardiovascular performance diagnostic at sports science lab.',
    priority: 'Medium',
    status: 'Pending',
    category: 'Health',
    startDate: '2026-11-29',
    dueDate: '2026-11-30',
    startTime: '07:30',
    endTime: '09:00',
    tags: ['Fitness', 'Cardio', 'Health-Telemetry'],
    subtasks: [
      { id: 'sub-301', title: 'Fasting protocol starting 10 PM day before', completed: false },
      { id: 'sub-302', title: 'Calibrate chest strap heart-rate monitor', completed: false },
      { id: 'sub-303', title: 'Export telemetry to Apple Health / Garmin matrix', completed: false },
    ],
    recurrence: 'Monthly',
    reminder: '1d Before',
    notes: 'Bring electrolyte pack and recovery hydration mix.',
    isArchived: false,
    createdAt: '2026-11-24T09:00:00.000Z',
    updatedAt: '2026-11-24T09:00:00.000Z',
    activities: [
      { id: 'act-20', timestamp: '2026-11-24T09:00:00.000Z', type: 'created', description: 'Task initialized' },
    ],
  },
  {
    id: 'task-104',
    title: 'Monthly Capital Allocation & Index Rebalancing',
    description: 'Execute quantitative DCA rules across global index ETF vaults and high-yield reserve accounts.',
    priority: 'High',
    status: 'Pending',
    category: 'Finance',
    startDate: '2026-11-27',
    dueDate: '2026-11-27',
    startTime: '18:00',
    endTime: '19:00',
    tags: ['Finance', 'Investment', 'DCA'],
    subtasks: [
      { id: 'sub-401', title: 'Review tax-advantaged account contributions', completed: false },
      { id: 'sub-402', title: 'Transfer automated surplus into vault 01', completed: false },
    ],
    recurrence: 'Monthly',
    reminder: '1h Before',
    notes: 'Target allocation: 70% Global Equities, 20% Hard Reserve Assets, 10% Opportunistic Liquid Buffer.',
    isArchived: false,
    createdAt: '2026-11-21T11:00:00.000Z',
    updatedAt: '2026-11-21T11:00:00.000Z',
    activities: [
      { id: 'act-30', timestamp: '2026-11-21T11:00:00.000Z', type: 'created', description: 'Task created via Financial Routine' },
    ],
  },
  {
    id: 'task-105',
    title: 'Deep Learning Papers: Reasoning in Agent Workflows',
    description: 'Read and summarize 3 recent papers on multi-agent consensus and heuristic reflection mechanisms.',
    priority: 'Low',
    status: 'In Progress',
    category: 'Learning',
    startDate: '2026-11-25',
    dueDate: '2026-12-02',
    startTime: '20:00',
    endTime: '21:30',
    tags: ['AI', 'Research', 'Cognition'],
    subtasks: [
      { id: 'sub-501', title: 'Paper 1: Chain of Continuous Exploration', completed: true },
      { id: 'sub-502', title: 'Paper 2: Latent State Verification Protocols', completed: false },
      { id: 'sub-503', title: 'Synthesize mental model note in Second Brain', completed: false },
    ],
    recurrence: 'Weekly',
    reminder: 'None',
    notes: 'Store markdown extracts in LifeOS Notes module under tag #AI-Synthesis.',
    isArchived: false,
    createdAt: '2026-11-25T14:00:00.000Z',
    updatedAt: '2026-11-26T18:00:00.000Z',
    activities: [
      { id: 'act-40', timestamp: '2026-11-25T14:00:00.000Z', type: 'created', description: 'Task initialized by Mohit' },
      { id: 'act-41', timestamp: '2026-11-26T18:00:00.000Z', type: 'subtask', description: 'Completed subtask Paper 1' },
    ],
  },
  {
    id: 'task-106',
    title: 'Home Ergonomics & Ambient Lighting Calibration',
    description: 'Set up automated circadian light shifts at 7:30 PM (warm 2200K) to optimize melatonin onset.',
    priority: 'Low',
    status: 'Cancelled',
    category: 'Personal',
    startDate: '2026-11-15',
    dueDate: '2026-11-19',
    startTime: '',
    endTime: '',
    tags: ['Home', 'Sleep', 'Automation'],
    subtasks: [
      { id: 'sub-601', title: 'Connect Zigbee hub to local Home Assistant', completed: true },
      { id: 'sub-602', title: 'Define sunset transition automation curves', completed: false },
    ],
    recurrence: 'None',
    reminder: 'None',
    notes: 'Cancelled due to hardware firmware update delay. Will re-schedule in December.',
    isArchived: false,
    createdAt: '2026-11-15T12:00:00.000Z',
    updatedAt: '2026-11-19T10:00:00.000Z',
    activities: [
      { id: 'act-50', timestamp: '2026-11-15T12:00:00.000Z', type: 'created', description: 'Task initialized' },
      { id: 'act-51', timestamp: '2026-11-19T10:00:00.000Z', type: 'status', description: 'Status marked as Cancelled' },
    ],
  },
]

function emitTasksChanged() {
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    try {
      window.dispatchEvent(new CustomEvent('lifeos-tasks-changed'))
    } catch {
      // ignore
    }
  }
}

/**
 * Resilient reader for LocalStorage tasks.
 * Handles missing key, empty strings, valid empty arrays [], null strings, corrupted JSON.
 * Always guarantees an Array return value and heals storage.
 */
function getStoredTasks() {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null
    
    // Genuinely missing key (first-ever launch)
    if (raw === null) {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_TASKS))
      }
      return INITIAL_TASKS
    }

    // Empty string
    if (!raw.trim()) {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_KEY, JSON.stringify([]))
      }
      return []
    }

    const parsed = JSON.parse(raw)
    
    // Valid Array
    if (Array.isArray(parsed)) {
      return parsed
    }

    console.warn('[taskService] Stored tasks data was non-array, resetting to safe empty state.')
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, JSON.stringify([]))
    }
    return []
  } catch (err) {
    console.error('[taskService] Failed to parse stored tasks, recovering safe empty state:', err)
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, JSON.stringify([]))
    }
    return []
  }
}

function saveStoredTasks(tasks) {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.isArray(tasks) ? tasks : []))
    }
    emitTasksChanged()
  } catch (err) {
    console.error('[taskService] Failed to save tasks to localStorage:', err)
  }
}

function generateUniqueId(existingTasks = []) {
  let id = `task-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 7)}`
  while (existingTasks.some((t) => t.id === id)) {
    id = `task-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 7)}`
  }
  return id
}

function getAuthenticatedUser() {
  if (typeof window === 'undefined') return null
  try {
    if (auth && auth.currentUser) {
      return auth.currentUser
    }
    const token = localStorage.getItem('lifeos_auth_token')
    if (token) {
      return { uid: 'token_user', token }
    }
  } catch {
    // ignore
  }
  return null
}

export const taskService = {
  /**
   * Safe, non-destructive migration of existing LocalStorage tasks into Cloud Firestore.
   */
  async checkAndMigrateTasks(user) {
    if (!user || !user.uid || typeof localStorage === 'undefined') return
    const migrationKey = `${MIGRATION_PREFIX}${user.uid}`
    if (localStorage.getItem(migrationKey) === 'true') {
      return
    }

    try {
      const localTasks = getStoredTasks()
      if (Array.isArray(localTasks) && localTasks.length > 0) {
        console.log(`[taskService] Migrating ${localTasks.length} local tasks to Cloud Firestore for user ${user.uid}...`)
        const response = await api.post('/tasks/migrate', { tasks: localTasks })
        if (response.data?.success) {
          localStorage.setItem(migrationKey, 'true')
          console.log(`[taskService] Migration verified: ${response.data.data.migratedCount} new tasks stored.`)
        }
      } else {
        localStorage.setItem(migrationKey, 'true')
      }
    } catch (err) {
      console.warn('[taskService] Task migration deferred due to network error:', err.message)
    }
  },

  /**
   * Reads all tasks from backend with automatic migration and local fallback.
   */
  async getTasks(query = {}) {
    const user = getAuthenticatedUser()
    if (user) {
      try {
        await this.checkAndMigrateTasks(user)
        const response = await api.get('/tasks', { params: query })
        const cloudTasks = response.data?.data?.tasks
        if (Array.isArray(cloudTasks)) {
          saveStoredTasks(cloudTasks)
          return cloudTasks
        }
      } catch (err) {
        console.warn('[taskService] Cloud getTasks fallback to local cache:', err.message)
      }
    }
    return Promise.resolve(getStoredTasks())
  },

  /**
   * Reads task by ID.
   */
  async getTaskById(id) {
    // 1. Fast resolve from local cache
    const localTasks = getStoredTasks()
    const cachedTask = localTasks.find((t) => t.id === id)
    if (cachedTask) {
      return Promise.resolve(cachedTask)
    }

    // 2. Fallback to Cloud Backend
    const user = getAuthenticatedUser()
    if (user) {
      try {
        const response = await api.get(`/tasks/${id}`)
        if (response.data?.data?.task) {
          return response.data.data.task
        }
      } catch (err) {
        console.warn(`[taskService] Cloud getTaskById fallback for ${id}:`, err.message)
      }
    }

    return Promise.reject(new Error(`Task with id "${id}" not found.`))
  },

  /**
   * Creates new task with schema validation.
   */
  async createTask(taskData) {
    // Service-level validation
    const validation = taskSchema.safeParse(taskData)
    if (!validation.success) {
      const errorMsg =
        (validation.error?.issues || validation.error?.errors || [])
          .map((e) => e.message)
          .join('. ') ||
        validation.error?.message ||
        'Validation failed'
      return Promise.reject(new Error(`Validation failed: ${errorMsg}`))
    }

    const validated = validation.data
    const user = getAuthenticatedUser()

    if (user) {
      try {
        const response = await api.post('/tasks', validated)
        if (response.data?.data?.task) {
          const created = response.data.data.task
          const localTasks = getStoredTasks()
          saveStoredTasks([created, ...localTasks.filter((t) => t.id !== created.id)])
          return created
        }
      } catch (err) {
        console.warn('[taskService] Cloud createTask fallback to local storage:', err.message)
      }
    }

    const tasks = getStoredTasks()
    const now = new Date().toISOString()

    const recentDuplicate = tasks.find(
      (t) =>
        t.title === validated.title &&
        t.dueDate === validated.dueDate &&
        t.category === validated.category &&
        new Date(now) - new Date(t.createdAt) < 1500
    )
    if (recentDuplicate) {
      return Promise.resolve(recentDuplicate)
    }

    const id = validated.id && !tasks.some((t) => t.id === validated.id)
      ? validated.id
      : generateUniqueId(tasks)

    const newTask = {
      ...validated,
      id,
      isArchived: Boolean(validated.isArchived),
      createdAt: now,
      updatedAt: now,
      activities: [
        {
          id: `act-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`,
          timestamp: now,
          type: 'created',
          description: `Task "${validated.title}" initialized`,
        },
      ],
    }

    const updatedList = [newTask, ...tasks]
    saveStoredTasks(updatedList)
    return Promise.resolve(newTask)
  },

  /**
   * Updates existing task with validation.
   */
  async updateTask(id, updates) {
    const user = getAuthenticatedUser()
    if (user) {
      try {
        const response = await api.patch(`/tasks/${id}`, updates)
        if (response.data?.data?.task) {
          const updated = response.data.data.task
          const tasks = getStoredTasks()
          const index = tasks.findIndex((t) => t.id === id)
          if (index !== -1) {
            tasks[index] = updated
            saveStoredTasks(tasks)
          }
          return updated
        }
      } catch (err) {
        console.warn(`[taskService] Cloud updateTask fallback for ${id}:`, err.message)
      }
    }

    const tasks = getStoredTasks()
    const index = tasks.findIndex((t) => t.id === id)
    if (index === -1) {
      return Promise.reject(new Error(`Task with id "${id}" not found.`))
    }

    const currentTask = tasks[index]
    const mergedData = { ...currentTask, ...updates }

    const validation = taskSchema.safeParse(mergedData)
    if (!validation.success) {
      const errorMsg =
        (validation.error?.issues || validation.error?.errors || [])
          .map((e) => e.message)
          .join('. ') ||
        validation.error?.message ||
        'Validation failed'
      return Promise.reject(new Error(`Validation failed: ${errorMsg}`))
    }

    const now = new Date().toISOString()
    const newActivities = updates.activities ? [...updates.activities] : [...(currentTask.activities || [])]

    if (!updates.activities) {
      if (updates.status && updates.status !== currentTask.status) {
        newActivities.push({
          id: `act-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`,
          timestamp: now,
          type: 'status',
          description: `Status changed from ${currentTask.status} to ${updates.status}`,
        })
      } else if (updates.isArchived !== undefined && updates.isArchived !== currentTask.isArchived) {
        newActivities.push({
          id: `act-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`,
          timestamp: now,
          type: 'archive',
          description: updates.isArchived ? 'Task archived' : 'Task restored from archive',
        })
      } else {
        newActivities.push({
          id: `act-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`,
          timestamp: now,
          type: 'updated',
          description: 'Task parameters updated',
        })
      }
    }

    const updatedTask = {
      ...validation.data,
      id: currentTask.id,
      createdAt: currentTask.createdAt,
      updatedAt: now,
      activities: newActivities,
    }

    tasks[index] = updatedTask
    saveStoredTasks(tasks)
    return Promise.resolve(updatedTask)
  },

  /**
   * Deletes task permanently.
   */
  async deleteTask(id) {
    const user = getAuthenticatedUser()
    if (user) {
      try {
        await api.delete(`/tasks/${id}`)
      } catch (err) {
        console.warn(`[taskService] Cloud deleteTask fallback for ${id}:`, err.message)
      }
    }

    const tasks = getStoredTasks()
    const filtered = tasks.filter((t) => t.id !== id)
    saveStoredTasks(filtered)
    return Promise.resolve(true)
  },

  /**
   * Duplicates task.
   */
  async duplicateTask(id) {
    const task = await this.getTaskById(id)
    const duplicateData = {
      ...task,
      title: `${task.title} (Copy)`,
      status: 'Pending',
      subtasks: (task.subtasks || []).map((s) => ({
        ...s,
        id: `sub-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`,
        completed: false,
      })),
    }
    delete duplicateData.id
    delete duplicateData.createdAt
    delete duplicateData.updatedAt
    delete duplicateData.activities

    return this.createTask(duplicateData)
  },

  /**
   * Toggles task completion.
   */
  async toggleTaskCompletion(id) {
    const task = await this.getTaskById(id)
    const hasActiveSubtasks = (task.subtasks || []).some((s) => s.completed)
    const newStatus =
      task.status === 'Completed'
        ? hasActiveSubtasks
          ? 'In Progress'
          : 'Pending'
        : 'Completed'
    return this.updateTask(id, { status: newStatus })
  },

  /**
   * Toggles subtask item completion.
   */
  async toggleSubtask(taskId, subtaskId) {
    const task = await this.getTaskById(taskId)
    let toggledSubtaskTitle = ''
    let newCompletedState = false

    const updatedSubtasks = (task.subtasks || []).map((s) => {
      if (s.id === subtaskId) {
        newCompletedState = !s.completed
        toggledSubtaskTitle = s.title
        return { ...s, completed: newCompletedState }
      }
      return s
    })

    const now = new Date().toISOString()
    const newActivities = [
      ...(task.activities || []),
      {
        id: `act-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`,
        timestamp: now,
        type: 'subtask',
        description: `${newCompletedState ? 'Completed' : 'Reopened'} checklist item: "${toggledSubtaskTitle}"`,
      },
    ]

    const allDone = updatedSubtasks.length > 0 && updatedSubtasks.every((s) => s.completed)
    const newStatus = allDone && task.status !== 'Completed' ? 'Completed' : task.status

    return this.updateTask(taskId, {
      subtasks: updatedSubtasks,
      status: newStatus,
      activities: newActivities,
    })
  },

  /**
   * Archives a task.
   */
  async archiveTask(id) {
    return this.updateTask(id, { isArchived: true })
  },

  /**
   * Restores an archived task.
   */
  async restoreTask(id) {
    return this.updateTask(id, { isArchived: false })
  },

  /**
   * Bulk updates tasks status.
   */
  async bulkUpdateStatus(ids = [], status) {
    for (const id of ids) {
      await this.updateTask(id, { status })
    }
    return Promise.resolve(true)
  },

  /**
   * Bulk deletes tasks.
   */
  async bulkDelete(ids = []) {
    for (const id of ids) {
      await this.deleteTask(id)
    }
    return Promise.resolve(true)
  },

  /**
   * Bulk archives tasks.
   */
  async bulkArchive(ids = []) {
    for (const id of ids) {
      await this.updateTask(id, { isArchived: true })
    }
    return Promise.resolve(true)
  },
}

export default taskService
