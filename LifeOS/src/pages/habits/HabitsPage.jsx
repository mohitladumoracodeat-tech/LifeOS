import { useState, useEffect, useMemo, useCallback } from 'react'
import {
  Flame,
  Plus,
  Search,
  CheckCircle2,
  Sparkles,
  TrendingUp,
} from 'lucide-react'
import Card from '../../components/ui/Card'
import Button from '../../components/ui/Button'
import EmptyState from '../../components/ui/EmptyState'
import { LoadingState } from '../../components/ui/LoadingState'
import HabitCard from '../../modules/habits/components/HabitCard'
import HabitFormModal from '../../modules/habits/components/HabitFormModal'
import HabitLogModal from '../../modules/habits/components/HabitLogModal'
import { habitService } from '../../services/habitService'
import {
  filterHabits,
  sortHabits,
} from '../../modules/habits/habitUtils'
import {
  habitCategoryEnum,
  habitFrequencyEnum,
} from '../../modules/habits/habitSchema'
import { alertConfirm, alertSuccess, alertError } from '../../utils/alert'

export default function HabitsPage() {
  const [habits, setHabits] = useState([])
  const [loading, setLoading] = useState(true)

  // Filters State
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('All')
  const [frequencyFilter, setFrequencyFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')
  const [archivedFilter, setArchivedFilter] = useState('Active')
  const [sortBy, setSortBy] = useState('streak_desc')

  // Modals
  const [isFormModalOpen, setIsFormModalOpen] = useState(false)
  const [editingHabit, setEditingHabit] = useState(null)
  const [isLogModalOpen, setIsLogModalOpen] = useState(false)
  const [loggingHabit, setLoggingHabit] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const loadHabits = useCallback(async () => {
    try {
      setLoading(true)
      const data = await habitService.getHabits()
      setHabits(data)
    } catch (err) {
      alertError({ text: err.message })
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadHabits()
    window.addEventListener('lifeos-habits-changed', loadHabits)
    return () => window.removeEventListener('lifeos-habits-changed', loadHabits)
  }, [loadHabits])

  // Derive live statistics
  const stats = useMemo(() => habitService.calculateStats(habits), [habits])

  // Filter & Sort
  const processedHabits = useMemo(() => {
    const filtered = filterHabits(habits, {
      search,
      category: categoryFilter,
      frequency: frequencyFilter,
      status: statusFilter,
      archived: archivedFilter,
    })
    return sortHabits(filtered, sortBy)
  }, [habits, search, categoryFilter, frequencyFilter, statusFilter, archivedFilter, sortBy])

  // Handlers
  const handleToggleToday = async (id) => {
    try {
      const updated = await habitService.toggleHabitToday(id)
      setHabits((prev) => prev.map((h) => (h.id === id ? updated : h)))
      alertSuccess({
        title: updated.completedToday ? 'Habit Recorded! 🔥' : 'Habit Reset',
        timer: 1200,
      })
    } catch (err) {
      alertError({ text: err.message })
    }
  }

  const handleLogProgress = async (id, delta) => {
    try {
      const updated = await habitService.logHabitProgress(id, undefined, delta, false)
      setHabits((prev) => prev.map((h) => (h.id === id ? updated : h)))
    } catch (err) {
      alertError({ text: err.message })
    }
  }

  const handleTogglePause = async (id) => {
    try {
      const updated = await habitService.togglePauseHabit(id)
      setHabits((prev) => prev.map((h) => (h.id === id ? updated : h)))
      alertSuccess({
        title: updated.isPaused ? 'Habit Paused' : 'Habit Resumed',
        timer: 1200,
      })
    } catch (err) {
      alertError({ text: err.message })
    }
  }

  const handleToggleArchive = async (id) => {
    try {
      const updated = await habitService.toggleArchiveHabit(id)
      setHabits((prev) => prev.map((h) => (h.id === id ? updated : h)))
      alertSuccess({
        title: updated.isArchived ? 'Habit Archived' : 'Habit Restored',
        text: updated.isArchived
          ? 'Moved to archived patterns. Streaks and history preserved.'
          : 'Habit restored to your active matrix.',
        timer: 1500,
      })
    } catch (err) {
      alertError({ text: err.message })
    }
  }

  const handleDuplicate = async (id) => {
    try {
      const duplicated = await habitService.duplicateHabit(id)
      setHabits((prev) => [duplicated, ...prev])
      alertSuccess({ title: 'Habit Cloned!', text: `Created ${duplicated.name}` })
    } catch (err) {
      alertError({ text: err.message })
    }
  }

  const handleDelete = async (id, name) => {
    const res = await alertConfirm({
      title: 'Delete Habit Pattern?',
      text: `Are you sure you want to permanently delete "${name}"? Historical completions will be removed.`,
      confirmText: 'Yes, delete',
      cancelText: 'Cancel',
      icon: 'warning',
    })

    if (res.isConfirmed) {
      try {
        await habitService.deleteHabit(id)
        setHabits((prev) => prev.filter((h) => h.id !== id))
        alertSuccess({ title: 'Deleted', text: 'Habit removed.' })
      } catch (err) {
        alertError({ text: err.message })
      }
    }
  }

  const handleOpenCreateModal = () => {
    setEditingHabit(null)
    setIsFormModalOpen(true)
  }

  const handleOpenEditModal = (habit) => {
    setEditingHabit(habit)
    setIsFormModalOpen(true)
  }

  const handleOpenLogModal = (habit) => {
    setLoggingHabit(habit)
    setIsLogModalOpen(true)
  }

  const handleFormSubmit = async (formData) => {
    try {
      setIsSubmitting(true)
      if (editingHabit) {
        const updated = await habitService.updateHabit(editingHabit.id, formData)
        setHabits((prev) => prev.map((h) => (h.id === updated.id ? updated : h)))
        alertSuccess({ title: 'Habit Updated', text: `Saved changes to "${updated.name}"` })
      } else {
        const created = await habitService.createHabit(formData)
        setHabits((prev) => [created, ...prev])
        alertSuccess({ title: 'Habit Initialized! 🔥', text: `Created "${created.name}"` })
      }
      setIsFormModalOpen(false)
    } catch (err) {
      alertError({ text: err.message })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleLogModalSubmit = async (habitId, dateStr, value, isAbsolute, note) => {
    const updated = await habitService.logHabitProgress(habitId, dateStr, value, isAbsolute, note)
    setHabits((prev) => prev.map((h) => (h.id === habitId ? updated : h)))
    alertSuccess({ title: 'Progress Logged!', text: 'Historical telemetry updated.', timer: 1500 })
  }

  if (loading && habits.length === 0) {
    return (
      <LoadingState
        message="Loading Atomic Habits Matrix..."
        subtext="Calculating behavioral streaks and historical consistency"
      />
    )
  }

  return (
    <div className="space-y-6 max-w-full">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200/60 dark:border-white/5">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-dark-text-primary tracking-tight flex items-center gap-2.5">
            <Flame className="w-7 h-7 text-amber-500 fill-amber-500" />
            <span>Atomic Habits Matrix</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-dark-text-muted mt-1">
            Build compounding behavioral consistency with streaks, quantitative targets, and heatmaps.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="primary"
            icon={Plus}
            onClick={handleOpenCreateModal}
          >
            Create Habit
          </Button>
        </div>
      </div>

      {/* Metric Cards Banner */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <Card className="p-4 flex items-center gap-3.5 border-forest-500/10 dark:border-dark-border">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-terracotta-500/10 text-terracotta-600 dark:text-terracotta-400 border border-terracotta-500/20 shrink-0">
            <Flame className="w-5 h-5 fill-current" />
          </div>
          <div className="min-w-0">
            <span className="text-[11px] font-semibold text-forest-500/60 dark:text-dark-text-muted uppercase tracking-wider block truncate">
              Active Streak
            </span>
            <span className="text-xl sm:text-2xl font-bold font-mono text-terracotta-600 dark:text-terracotta-400">
              {stats.activeStreak}d
            </span>
          </div>
        </Card>

        <Card className="p-4 flex items-center gap-3.5 border-forest-500/10 dark:border-dark-border">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-sage-500/15 text-sage-600 dark:text-sage-400 border border-sage-500/20 shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <span className="text-[11px] font-semibold text-forest-500/60 dark:text-dark-text-muted uppercase tracking-wider block truncate">
              Completed Today
            </span>
            <span className="text-xl sm:text-2xl font-bold font-mono text-forest-500 dark:text-dark-text-primary">
              {stats.completedToday} / {stats.active}
            </span>
          </div>
        </Card>

        <Card className="p-4 flex items-center gap-3.5 border-forest-500/10 dark:border-dark-border">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-forest-500/10 text-forest-500 dark:text-forest-400 border border-forest-500/20 shrink-0">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <span className="text-[11px] font-semibold text-forest-500/60 dark:text-dark-text-muted uppercase tracking-wider block truncate">
              Daily Yield
            </span>
            <span className="text-xl sm:text-2xl font-bold font-mono text-forest-500 dark:text-dark-text-primary">
              {stats.completionRate}%
            </span>
          </div>
        </Card>

        <Card className="p-4 flex items-center gap-3.5 border-forest-500/10 dark:border-dark-border">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-slate-blue-500/15 text-slate-blue-600 dark:text-slate-blue-400 border border-slate-blue-500/20 shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <span className="text-[11px] font-semibold text-forest-500/60 dark:text-dark-text-muted uppercase tracking-wider block truncate">
              Longest Streak
            </span>
            <span className="text-xl sm:text-2xl font-bold font-mono text-slate-blue-600 dark:text-slate-blue-400">
              {stats.longestStreak}d
            </span>
          </div>
        </Card>
      </div>

      {/* Filter & Search Bar */}
      <Card className="p-4 border-forest-500/10 dark:border-dark-border">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          {/* Active / Archived Tabs + Search Box */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1">
            <div className="flex items-center p-1 rounded-xl bg-ivory-100/80 dark:bg-dark-surface border border-forest-500/10 dark:border-dark-border self-start">
              <button
                type="button"
                onClick={() => setArchivedFilter('Active')}
                className={`px-3 py-1 text-xs font-semibold rounded-lg transition ${
                  archivedFilter === 'Active'
                    ? 'bg-forest-500 text-white shadow-xs'
                    : 'text-forest-500/70 hover:text-forest-500 dark:text-dark-text-muted dark:hover:text-white'
                }`}
              >
                Active ({stats.active})
              </button>
              <button
                type="button"
                onClick={() => setArchivedFilter('Archived')}
                className={`px-3 py-1 text-xs font-semibold rounded-lg transition ${
                  archivedFilter === 'Archived'
                    ? 'bg-forest-500 text-white shadow-xs'
                    : 'text-forest-500/70 hover:text-forest-500 dark:text-dark-text-muted dark:hover:text-white'
                }`}
              >
                Archived ({stats.archived})
              </button>
              <button
                type="button"
                onClick={() => setArchivedFilter('All')}
                className={`px-3 py-1 text-xs font-semibold rounded-lg transition ${
                  archivedFilter === 'All'
                    ? 'bg-forest-500 text-white shadow-xs'
                    : 'text-forest-500/70 hover:text-forest-500 dark:text-dark-text-muted dark:hover:text-white'
                }`}
              >
                All ({stats.total})
              </button>
            </div>

            <div className="relative flex-1">
              <Search className="w-4 h-4 text-forest-500/40 dark:text-dark-text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search habits by name, category, or target..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2 text-xs rounded-xl bg-ivory-100/50 dark:bg-dark-surface border border-forest-500/10 dark:border-dark-border text-forest-500 dark:text-dark-text-primary focus:outline-none focus:ring-2 focus:ring-brand-500/30"
              />
            </div>
          </div>

          {/* Dropdown Filters */}
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3 py-2 text-xs rounded-xl bg-ivory-100/50 dark:bg-dark-surface border border-forest-500/10 dark:border-dark-border text-forest-500 dark:text-dark-text-primary font-medium focus:outline-none"
            >
              <option value="All">All Categories</option>
              {habitCategoryEnum.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              value={frequencyFilter}
              onChange={(e) => setFrequencyFilter(e.target.value)}
              className="px-3 py-2 text-xs rounded-xl bg-ivory-100/50 dark:bg-dark-surface border border-forest-500/10 dark:border-dark-border text-forest-500 dark:text-dark-text-primary font-medium focus:outline-none"
            >
              <option value="All">All Frequencies</option>
              {habitFrequencyEnum.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 text-xs rounded-xl bg-ivory-100/50 dark:bg-dark-surface border border-forest-500/10 dark:border-dark-border text-forest-500 dark:text-dark-text-primary font-medium focus:outline-none"
            >
              <option value="All">All States</option>
              <option value="Active">Active</option>
              <option value="Completed Today">Completed Today</option>
              <option value="Pending Today">Pending Today</option>
              <option value="Paused">Paused</option>
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="px-3 py-2 text-xs rounded-xl bg-ivory-100/50 dark:bg-dark-surface border border-forest-500/10 dark:border-dark-border text-forest-500 dark:text-dark-text-primary font-medium focus:outline-none"
            >
              <option value="streak_desc">Streak (Highest)</option>
              <option value="streak_asc">Streak (Lowest)</option>
              <option value="name_asc">Name (A-Z)</option>
              <option value="target_desc">Target (Highest)</option>
              <option value="completed_first">Completed First</option>
              <option value="pending_first">Pending First</option>
            </select>
          </div>
        </div>
      </Card>

      {/* Habits Grid */}
      {processedHabits.length === 0 ? (
        <Card className="p-12 text-center">
          <EmptyState
            icon={Flame}
            title={habits.length === 0 ? 'No atomic habits configured' : 'No matching habits found'}
            description={
              habits.length === 0
                ? 'Plant seeds for compound personal growth. Set up meditation, reading, hydration, or deep work habits.'
                : 'Try adjusting your search query, frequency, or category filters.'
            }
            actionLabel={habits.length === 0 ? 'Create Habit' : 'Clear Filters'}
            onAction={
              habits.length === 0
                ? handleOpenCreateModal
                : () => {
                    setSearch('')
                    setCategoryFilter('All')
                    setFrequencyFilter('All')
                    setStatusFilter('All')
                  }
            }
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {processedHabits.map((habit) => (
            <HabitCard
              key={habit.id}
              habit={habit}
              onToggleToday={handleToggleToday}
              onLogProgress={handleLogProgress}
              onTogglePause={handleTogglePause}
              onToggleArchive={handleToggleArchive}
              onDuplicate={handleDuplicate}
              onDelete={handleDelete}
              onEdit={handleOpenEditModal}
              onOpenLogModal={handleOpenLogModal}
            />
          ))}
        </div>
      )}

      {/* Form Modal */}
      <HabitFormModal
        isOpen={isFormModalOpen}
        onClose={() => setIsFormModalOpen(false)}
        onSubmit={handleFormSubmit}
        initialData={editingHabit}
        isSubmitting={isSubmitting}
      />

      {/* Log Modal */}
      <HabitLogModal
        isOpen={isLogModalOpen}
        onClose={() => setIsLogModalOpen(false)}
        habit={loggingHabit}
        onSubmit={handleLogModalSubmit}
      />
    </div>
  )
}
