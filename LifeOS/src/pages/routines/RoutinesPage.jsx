import { useState, useEffect, useMemo, useCallback } from 'react'
import {
  Repeat,
  Plus,
  Search,
  Clock,
  CheckCircle2,
  Circle,
  Zap,
  Flame,
  Calendar,
  Layers,
  Sparkles,
  Filter,
} from 'lucide-react'
import Card from '../../components/ui/Card'
import Button from '../../components/ui/Button'
import EmptyState from '../../components/ui/EmptyState'
import { LoadingState } from '../../components/ui/LoadingState'
import RoutineCard from '../../modules/routines/components/RoutineCard'
import RoutineFormModal from '../../modules/routines/components/RoutineFormModal'
import { routineService } from '../../services/routineService'
import {
  filterRoutines,
  sortRoutines,
} from '../../modules/routines/routineUtils'
import {
  routinePeriodEnum,
  routineCategoryEnum,
  routineFrequencyEnum,
} from '../../modules/routines/routineSchema'
import { alertConfirm, alertSuccess, alertError } from '../../utils/alert'

export default function RoutinesPage() {
  const [routines, setRoutines] = useState([])
  const [loading, setLoading] = useState(true)

  // Filters State
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [periodFilter, setPeriodFilter] = useState('All')
  const [categoryFilter, setCategoryFilter] = useState('All')
  const [frequencyFilter, setFrequencyFilter] = useState('All')
  const [sortBy, setSortBy] = useState('time_asc')

  // Modal State
  const [isFormModalOpen, setIsFormModalOpen] = useState(false)
  const [editingRoutine, setEditingRoutine] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const loadRoutines = useCallback(async () => {
    try {
      setLoading(true)
      const data = await routineService.getRoutines()
      setRoutines(data)
    } catch (err) {
      alertError({ text: err.message })
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadRoutines()
    window.addEventListener('lifeos-routines-changed', loadRoutines)
    return () => window.removeEventListener('lifeos-routines-changed', loadRoutines)
  }, [loadRoutines])

  // Derive live statistics
  const stats = useMemo(() => routineService.calculateStats(routines), [routines])

  // Filter & Sort
  const processedRoutines = useMemo(() => {
    const filtered = filterRoutines(routines, {
      search,
      status: statusFilter,
      period: periodFilter,
      category: categoryFilter,
      frequency: frequencyFilter,
    })
    return sortRoutines(filtered, sortBy)
  }, [routines, search, statusFilter, periodFilter, categoryFilter, frequencyFilter, sortBy])

  // Current Date display
  const todayFormatted = useMemo(() => {
    return new Date().toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    })
  }, [])

  // Handlers
  const handleToggleComplete = async (id) => {
    try {
      const updated = await routineService.toggleCompleteRoutine(id)
      setRoutines((prev) => prev.map((r) => (r.id === id ? updated : r)))
      if (updated.status === 'Completed') {
        alertSuccess({
          title: 'Protocol Completed! ⚡',
          text: `"${updated.name}" marked as finished.`,
          timer: 1500,
        })
      } else {
        alertSuccess({
          title: 'Status Reset',
          text: `"${updated.name}" completion undone.`,
          timer: 1500,
        })
      }
    } catch (err) {
      alertError({ text: err.message })
    }
  }

  const handleAdvanceStep = async (id) => {
    try {
      const updated = await routineService.advanceRoutine(id)
      setRoutines((prev) => prev.map((r) => (r.id === id ? updated : r)))
      alertSuccess({
        title: `Routine Status: ${updated.status}`,
        text: `Completed ${updated.completedSteps}/${updated.totalSteps} steps.`,
        timer: 1500,
      })
    } catch (err) {
      alertError({ text: err.message })
    }
  }

  const handleResetProgress = async (id) => {
    try {
      const updated = await routineService.resetRoutineSteps(id)
      setRoutines((prev) => prev.map((r) => (r.id === id ? updated : r)))
      alertSuccess({ title: 'Protocol Reset', text: 'Step sequence reset to beginning.', timer: 1200 })
    } catch (err) {
      alertError({ text: err.message })
    }
  }

  const handleTogglePause = async (id) => {
    try {
      const updated = await routineService.togglePauseRoutine(id)
      setRoutines((prev) => prev.map((r) => (r.id === id ? updated : r)))
      alertSuccess({
        title: updated.status === 'Paused' ? 'Routine Paused' : 'Routine Resumed',
        timer: 1200,
      })
    } catch (err) {
      alertError({ text: err.message })
    }
  }

  const handleDuplicate = async (id) => {
    try {
      const duplicated = await routineService.duplicateRoutine(id)
      setRoutines((prev) => [duplicated, ...prev])
      alertSuccess({ title: 'Routine Cloned!', text: `Created ${duplicated.name}` })
    } catch (err) {
      alertError({ text: err.message })
    }
  }

  const handleDelete = async (id, name) => {
    const res = await alertConfirm({
      title: 'Delete Routine Protocol?',
      text: `Are you sure you want to permanently delete "${name}"?`,
      confirmText: 'Yes, delete',
      cancelText: 'Cancel',
      icon: 'warning',
    })

    if (res.isConfirmed) {
      try {
        await routineService.deleteRoutine(id)
        setRoutines((prev) => prev.filter((r) => r.id !== id))
        alertSuccess({ title: 'Deleted', text: 'Routine removed.' })
      } catch (err) {
        alertError({ text: err.message })
      }
    }
  }

  const handleOpenCreateModal = () => {
    setEditingRoutine(null)
    setIsFormModalOpen(true)
  }

  const handleOpenEditModal = (routine) => {
    setEditingRoutine(routine)
    setIsFormModalOpen(true)
  }

  const handleFormSubmit = async (formData) => {
    try {
      setIsSubmitting(true)
      if (editingRoutine) {
        const updated = await routineService.updateRoutine(editingRoutine.id, formData)
        setRoutines((prev) => prev.map((r) => (r.id === updated.id ? updated : r)))
        alertSuccess({ title: 'Routine Updated', text: `Saved changes to "${updated.name}"` })
      } else {
        const created = await routineService.createRoutine(formData)
        setRoutines((prev) => [created, ...prev])
        alertSuccess({ title: 'Routine Initialized!', text: `Created "${created.name}"` })
      }
      setIsFormModalOpen(false)
    } catch (err) {
      alertError({ text: err.message })
    } finally {
      setIsSubmitting(false)
    }
  }

  if (loading && routines.length === 0) {
    return (
      <LoadingState
        message="Loading Routine Protocols..."
        subtext="Synchronizing circadian sequences and telemetry"
      />
    )
  }

  return (
    <div className="space-y-6 max-w-full">
      {/* A. Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-stone-200/80 dark:border-forest-700/60">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-stone-500 dark:text-ivory-300/70 mb-1 font-mono uppercase tracking-wider">
            <Calendar className="w-3.5 h-3.5 text-sage-600 dark:text-sage-400" />
            <span>{todayFormatted}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-forest-900 dark:text-ivory-100 tracking-tight flex items-center gap-2.5">
            <Repeat className="w-7 h-7 text-sage-600 dark:text-sage-400" />
            <span>My Routines</span>
          </h1>
          <p className="text-xs sm:text-sm text-forest-700/70 dark:text-ivory-200/70 mt-1">
            Algorithmic morning primers, deep work focus matrix blocks, and restorative evening shutdown sequences.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="primary"
            icon={Plus}
            onClick={handleOpenCreateModal}
          >
            Add Routine
          </Button>
        </div>
      </div>

      {/* B. Overview Statistics (Real Values Only) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4">
        {/* Metric 1: Total Active Routines */}
        <Card className="p-4 flex items-center gap-3.5 bg-white dark:bg-[#1a2824] border-stone-200/80 dark:border-forest-700/60">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-sage-500/10 text-sage-600 dark:text-sage-300 border border-sage-500/20 shrink-0">
            <Repeat className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <span className="text-[11px] font-semibold text-stone-500 dark:text-ivory-300/70 uppercase tracking-wider block truncate">
              Active Routines
            </span>
            <span className="text-xl sm:text-2xl font-black font-mono text-forest-900 dark:text-ivory-100">
              {stats.active}
            </span>
          </div>
        </Card>

        {/* Metric 2: Completed Today */}
        <Card className="p-4 flex items-center gap-3.5 bg-white dark:bg-[#1a2824] border-stone-200/80 dark:border-forest-700/60">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-sage-500/15 text-sage-700 dark:text-sage-300 border border-sage-500/30 shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <span className="text-[11px] font-semibold text-stone-500 dark:text-ivory-300/70 uppercase tracking-wider block truncate">
              Completed Today
            </span>
            <span className="text-xl sm:text-2xl font-black font-mono text-sage-600 dark:text-sage-400">
              {stats.completedToday}
            </span>
          </div>
        </Card>

        {/* Metric 3: Pending Today */}
        <Card className="p-4 flex items-center gap-3.5 bg-white dark:bg-[#1a2824] border-stone-200/80 dark:border-forest-700/60">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-terracotta-500/10 text-terracotta-600 dark:text-terracotta-300 border border-terracotta-500/20 shrink-0">
            <Clock className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <span className="text-[11px] font-semibold text-stone-500 dark:text-ivory-300/70 uppercase tracking-wider block truncate">
              Pending Today
            </span>
            <span className="text-xl sm:text-2xl font-black font-mono text-terracotta-600 dark:text-terracotta-400">
              {stats.pendingToday}
            </span>
          </div>
        </Card>

        {/* Metric 4: Completion Rate */}
        <Card className="p-4 flex items-center gap-3.5 bg-white dark:bg-[#1a2824] border-stone-200/80 dark:border-forest-700/60">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-slate-blue-500/10 text-slate-blue-600 dark:text-slate-blue-300 border border-slate-blue-500/20 shrink-0">
            <Zap className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <span className="text-[11px] font-semibold text-stone-500 dark:text-ivory-300/70 uppercase tracking-wider block truncate">
              Completion Rate
            </span>
            <span className="text-xl sm:text-2xl font-black font-mono text-forest-900 dark:text-ivory-100">
              {stats.completionRate}%
            </span>
          </div>
        </Card>

        {/* Metric 5: Current Streak (Only displayed if accurately calculated > 0) */}
        {stats.maxStreak > 0 ? (
          <Card className="p-4 flex items-center gap-3.5 bg-white dark:bg-[#1a2824] border-stone-200/80 dark:border-forest-700/60 col-span-2 sm:col-span-1">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-terracotta-500/15 text-terracotta-700 dark:text-terracotta-300 border border-terracotta-500/30 shrink-0">
              <Flame className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <span className="text-[11px] font-semibold text-stone-500 dark:text-ivory-300/70 uppercase tracking-wider block truncate">
                Best Streak
              </span>
              <span className="text-xl sm:text-2xl font-black font-mono text-terracotta-600 dark:text-terracotta-400">
                {stats.maxStreak}d
              </span>
            </div>
          </Card>
        ) : (
          <Card className="p-4 flex items-center gap-3.5 bg-white dark:bg-[#1a2824] border-stone-200/80 dark:border-forest-700/60 col-span-2 sm:col-span-1">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-forest-500/10 text-forest-600 dark:text-ivory-300 border border-forest-500/20 shrink-0">
              <Layers className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <span className="text-[11px] font-semibold text-stone-500 dark:text-ivory-300/70 uppercase tracking-wider block truncate">
                Total Protocols
              </span>
              <span className="text-xl sm:text-2xl font-black font-mono text-forest-900 dark:text-ivory-100">
                {stats.total}
              </span>
            </div>
          </Card>
        )}
      </div>

      {/* C. Filter, Schedule Organization & Search Bar */}
      <Card className="p-4 bg-white dark:bg-[#1a2824] border-stone-200/80 dark:border-forest-700/60">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
          {/* Search Box */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search routines by protocol name, step, or category..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-xs rounded-xl bg-stone-50 dark:bg-forest-900/50 border border-stone-200 dark:border-forest-700/60 text-forest-900 dark:text-ivory-100 placeholder-stone-400 dark:placeholder-ivory-300/40 focus:outline-none focus:ring-2 focus:ring-sage-500/30"
            />
          </div>

          {/* Filters & Sorters */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Period Filter (Morning, Afternoon, Evening, etc.) */}
            <select
              value={periodFilter}
              onChange={(e) => setPeriodFilter(e.target.value)}
              className="px-3 py-2 text-xs rounded-xl bg-stone-50 dark:bg-forest-900/50 border border-stone-200 dark:border-forest-700/60 text-forest-800 dark:text-ivory-200 font-medium focus:outline-none focus:ring-1 focus:ring-sage-500"
              aria-label="Filter by Period"
            >
              <option value="All">All Periods</option>
              {routinePeriodEnum.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>

            {/* Frequency Filter (Daily, Weekdays, Weekends, Weekly, Custom) */}
            <select
              value={frequencyFilter}
              onChange={(e) => setFrequencyFilter(e.target.value)}
              className="px-3 py-2 text-xs rounded-xl bg-stone-50 dark:bg-forest-900/50 border border-stone-200 dark:border-forest-700/60 text-forest-800 dark:text-ivory-200 font-medium focus:outline-none focus:ring-1 focus:ring-sage-500"
              aria-label="Filter by Frequency"
            >
              <option value="All">All Schedules</option>
              {routineFrequencyEnum.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>

            {/* Status Filter */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 text-xs rounded-xl bg-stone-50 dark:bg-forest-900/50 border border-stone-200 dark:border-forest-700/60 text-forest-800 dark:text-ivory-200 font-medium focus:outline-none focus:ring-1 focus:ring-sage-500"
              aria-label="Filter by Status"
            >
              <option value="All">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Completed">Completed</option>
              <option value="In Progress">In Progress</option>
              <option value="Pending">Pending</option>
              <option value="Paused">Paused</option>
            </select>

            {/* Category Filter */}
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3 py-2 text-xs rounded-xl bg-stone-50 dark:bg-forest-900/50 border border-stone-200 dark:border-forest-700/60 text-forest-800 dark:text-ivory-200 font-medium focus:outline-none focus:ring-1 focus:ring-sage-500"
              aria-label="Filter by Category"
            >
              <option value="All">All Categories</option>
              {routineCategoryEnum.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            {/* Sort Selector */}
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="px-3 py-2 text-xs rounded-xl bg-stone-50 dark:bg-forest-900/50 border border-stone-200 dark:border-forest-700/60 text-forest-800 dark:text-ivory-200 font-medium focus:outline-none focus:ring-1 focus:ring-sage-500"
              aria-label="Sort Routines"
            >
              <option value="time_asc">Time (Earliest)</option>
              <option value="time_desc">Time (Latest)</option>
              <option value="name_asc">Name (A-Z)</option>
              <option value="duration_desc">Duration (Longest)</option>
              <option value="duration_asc">Duration (Shortest)</option>
              <option value="steps_desc">Step Count</option>
            </select>
          </div>
        </div>
      </Card>

      {/* D. Routine Cards Grid */}
      {processedRoutines.length === 0 ? (
        <Card className="p-12 text-center bg-white dark:bg-[#1a2824] border-stone-200/80 dark:border-forest-700/60">
          <EmptyState
            icon={Repeat}
            title={routines.length === 0 ? 'No routine protocols defined' : 'No matching routines found'}
            description={
              routines.length === 0
                ? 'Establish recurring morning, deep work, or evening sequences to automate your daily cognitive rhythm.'
                : 'Try adjusting your search query, period, schedule, or status filters.'
            }
            actionLabel={routines.length === 0 ? 'Add Routine' : 'Clear Filters'}
            onAction={
              routines.length === 0
                ? handleOpenCreateModal
                : () => {
                    setSearch('')
                    setStatusFilter('All')
                    setPeriodFilter('All')
                    setFrequencyFilter('All')
                    setCategoryFilter('All')
                  }
            }
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {processedRoutines.map((routine) => (
            <RoutineCard
              key={routine.id}
              routine={routine}
              onToggleComplete={handleToggleComplete}
              onAdvance={handleAdvanceStep}
              onReset={handleResetProgress}
              onTogglePause={handleTogglePause}
              onDuplicate={handleDuplicate}
              onDelete={handleDelete}
              onEdit={handleOpenEditModal}
            />
          ))}
        </div>
      )}

      {/* Routine Creation/Edit Modal */}
      <RoutineFormModal
        isOpen={isFormModalOpen}
        onClose={() => setIsFormModalOpen(false)}
        onSubmit={handleFormSubmit}
        initialData={editingRoutine}
        isSubmitting={isSubmitting}
      />
    </div>
  )
}
