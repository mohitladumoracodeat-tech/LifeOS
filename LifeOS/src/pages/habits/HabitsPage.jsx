import { useState, useEffect, useMemo, useCallback } from 'react'
import {
  Flame,
  Plus,
  Search,
  CheckCircle2,
  TrendingUp,
  Repeat,
  BarChart3,
  Target,
  Bell,
  LayoutGrid,
  Link2,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import Card from '../../components/ui/Card'
import Button from '../../components/ui/Button'
import Badge from '../../components/ui/Badge'
import ProgressBar from '../../components/ui/ProgressBar'
import EmptyState from '../../components/ui/EmptyState'
import { LoadingState } from '../../components/ui/LoadingState'
import HabitCard from '../../modules/habits/components/HabitCard'
import HabitFormModal from '../../modules/habits/components/HabitFormModal'
import HabitLogModal from '../../modules/habits/components/HabitLogModal'
import RoutineCard from '../../modules/routines/components/RoutineCard'
import RoutineFormModal from '../../modules/routines/components/RoutineFormModal'
import { habitService } from '../../services/habitService'
import { routineService } from '../../services/routineService'
import { goalService } from '../../services/goalService'
import { filterHabits, sortHabits } from '../../modules/habits/habitUtils'
import { habitCategoryEnum, habitFrequencyEnum } from '../../modules/habits/habitSchema'
import { alertConfirm, alertSuccess, alertError } from '../../utils/alert'

const TABS = [
  { id: 'overview', label: 'Overview', icon: LayoutGrid },
  { id: 'habits', label: 'My Habits', icon: Flame },
  { id: 'routines', label: 'My Routines', icon: Repeat },
  { id: 'progress', label: 'Progress', icon: Target },
  { id: 'statistics', label: 'Statistics', icon: BarChart3 },
]

export default function HabitsPage() {
  const [activeTab, setActiveTab] = useState('overview')
  const [habits, setHabits] = useState([])
  const [routines, setRoutines] = useState([])
  const [goals, setGoals] = useState([])
  const [loading, setLoading] = useState(true)

  // Filters State
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('All')
  const [frequencyFilter, setFrequencyFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')
  const [archivedFilter, setArchivedFilter] = useState('Active')
  const [sortBy, setSortBy] = useState('streak_desc')

  // Habit Modals
  const [isFormModalOpen, setIsFormModalOpen] = useState(false)
  const [editingHabit, setEditingHabit] = useState(null)
  const [isLogModalOpen, setIsLogModalOpen] = useState(false)
  const [loggingHabit, setLoggingHabit] = useState(null)

  // Routine Modals
  const [isRoutineModalOpen, setIsRoutineModalOpen] = useState(false)
  const [editingRoutine, setEditingRoutine] = useState(null)

  const [isSubmitting, setIsSubmitting] = useState(false)

  const loadAll = useCallback(async () => {
    try {
      setLoading(true)
      const [hData, rData, gData] = await Promise.all([
        habitService.getHabits(),
        routineService.getRoutines(),
        goalService.getGoals(),
      ])
      setHabits(Array.isArray(hData) ? hData : [])
      setRoutines(Array.isArray(rData) ? rData : [])
      setGoals(Array.isArray(gData) ? gData : [])
    } catch (err) {
      alertError({ text: err.message })
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadAll()
    window.addEventListener('lifeos-habits-changed', loadAll)
    window.addEventListener('lifeos-routines-changed', loadAll)
    window.addEventListener('lifeos-goals-changed', loadAll)
    return () => {
      window.removeEventListener('lifeos-habits-changed', loadAll)
      window.removeEventListener('lifeos-routines-changed', loadAll)
      window.removeEventListener('lifeos-goals-changed', loadAll)
    }
  }, [loadAll])

  // Derived stats
  const habitStats = useMemo(() => habitService.calculateStats(habits), [habits])
  const routineStats = useMemo(() => routineService.calculateStats(routines), [routines])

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

  const activeRoutines = useMemo(
    () => routines.filter((r) => !r.isArchived),
    [routines]
  )

  // Habit Handlers
  const handleToggleToday = async (id) => {
    try {
      const updated = await habitService.toggleHabitToday(id)
      setHabits((prev) => prev.map((h) => (h.id === id ? updated : h)))
      alertSuccess({
        title: updated.completedToday ? 'Habit Recorded!' : 'Habit Reset',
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

  const handleSaveHabit = async (data) => {
    setIsSubmitting(true)
    try {
      if (editingHabit) {
        const updated = await habitService.updateHabit(editingHabit.id, data)
        setHabits((prev) => prev.map((h) => (h.id === editingHabit.id ? updated : h)))
        alertSuccess({ title: 'Habit Updated', timer: 1400 })
      } else {
        const created = await habitService.createHabit(data)
        setHabits((prev) => [created, ...prev])
        alertSuccess({ title: 'Habit Created', timer: 1500 })
      }
      setIsFormModalOpen(false)
      setEditingHabit(null)
    } catch (err) {
      alertError({ text: err.message })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDeleteHabit = async (id) => {
    const res = await alertConfirm({
      title: 'Delete Habit?',
      text: 'This will permanently remove the habit and its streak history.',
      confirmText: 'Delete',
    })
    if (res.isConfirmed) {
      try {
        await habitService.deleteHabit(id)
        setHabits((prev) => prev.filter((h) => h.id !== id))
        alertSuccess({ title: 'Habit Deleted', timer: 1400 })
      } catch (err) {
        alertError({ text: err.message })
      }
    }
  }

  const handleArchiveHabit = async (habit) => {
    const nextArchived = !habit.isArchived
    const res = await alertConfirm({
      title: nextArchived ? 'Archive Habit?' : 'Restore Habit?',
      text: nextArchived
        ? 'Archived habits are hidden from active tracking while preserving completion history.'
        : 'Restoring will move this habit back to Active.',
      confirmText: nextArchived ? 'Archive' : 'Restore',
    })
    if (res.isConfirmed) {
      try {
        const updated = await habitService.updateHabit(habit.id, { isArchived: nextArchived })
        setHabits((prev) => prev.map((h) => (h.id === habit.id ? updated : h)))
        alertSuccess({ title: nextArchived ? 'Habit Archived' : 'Habit Restored', timer: 1400 })
      } catch (err) {
        alertError({ text: err.message })
      }
    }
  }

  // Routine Handlers
  const handleSaveRoutine = async (data) => {
    setIsSubmitting(true)
    try {
      if (editingRoutine) {
        const updated = await routineService.updateRoutine(editingRoutine.id, data)
        setRoutines((prev) => prev.map((r) => (r.id === editingRoutine.id ? updated : r)))
        alertSuccess({ title: 'Routine Updated', timer: 1400 })
      } else {
        const created = await routineService.createRoutine(data)
        setRoutines((prev) => [created, ...prev])
        alertSuccess({ title: 'Routine Created', timer: 1500 })
      }
      setIsRoutineModalOpen(false)
      setEditingRoutine(null)
    } catch (err) {
      alertError({ text: err.message })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDeleteRoutine = async (id) => {
    const res = await alertConfirm({
      title: 'Delete Routine?',
      text: 'This will permanently delete this routine and its steps.',
      confirmText: 'Delete',
    })
    if (res.isConfirmed) {
      try {
        await routineService.deleteRoutine(id)
        setRoutines((prev) => prev.filter((r) => r.id !== id))
        alertSuccess({ title: 'Routine Deleted', timer: 1400 })
      } catch (err) {
        alertError({ text: err.message })
      }
    }
  }

  // Link Goal to Habit
  const handleLinkGoalToHabit = async (habitId, goalId) => {
    try {
      const goal = goals.find((g) => g.id === goalId)
      const updated = await habitService.updateHabit(habitId, {
        linkedGoalId: goalId || null,
        linkedGoalTitle: goal ? goal.title : null,
      })
      setHabits((prev) => prev.map((h) => (h.id === habitId ? updated : h)))
      alertSuccess({
        title: goal ? 'Goal Connected' : 'Goal Unlinked',
        text: goal ? `Linked to "${goal.title}"` : 'Goal connection removed.',
        timer: 1400,
      })
    } catch (err) {
      alertError({ text: err.message })
    }
  }

  // Category breakdown for Statistics tab
  const categoryBreakdown = useMemo(() => {
    const map = {}
    habits.filter((h) => !h.isArchived).forEach((h) => {
      const cat = h.category || 'Other'
      if (!map[cat]) map[cat] = { count: 0, completedToday: 0 }
      map[cat].count += 1
      if (h.completedToday) map[cat].completedToday += 1
    })
    return Object.entries(map)
  }, [habits])

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/60 pb-5">
        <div>
          <div className="flex items-center gap-2 text-primary font-mono text-xs uppercase tracking-wider mb-1">
            <Flame className="w-4 h-4" />
            <span>Habits &amp; Routines</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
            Habits &amp; Routines
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            Build daily consistency, execute structured routines, and connect progress to your goals.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <Button
            variant="secondary"
            size="sm"
            icon={Repeat}
            onClick={() => {
              setEditingRoutine(null)
              setIsRoutineModalOpen(true)
            }}
          >
            New Routine
          </Button>
          <Button
            variant="primary"
            size="sm"
            icon={Plus}
            onClick={() => {
              setEditingHabit(null)
              setIsFormModalOpen(true)
            }}
          >
            New Habit
          </Button>
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {TABS.map((tab) => {
          const Icon = tab.icon
          const isActive = activeTab === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                isActive
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'bg-card border border-border text-muted-foreground hover:text-foreground hover:bg-muted'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{tab.label}</span>
            </button>
          )
        })}
      </div>

      {loading ? (
        <LoadingState message="Loading Habits & Routines..." />
      ) : (
        <>
          {/* TAB 1: OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                <Card className="p-4">
                  <div className="text-xs text-muted-foreground">Active Habits</div>
                  <div className="text-2xl font-extrabold font-mono text-foreground mt-1">
                    {habitStats.total}
                  </div>
                  <div className="text-[11px] font-mono text-primary mt-1">
                    {habitStats.completedToday} completed today
                  </div>
                </Card>
                <Card className="p-4">
                  <div className="text-xs text-muted-foreground">Habit Completion</div>
                  <div className="text-2xl font-extrabold font-mono text-primary mt-1">
                    {habitStats.completionRate}%
                  </div>
                  <ProgressBar value={habitStats.completionRate} size="xs" className="mt-2" />
                </Card>
                <Card className="p-4">
                  <div className="text-xs text-muted-foreground">Active Routines</div>
                  <div className="text-2xl font-extrabold font-mono text-foreground mt-1">
                    {activeRoutines.length}
                  </div>
                  <div className="text-[11px] font-mono text-accent mt-1">
                    {routineStats.completedToday || 0} completed today
                  </div>
                </Card>
                <Card className="p-4">
                  <div className="text-xs text-muted-foreground">Longest Streak</div>
                  <div className="text-2xl font-extrabold font-mono text-accent mt-1">
                    {habitStats.longestStreak} days
                  </div>
                  <div className="text-[11px] font-mono text-muted-foreground mt-1">
                    Best consistency run
                  </div>
                </Card>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card
                  title="Today's Habits"
                  subtitle="Quick check-off"
                  icon={Flame}
                  action={
                    <button
                      type="button"
                      onClick={() => setActiveTab('habits')}
                      className="text-xs font-semibold text-primary hover:underline"
                    >
                      Manage All
                    </button>
                  }
                >
                  {habits.filter((h) => !h.isArchived).length === 0 ? (
                    <EmptyState
                      icon={Flame}
                      title="No habits yet"
                      description="Create your first habit to start building streaks."
                      actionLabel="New Habit"
                      onAction={() => setIsFormModalOpen(true)}
                    />
                  ) : (
                    <div className="space-y-2">
                      {habits
                        .filter((h) => !h.isArchived)
                        .slice(0, 5)
                        .map((h) => (
                          <div
                            key={h.id}
                            className="p-3 rounded-xl border border-border bg-muted/40 flex items-center justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-foreground truncate">
                                {h.name || h.title}
                              </p>
                              <div className="flex items-center gap-2 text-[11px] font-mono text-muted-foreground mt-0.5">
                                <span>{h.category || 'Health'}</span>
                                <span>•</span>
                                <span className="text-accent">{h.streak || 0}d streak</span>
                                {h.reminderTime && (
                                  <>
                                    <span>•</span>
                                    <span className="inline-flex items-center gap-1">
                                      <Bell className="w-3 h-3" /> {h.reminderTime}
                                    </span>
                                  </>
                                )}
                              </div>
                            </div>
                            <Button
                              variant={h.completedToday ? 'primary' : 'outline'}
                              size="xs"
                              icon={CheckCircle2}
                              onClick={() => handleToggleToday(h.id)}
                            >
                              {h.completedToday ? 'Done' : 'Check'}
                            </Button>
                          </div>
                        ))}
                    </div>
                  )}
                </Card>

                <Card
                  title="Today's Routines"
                  subtitle="Structured step sequences"
                  icon={Repeat}
                  action={
                    <button
                      type="button"
                      onClick={() => setActiveTab('routines')}
                      className="text-xs font-semibold text-primary hover:underline"
                    >
                      Manage All
                    </button>
                  }
                >
                  {activeRoutines.length === 0 ? (
                    <EmptyState
                      icon={Repeat}
                      title="No routines yet"
                      description="Create a morning, deep work, or evening routine."
                      actionLabel="New Routine"
                      onAction={() => setIsRoutineModalOpen(true)}
                    />
                  ) : (
                    <div className="space-y-2.5">
                      {activeRoutines.slice(0, 4).map((r) => {
                        const steps = Array.isArray(r.steps) ? r.steps : []
                        const done = steps.filter((s) => s.completed).length
                        const pct = steps.length > 0 ? Math.round((done / steps.length) * 100) : 0
                        return (
                          <Link
                            key={r.id}
                            to={`/routines/${r.id}`}
                            className="block p-3 rounded-xl border border-border bg-muted/40 hover:border-primary/40 transition-all"
                          >
                            <div className="flex items-center justify-between text-xs mb-1.5">
                              <span className="font-semibold text-foreground truncate">
                                {r.name || r.title}
                              </span>
                              <span className="font-mono text-muted-foreground">
                                {done}/{steps.length} steps ({pct}%)
                              </span>
                            </div>
                            <ProgressBar value={pct} size="xs" />
                          </Link>
                        )
                      })}
                    </div>
                  )}
                </Card>
              </div>
            </div>
          )}

          {/* TAB 2: MY HABITS */}
          {activeTab === 'habits' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search habits..."
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-border bg-card text-sm text-foreground outline-none focus:border-primary"
                  />
                </div>
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-border bg-card text-xs text-foreground"
                >
                  <option value="All">All Categories</option>
                  {habitCategoryEnum.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                <select
                  value={frequencyFilter}
                  onChange={(e) => setFrequencyFilter(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-border bg-card text-xs text-foreground"
                >
                  <option value="All">All Frequencies</option>
                  {habitFrequencyEnum.map((f) => (
                    <option key={f} value={f}>{f}</option>
                  ))}
                </select>
                <select
                  value={archivedFilter}
                  onChange={(e) => setArchivedFilter(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-border bg-card text-xs text-foreground"
                >
                  <option value="Active">Active</option>
                  <option value="Archived">Archived</option>
                  <option value="All">All</option>
                </select>
              </div>

              {processedHabits.length === 0 ? (
                <EmptyState
                  icon={Flame}
                  title="No matching habits"
                  description="Try adjusting your filters or create a new habit."
                  actionLabel="New Habit"
                  onAction={() => setIsFormModalOpen(true)}
                />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {processedHabits.map((habit) => (
                    <HabitCard
                      key={habit.id}
                      habit={habit}
                      onToggleToday={handleToggleToday}
                      onLogProgress={handleLogProgress}
                      onEdit={(h) => {
                        setEditingHabit(h)
                        setIsFormModalOpen(true)
                      }}
                      onDelete={handleDeleteHabit}
                      onArchive={handleArchiveHabit}
                      onOpenLog={(h) => {
                        setLoggingHabit(h)
                        setIsLogModalOpen(true)
                      }}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: MY ROUTINES */}
          {activeTab === 'routines' && (
            <div className="space-y-4">
              {activeRoutines.length === 0 ? (
                <EmptyState
                  icon={Repeat}
                  title="No routines found"
                  description="Create your first routine with custom ordered steps."
                  actionLabel="New Routine"
                  onAction={() => {
                    setEditingRoutine(null)
                    setIsRoutineModalOpen(true)
                  }}
                />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {activeRoutines.map((routine) => (
                    <RoutineCard
                      key={routine.id}
                      routine={routine}
                      onEdit={(r) => {
                        setEditingRoutine(r)
                        setIsRoutineModalOpen(true)
                      }}
                      onDelete={handleDeleteRoutine}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: PROGRESS & GOAL INTEGRATION */}
          {activeTab === 'progress' && (
            <div className="space-y-6">
              <Card
                title="Goal & Habit Integration"
                subtitle="Connect your habits to active LifeOS goals for automatic progress alignment"
                icon={Link2}
              >
                {habits.filter((h) => !h.isArchived).length === 0 ? (
                  <EmptyState
                    icon={Target}
                    title="No habits to link"
                    description="Create a habit first to connect it with your goals."
                  />
                ) : (
                  <div className="space-y-3">
                    {habits
                      .filter((h) => !h.isArchived)
                      .map((h) => (
                        <div
                          key={h.id}
                          className="p-3.5 rounded-xl border border-border bg-muted/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-semibold text-foreground truncate">
                                {h.name || h.title}
                              </span>
                              <Badge variant="primary" size="sm">
                                {h.frequency || 'Daily'}
                              </Badge>
                            </div>
                            <p className="text-xs text-muted-foreground font-mono mt-0.5">
                              Streak: {h.streak || 0}d • Target: {h.targetValue || 1} {h.unit || 'times'}
                            </p>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <select
                              value={h.linkedGoalId || ''}
                              onChange={(e) => handleLinkGoalToHabit(h.id, e.target.value)}
                              className="px-3 py-1.5 rounded-xl border border-border bg-card text-xs text-foreground max-w-[220px]"
                              aria-label={`Link goal to ${h.name || h.title}`}
                            >
                              <option value="">No Linked Goal</option>
                              {goals.map((g) => (
                                <option key={g.id} value={g.id}>
                                  {g.title}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      ))}
                  </div>
                )}
              </Card>
            </div>
          )}

          {/* TAB 5: STATISTICS */}
          {activeTab === 'statistics' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card title="Category Breakdown" subtitle="Active habits by category" icon={BarChart3}>
                {categoryBreakdown.length === 0 ? (
                  <EmptyState icon={BarChart3} title="No statistics yet" description="Add habits to see category stats." />
                ) : (
                  <div className="space-y-3">
                    {categoryBreakdown.map(([cat, info]) => {
                      const pct = info.count > 0 ? Math.round((info.completedToday / info.count) * 100) : 0
                      return (
                        <div key={cat} className="space-y-1">
                          <div className="flex justify-between text-xs">
                            <span className="font-semibold text-foreground">{cat}</span>
                            <span className="font-mono text-muted-foreground">
                              {info.completedToday}/{info.count} today ({pct}%)
                            </span>
                          </div>
                          <ProgressBar value={pct} size="xs" />
                        </div>
                      )
                    })}
                  </div>
                )}
              </Card>

              <Card title="Top Habit Streaks" subtitle="Current active streaks" icon={TrendingUp}>
                {habits.filter((h) => !h.isArchived).length === 0 ? (
                  <EmptyState icon={TrendingUp} title="No streaks yet" description="Complete habits daily to build streaks." />
                ) : (
                  <div className="space-y-2.5">
                    {[...habits]
                      .filter((h) => !h.isArchived)
                      .sort((a, b) => (b.streak || 0) - (a.streak || 0))
                      .slice(0, 6)
                      .map((h) => (
                        <div
                          key={h.id}
                          className="p-3 rounded-xl border border-border bg-muted/40 flex items-center justify-between text-xs"
                        >
                          <span className="font-semibold text-foreground truncate">{h.name || h.title}</span>
                          <Badge variant="terracotta" size="sm">
                            {h.streak || 0} days
                          </Badge>
                        </div>
                      ))}
                  </div>
                )}
              </Card>
            </div>
          )}
        </>
      )}

      {/* Modals */}
      <HabitFormModal
        isOpen={isFormModalOpen}
        onClose={() => {
          setIsFormModalOpen(false)
          setEditingHabit(null)
        }}
        onSubmit={handleSaveHabit}
        initialData={editingHabit}
        isLoading={isSubmitting}
      />

      <HabitLogModal
        isOpen={isLogModalOpen}
        onClose={() => {
          setIsLogModalOpen(false)
          setLoggingHabit(null)
        }}
        habit={loggingHabit}
        onLog={handleLogProgress}
      />

      <RoutineFormModal
        isOpen={isRoutineModalOpen}
        onClose={() => {
          setIsRoutineModalOpen(false)
          setEditingRoutine(null)
        }}
        onSubmit={handleSaveRoutine}
        initialData={editingRoutine}
        isLoading={isSubmitting}
      />
    </div>
  )
}
