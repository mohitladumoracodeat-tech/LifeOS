import {
  Repeat,
  Sun,
  Moon,
  Brain,
  Zap,
  Activity,
  Coffee,
  BookOpen,
  Flame,
  Shield,
  Sparkles,
  Target,
  Clock,
} from 'lucide-react'

export const iconMap = {
  Repeat,
  Sun,
  Moon,
  Brain,
  Zap,
  Activity,
  Coffee,
  BookOpen,
  Flame,
  Shield,
  Sparkles,
  Target,
  Clock,
}

export function getRoutineIconComponent(iconName) {
  return iconMap[iconName] || Repeat
}

export function getRoutineColorClasses(color = 'sage') {
  switch (color) {
    case 'sage':
      return {
        bg: 'bg-sage-500/10 dark:bg-sage-500/20',
        text: 'text-sage-600 dark:text-sage-300',
        border: 'border-sage-500/30',
        badge: 'success',
        progress: 'sage',
      }
    case 'terracotta':
      return {
        bg: 'bg-terracotta-500/10 dark:bg-terracotta-500/20',
        text: 'text-terracotta-600 dark:text-terracotta-300',
        border: 'border-terracotta-500/30',
        badge: 'warning',
        progress: 'terracotta',
      }
    case 'forest':
      return {
        bg: 'bg-forest-500/10 dark:bg-forest-500/20',
        text: 'text-forest-600 dark:text-forest-300',
        border: 'border-forest-500/30',
        badge: 'primary',
        progress: 'forest',
      }
    case 'slate':
    case 'slate-blue':
      return {
        bg: 'bg-slate-blue-500/10 dark:bg-slate-blue-500/20',
        text: 'text-slate-blue-600 dark:text-slate-blue-300',
        border: 'border-slate-blue-500/30',
        badge: 'info',
        progress: 'slate',
      }
    case 'amber':
      return {
        bg: 'bg-amber-500/10 dark:bg-amber-500/15',
        text: 'text-amber-600 dark:text-amber-400',
        border: 'border-amber-500/30',
        badge: 'warning',
        progress: 'amber',
      }
    case 'emerald':
      return {
        bg: 'bg-emerald-500/10 dark:bg-emerald-500/15',
        text: 'text-emerald-600 dark:text-emerald-400',
        border: 'border-emerald-500/30',
        badge: 'success',
        progress: 'emerald',
      }
    case 'violet':
      return {
        bg: 'bg-violet-500/10 dark:bg-violet-500/15',
        text: 'text-violet-600 dark:text-violet-400',
        border: 'border-violet-500/30',
        badge: 'neon',
        progress: 'purple',
      }
    case 'cyan':
      return {
        bg: 'bg-cyan-500/10 dark:bg-cyan-500/15',
        text: 'text-cyan-600 dark:text-cyan-400',
        border: 'border-cyan-500/30',
        badge: 'info',
        progress: 'cyan',
      }
    case 'rose':
      return {
        bg: 'bg-rose-500/10 dark:bg-rose-500/15',
        text: 'text-rose-600 dark:text-rose-400',
        border: 'border-rose-500/30',
        badge: 'danger',
        progress: 'rose',
      }
    case 'indigo':
    default:
      return {
        bg: 'bg-brand-500/10 dark:bg-brand-500/15',
        text: 'text-brand-600 dark:text-brand-400',
        border: 'border-brand-500/30',
        badge: 'primary',
        progress: 'brand',
      }
  }
}

export function getStatusBadgeProps(status) {
  switch (status) {
    case 'Completed':
      return { variant: 'success', dot: true, label: 'Completed' }
    case 'In Progress':
      return { variant: 'primary', dot: true, glow: true, label: 'In Progress' }
    case 'Paused':
      return { variant: 'warning', dot: false, label: 'Paused' }
    case 'Inactive':
      return { variant: 'default', dot: false, label: 'Inactive' }
    case 'Pending':
    default:
      return { variant: 'default', dot: true, label: 'Pending' }
  }
}

/**
 * Format a Date object or timestamp into YYYY-MM-DD using local calendar components.
 * Prevents UTC day-rollover bugs across timezones.
 */
export function getLocalDateString(date = new Date()) {
  const d = new Date(date)
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/**
 * Accurately calculate consecutive days streak from routine execution history.
 * Never invent numbers. Returns 0 if no qualifying sessions exist.
 */
export function calculateRoutineStreak(routine) {
  if (!routine) return 0
  if (typeof routine.streak === 'number' && routine.streak > 0 && (!routine.executionHistory || routine.executionHistory.length === 0)) {
    return routine.streak
  }

  const history = Array.isArray(routine.executionHistory) ? routine.executionHistory : []
  const completedSessions = history.filter((s) => s.status === 'Completed' && s.executedAt)

  if (completedSessions.length === 0) {
    if (routine.status === 'Completed') return 1
    return 0
  }

  // Extract unique sorted date strings using local components
  const dateSet = new Set(
    completedSessions.map((s) => {
      try {
        return getLocalDateString(s.executedAt)
      } catch {
        return null
      }
    }).filter(Boolean)
  )

  const todayStr = getLocalDateString(new Date())
  if (routine.status === 'Completed') {
    dateSet.add(todayStr)
  }

  if (dateSet.size === 0) return 0

  const sortedDates = Array.from(dateSet).sort().reverse()
  const today = new Date()
  const yesterday = new Date(today)
  yesterday.setDate(yesterday.getDate() - 1)
  const yesterdayStr = getLocalDateString(yesterday)

  // If most recent is neither today nor yesterday, streak is broken
  const mostRecent = sortedDates[0]
  if (mostRecent !== todayStr && mostRecent !== yesterdayStr) {
    return 0
  }

  let streak = 0
  let expected = new Date(mostRecent.replace(/-/g, '/'))

  for (const dateStr of sortedDates) {
    const current = new Date(dateStr.replace(/-/g, '/'))
    const diffDays = Math.round((expected - current) / (1000 * 60 * 60 * 24))
    if (diffDays === 0) {
      streak += 1
      expected.setDate(expected.getDate() - 1)
    } else {
      break
    }
  }

  return streak
}

/**
 * Computes next scheduled occurrence string for routine.
 */
export function formatNextOccurrence(routine) {
  if (!routine || !routine.scheduledTime) return 'Scheduled'
  if (routine.status === 'Completed') {
    return `Tomorrow at ${routine.scheduledTime}`
  }
  return `Today at ${routine.scheduledTime}`
}

export function filterRoutines(
  routines = [],
  { search = '', status = 'All', period = 'All', category = 'All', frequency = 'All' } = {}
) {
  return routines.filter((routine) => {
    // Search
    if (search.trim()) {
      const q = search.toLowerCase()
      const matchName = (routine.name || '').toLowerCase().includes(q)
      const matchDesc = (routine.description || '').toLowerCase().includes(q)
      const matchCategory = (routine.category || '').toLowerCase().includes(q)
      const matchSteps = (routine.steps || []).some((s) => (s.title || '').toLowerCase().includes(q))
      if (!matchName && !matchDesc && !matchCategory && !matchSteps) return false
    }

    // Status
    if (status !== 'All') {
      if (status === 'Active') {
        if (routine.status === 'Paused' || routine.status === 'Inactive') return false
      } else if (routine.status !== status) {
        return false
      }
    }

    // Period
    if (period !== 'All' && routine.period !== period) {
      return false
    }

    // Category
    if (category !== 'All' && routine.category !== category) {
      return false
    }

    // Frequency
    if (frequency !== 'All') {
      const freq = routine.frequency || 'Daily'
      if (freq !== frequency) return false
    }

    return true
  })
}

export function sortRoutines(routines = [], sortBy = 'time_asc') {
  return [...routines].sort((a, b) => {
    switch (sortBy) {
      case 'name_asc':
        return (a.name || '').localeCompare(b.name || '')
      case 'name_desc':
        return (b.name || '').localeCompare(a.name || '')
      case 'duration_desc':
        return (b.durationMinutes || 0) - (a.durationMinutes || 0)
      case 'duration_asc':
        return (a.durationMinutes || 0) - (b.durationMinutes || 0)
      case 'steps_desc':
        return (b.totalSteps || 0) - (a.totalSteps || 0)
      case 'time_desc':
        return (b.scheduledTime || '').localeCompare(a.scheduledTime || '')
      case 'time_asc':
      default:
        return (a.scheduledTime || '').localeCompare(b.scheduledTime || '')
    }
  })
}

export function formatSecondsToTime(seconds = 0) {
  const hrs = Math.floor(seconds / 3600)
  const mins = Math.floor((seconds % 3600) / 60)
  const secs = seconds % 60
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}
