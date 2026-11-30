/**
 * Task Utility Functions for Statistics, Filtering, Sorting, and Formatting
 * Uses resilient local calendar date calculation without UTC shifts.
 */

/**
 * Returns a local calendar date string in YYYY-MM-DD format.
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
 * Safely parses a YYYY-MM-DD string into a local midnight Date object.
 * Prevents UTC timezone shifts across timezones (including UTC+5:30 and Americas UTC-5).
 */
export function parseLocalDate(dateStr) {
  if (!dateStr || typeof dateStr !== 'string') return null
  const parts = dateStr.trim().split('-')
  if (parts.length !== 3) return null
  const y = parseInt(parts[0], 10)
  const m = parseInt(parts[1], 10) - 1
  const d = parseInt(parts[2], 10)
  if (isNaN(y) || isNaN(m) || isNaN(d)) return null
  const parsed = new Date(y, m, d, 0, 0, 0, 0)
  return isNaN(parsed.getTime()) ? null : parsed
}

export function isTaskOverdue(task) {
  if (!task || !task.dueDate || task.status === 'Completed' || task.status === 'Cancelled' || task.isArchived) {
    return false
  }
  const dueDate = parseLocalDate(task.dueDate)
  if (!dueDate) return false

  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return dueDate < today
}

export function isDueToday(task) {
  if (!task || !task.dueDate) return false
  const todayStr = getLocalDateString(new Date())
  return task.dueDate === todayStr
}

export function isDueThisWeek(task) {
  if (!task || !task.dueDate) return false
  const dueDate = parseLocalDate(task.dueDate)
  if (!dueDate) return false

  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const currentDayOfWeek = today.getDay() // 0 = Sunday

  // Start of week: Sunday 00:00:00
  const startOfWeek = new Date(today)
  startOfWeek.setDate(today.getDate() - currentDayOfWeek)
  startOfWeek.setHours(0, 0, 0, 0)

  // End of week: Saturday 23:59:59.999
  const endOfWeek = new Date(startOfWeek)
  endOfWeek.setDate(startOfWeek.getDate() + 6)
  endOfWeek.setHours(23, 59, 59, 999)

  return dueDate >= startOfWeek && dueDate <= endOfWeek
}

export function calculateTaskStats(tasks = []) {
  if (!Array.isArray(tasks)) {
    return {
      total: 0,
      completed: 0,
      inProgress: 0,
      pending: 0,
      cancelled: 0,
      overdue: 0,
      archived: 0,
      completionRate: 0,
    }
  }

  const activeTasks = tasks.filter((t) => !t.isArchived)
  const total = activeTasks.length
  const completed = activeTasks.filter((t) => t.status === 'Completed').length
  const inProgress = activeTasks.filter((t) => t.status === 'In Progress').length
  const pending = activeTasks.filter((t) => t.status === 'Pending').length
  const cancelled = activeTasks.filter((t) => t.status === 'Cancelled').length
  const overdue = activeTasks.filter(isTaskOverdue).length
  const archived = tasks.filter((t) => t.isArchived).length
  const highPriority = activeTasks.filter((t) => t.priority === 'Urgent' || t.priority === 'High').length
  const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0

  return {
    total,
    completed,
    inProgress,
    pending,
    cancelled,
    overdue,
    archived,
    highPriority,
    completionRate,
  }
}

export function getPriorityBadgeProps(priority) {
  switch (priority) {
    case 'Urgent':
      return { variant: 'danger', dot: true, glow: true }
    case 'High':
      return { variant: 'warning', dot: true }
    case 'Medium':
      return { variant: 'primary', dot: false }
    case 'Low':
    default:
      return { variant: 'sage', dot: false }
  }
}

export function getStatusBadgeProps(status) {
  switch (status) {
    case 'Completed':
      return { variant: 'sage', dot: true }
    case 'In Progress':
      return { variant: 'slate', dot: true }
    case 'Cancelled':
      return { variant: 'default', dot: false }
    case 'Pending':
    default:
      return { variant: 'terracotta', dot: false }
  }
}

export function getCategoryColor(category) {
  switch (category) {
    case 'Work':
      return 'bg-slate-blue-500/10 text-slate-blue-600 dark:text-slate-blue-400 border-slate-blue-500/20'
    case 'Health':
      return 'bg-brand-500/10 text-brand-600 dark:text-brand-400 border-brand-500/20'
    case 'Finance':
      return 'bg-terracotta-500/10 text-terracotta-600 dark:text-terracotta-400 border-terracotta-500/20'
    case 'Learning':
      return 'bg-slate-blue-500/10 text-slate-blue-600 dark:text-slate-blue-400 border-slate-blue-500/20'
    case 'Personal':
      return 'bg-terracotta-500/10 text-terracotta-600 dark:text-terracotta-400 border-terracotta-500/20'
    case 'System':
    default:
      return 'bg-forest-500/10 text-forest-600 dark:text-dark-text-secondary border-forest-500/20'
  }
}

export function filterTasks(tasks = [], filters = {}) {
  if (!Array.isArray(tasks)) return []

  const {
    search = '',
    status = 'All',
    priority = 'All',
    category = 'All',
    dateRange = 'All',
    includeArchived = false,
  } = filters

  return tasks.filter((task) => {
    if (!task) return false

    // Archive filter
    if (includeArchived) {
      if (!task.isArchived) return false
    } else {
      if (task.isArchived) return false
    }

    // Status filter
    if (status !== 'All' && task.status !== status) {
      return false
    }

    // Priority filter
    if (priority !== 'All' && task.priority !== priority) {
      return false
    }

    // Category filter
    if (category !== 'All' && task.category !== category) {
      return false
    }

    // Date range filter
    if (dateRange === 'Today' && !isDueToday(task)) {
      return false
    }
    if (dateRange === 'This Week' && !isDueThisWeek(task)) {
      return false
    }
    if (dateRange === 'Overdue' && !isTaskOverdue(task)) {
      return false
    }

    // Search query filter (matches title, description, tags, category)
    if (search.trim()) {
      const q = search.toLowerCase().trim()
      const inTitle = task.title?.toLowerCase().includes(q)
      const inDesc = task.description?.toLowerCase().includes(q)
      const inCategory = task.category?.toLowerCase().includes(q)
      const inTags = Array.isArray(task.tags) && task.tags.some((t) => t.toLowerCase().includes(q))
      if (!inTitle && !inDesc && !inCategory && !inTags) {
        return false
      }
    }

    return true
  })
}

export function sortTasks(tasks = [], sortBy = 'dueDate_asc') {
  if (!Array.isArray(tasks)) return []

  const priorityWeights = {
    Urgent: 4,
    High: 3,
    Medium: 2,
    Low: 1,
  }

  return [...tasks].sort((a, b) => {
    switch (sortBy) {
      case 'dueDate_asc': {
        const da = parseLocalDate(a.dueDate) || new Date(9999, 11, 31)
        const db = parseLocalDate(b.dueDate) || new Date(9999, 11, 31)
        return da - db
      }
      case 'dueDate_desc': {
        const da = parseLocalDate(a.dueDate) || new Date(1970, 0, 1)
        const db = parseLocalDate(b.dueDate) || new Date(1970, 0, 1)
        return db - da
      }
      case 'priority_desc':
        return (priorityWeights[b.priority] || 0) - (priorityWeights[a.priority] || 0)
      case 'priority_asc':
        return (priorityWeights[a.priority] || 0) - (priorityWeights[b.priority] || 0)
      case 'title_asc':
        return (a.title || '').localeCompare(b.title || '')
      case 'title_desc':
        return (b.title || '').localeCompare(a.title || '')
      case 'createdAt_desc':
      default:
        return new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
    }
  })
}
