import {
  Flame,
  Droplets,
  Sparkles,
  Brain,
  Activity,
  Moon,
  BookOpen,
  Zap,
  Heart,
  Coffee,
  Sun,
  Target,
  CheckCircle2,
} from 'lucide-react'
import { getLocalDateString } from '../../services/habitService'

export const habitIconMap = {
  Flame,
  Droplets,
  Sparkles,
  Brain,
  Activity,
  Moon,
  BookOpen,
  Zap,
  Heart,
  Coffee,
  Sun,
  Target,
  CheckCircle2,
}

export function getHabitIconComponent(iconName) {
  // If it's an emoji string (e.g. 💧, 🧘, ⚡), return null so the component renders the emoji directly
  if (iconName && !habitIconMap[iconName] && iconName.length <= 4) {
    return null
  }
  return habitIconMap[iconName] || Flame
}

export function getHabitColorClasses(color = 'terracotta') {
  switch (color) {
    case 'terracotta':
      return {
        bg: 'bg-terracotta-500/10 dark:bg-terracotta-500/20',
        text: 'text-terracotta-600 dark:text-terracotta-400',
        border: 'border-terracotta-500/30',
        badge: 'terracotta',
        progress: 'terracotta',
        glow: 'shadow-terracotta-500/20',
      }
    case 'forest':
      return {
        bg: 'bg-forest-500/10 dark:bg-forest-500/20',
        text: 'text-forest-600 dark:text-forest-300',
        border: 'border-forest-500/30',
        badge: 'forest',
        progress: 'forest',
        glow: 'shadow-forest-500/20',
      }
    case 'sage':
      return {
        bg: 'bg-sage-500/10 dark:bg-sage-500/20',
        text: 'text-sage-600 dark:text-sage-300',
        border: 'border-sage-500/30',
        badge: 'sage',
        progress: 'sage',
        glow: 'shadow-sage-500/20',
      }
    case 'slate':
    case 'slate-blue':
      return {
        bg: 'bg-slate-blue-500/10 dark:bg-slate-blue-500/20',
        text: 'text-slate-blue-600 dark:text-slate-blue-300',
        border: 'border-slate-blue-500/30',
        badge: 'slate',
        progress: 'slate',
        glow: 'shadow-slate-blue-500/20',
      }
    case 'cyan':
      return {
        bg: 'bg-cyan-500/10 dark:bg-cyan-500/20',
        text: 'text-cyan-600 dark:text-cyan-400',
        border: 'border-cyan-500/30',
        badge: 'info',
        progress: 'cyan',
        glow: 'shadow-cyan-500/20',
      }
    case 'emerald':
      return {
        bg: 'bg-emerald-500/10 dark:bg-emerald-500/20',
        text: 'text-emerald-600 dark:text-emerald-400',
        border: 'border-emerald-500/30',
        badge: 'success',
        progress: 'emerald',
        glow: 'shadow-emerald-500/20',
      }
    case 'violet':
      return {
        bg: 'bg-violet-500/10 dark:bg-violet-500/20',
        text: 'text-violet-600 dark:text-violet-400',
        border: 'border-violet-500/30',
        badge: 'neon',
        progress: 'purple',
        glow: 'shadow-purple-500/20',
      }
    case 'indigo':
      return {
        bg: 'bg-slate-blue-500/10 dark:bg-slate-blue-500/20',
        text: 'text-slate-blue-600 dark:text-slate-blue-300',
        border: 'border-slate-blue-500/30',
        badge: 'primary',
        progress: 'brand',
        glow: 'shadow-slate-blue-500/20',
      }
    case 'rose':
      return {
        bg: 'bg-terracotta-500/10 dark:bg-terracotta-500/20',
        text: 'text-terracotta-600 dark:text-terracotta-400',
        border: 'border-terracotta-500/30',
        badge: 'danger',
        progress: 'rose',
        glow: 'shadow-terracotta-500/20',
      }
    case 'amber':
    default:
      return {
        bg: 'bg-amber-500/10 dark:bg-amber-500/20',
        text: 'text-amber-600 dark:text-amber-400',
        border: 'border-amber-500/30',
        badge: 'warning',
        progress: 'amber',
        glow: 'shadow-amber-500/20',
      }
  }
}

export function filterHabits(
  habits = [],
  { search = '', category = 'All', frequency = 'All', status = 'All', archived = 'Active' } = {}
) {
  return habits.filter((habit) => {
    // Archived filter
    if (archived === 'Active' && habit.isArchived) return false
    if (archived === 'Archived' && !habit.isArchived) return false

    // Search
    if (search.trim()) {
      const q = search.toLowerCase()
      const matchName = (habit.name || habit.title || '').toLowerCase().includes(q)
      const matchDesc = (habit.description || '').toLowerCase().includes(q)
      const matchCategory = (habit.category || '').toLowerCase().includes(q)
      const matchTarget = (habit.target || '').toLowerCase().includes(q)
      if (!matchName && !matchDesc && !matchCategory && !matchTarget) return false
    }

    // Category
    if (category !== 'All' && habit.category !== category) {
      return false
    }

    // Frequency
    if (frequency !== 'All' && habit.frequency !== frequency) {
      return false
    }

    // Status
    if (status !== 'All') {
      if (status === 'Completed Today') {
        if (!habit.completedToday) return false
      } else if (status === 'Pending Today') {
        if (habit.completedToday || habit.isPaused) return false
      } else if (status === 'Active') {
        if (habit.isPaused) return false
      } else if (status === 'Paused') {
        if (!habit.isPaused) return false
      }
    }

    return true
  })
}

export function sortHabits(habits = [], sortBy = 'streak_desc') {
  return [...habits].sort((a, b) => {
    switch (sortBy) {
      case 'streak_asc':
        return (a.streak || 0) - (b.streak || 0)
      case 'streak_desc':
        return (b.streak || 0) - (a.streak || 0)
      case 'name_asc':
        return (a.name || '').localeCompare(b.name || '')
      case 'name_desc':
        return (b.name || '').localeCompare(a.name || '')
      case 'target_desc':
        return (b.targetValue || 1) - (a.targetValue || 1)
      case 'completed_first':
        return (b.completedToday ? 1 : 0) - (a.completedToday ? 1 : 0)
      case 'pending_first':
        return (a.completedToday ? 1 : 0) - (b.completedToday ? 1 : 0)
      default:
        return (b.streak || 0) - (a.streak || 0)
    }
  })
}

/**
 * Calculates 7-day completion rate array for a habit.
 */
export function getPast7DaysCompletion(habit) {
  const days = []
  const today = new Date()
  const history = habit.history || {}

  for (let i = 6; i >= 0; i--) {
    const d = new Date(today)
    d.setDate(today.getDate() - i)
    const key = getLocalDateString(d)
    const entry = history[key]
    const completed = Boolean(entry && entry.completed)
    const dayName = d.toLocaleDateString('en-US', { weekday: 'narrow' })
    days.push({
      dateStr: key,
      dayName,
      completed,
      isToday: i === 0,
    })
  }
  return days
}
