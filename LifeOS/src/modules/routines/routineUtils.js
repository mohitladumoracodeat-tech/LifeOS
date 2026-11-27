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

export function getRoutineColorClasses(color = 'indigo') {
  switch (color) {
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

export function filterRoutines(routines = [], { search = '', status = 'All', period = 'All', category = 'All' } = {}) {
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
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}
