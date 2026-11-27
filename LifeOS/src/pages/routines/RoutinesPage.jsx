import { useState, useEffect, useMemo, useCallback } from 'react'
import {
  Repeat,
  Plus,
  Search,
  Clock,
  CheckCircle2,
  Zap,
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
    })
    return sortRoutines(filtered, sortBy)
  }, [routines, search, statusFilter, periodFilter, categoryFilter, sortBy])

  // Handlers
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
        message="Loading Circadian Protocols..."
        subtext="Synchronizing routine steps and execution vectors"
      />
    )
  }

  return (
    <div className="space-y-6 max-w-full">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200/60 dark:border-white/5">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-dark-text-primary tracking-tight flex items-center gap-2.5">
            <Repeat className="w-7 h-7 text-brand-500" />
            <span>Circadian Routines</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-dark-text-muted mt-1">
            Algorithmic morning primers, deep work focus blocks, and evening shutdown sequences.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="primary"
            icon={Plus}
            onClick={handleOpenCreateModal}
          >
            Create Routine
          </Button>
        </div>
      </div>

      {/* Metric Cards Banner */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <Card className="p-4 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-brand-500/10 text-brand-500 border border-brand-500/20 shrink-0">
            <Repeat className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block truncate">
              Total Protocols
            </span>
            <span className="text-xl sm:text-2xl font-bold font-mono text-slate-900 dark:text-dark-text-primary">
              {stats.total}
            </span>
          </div>
        </Card>

        <Card className="p-4 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block truncate">
              Completed Today
            </span>
            <span className="text-xl sm:text-2xl font-bold font-mono text-emerald-500">
              {stats.completed}
            </span>
          </div>
        </Card>

        <Card className="p-4 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-amber-500/10 text-amber-500 border border-amber-500/20 shrink-0">
            <Zap className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block truncate">
              In Progress
            </span>
            <span className="text-xl sm:text-2xl font-bold font-mono text-amber-500">
              {stats.inProgress}
            </span>
          </div>
        </Card>

        <Card className="p-4 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-violet-500/10 text-violet-500 border border-violet-500/20 shrink-0">
            <Clock className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block truncate">
              Completion Rate
            </span>
            <span className="text-xl sm:text-2xl font-bold font-mono text-brand-500">
              {stats.completionRate}%
            </span>
          </div>
        </Card>
      </div>

      {/* Filter & Search Bar */}
      <Card className="p-4">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          {/* Search Box */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search routines by protocol name, step, or category..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-xs rounded-xl bg-slate-50 dark:bg-dark-surface border border-slate-200/80 dark:border-dark-border text-slate-900 dark:text-dark-text-primary focus:outline-none focus:ring-2 focus:ring-brand-500/30"
            />
          </div>

          {/* Dropdown Filters */}
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={periodFilter}
              onChange={(e) => setPeriodFilter(e.target.value)}
              className="px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-dark-surface border border-slate-200/80 dark:border-dark-border text-slate-700 dark:text-dark-text-primary font-medium focus:outline-none"
            >
              <option value="All">All Periods</option>
              {routinePeriodEnum.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-dark-surface border border-slate-200/80 dark:border-dark-border text-slate-700 dark:text-dark-text-primary font-medium focus:outline-none"
            >
              <option value="All">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Completed">Completed</option>
              <option value="In Progress">In Progress</option>
              <option value="Pending">Pending</option>
              <option value="Paused">Paused</option>
            </select>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-dark-surface border border-slate-200/80 dark:border-dark-border text-slate-700 dark:text-dark-text-primary font-medium focus:outline-none"
            >
              <option value="All">All Categories</option>
              {routineCategoryEnum.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-dark-surface border border-slate-200/80 dark:border-dark-border text-slate-700 dark:text-dark-text-primary font-medium focus:outline-none"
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

      {/* Routines Grid */}
      {processedRoutines.length === 0 ? (
        <Card className="p-12 text-center">
          <EmptyState
            icon={Repeat}
            title={routines.length === 0 ? 'No routine protocols defined' : 'No matching routines'}
            description={
              routines.length === 0
                ? 'Establish recurring morning, deep work, or evening sequences to automate your daily cognitive rhythm.'
                : 'Try adjusting your search query, period, or status filters.'
            }
            actionLabel={routines.length === 0 ? 'Create Routine' : 'Clear Filters'}
            onAction={
              routines.length === 0
                ? handleOpenCreateModal
                : () => {
                    setSearch('')
                    setStatusFilter('All')
                    setPeriodFilter('All')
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

      {/* Form Modal */}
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
