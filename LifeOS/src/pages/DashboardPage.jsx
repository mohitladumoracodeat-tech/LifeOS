import { useState, useEffect, useCallback, useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts'
import {
  CheckCircle2,
  CheckSquare,
  Clock,
  Flame,
  Repeat,
  TrendingUp,
  Plus,
  Calendar as CalendarIcon,
  Target,
  ChevronRight,
  Check,
  FileText,
  Compass,
  RefreshCw,
  ListChecks,
  Droplets,
  Sparkles,
  Brain,
  Activity,
  Moon,
  Heart,
  Sun,
  BookOpen,
} from 'lucide-react'
import Card from '../components/ui/Card'
import Badge from '../components/ui/Badge'
import Button from '../components/ui/Button'
import ProgressBar from '../components/ui/ProgressBar'
import EmptyState from '../components/ui/EmptyState'
import { LoadingState } from '../components/ui/LoadingState'
import ErrorState from '../components/ui/ErrorState'
import QuickAddModal from '../components/layout/QuickAddModal'
import { useAuth } from '../hooks/useAuth'
import { useTheme } from '../hooks/useTheme'
import { alertSuccess, alertError } from '../utils/alert'
import { taskService } from '../services/taskService'
import { habitService } from '../services/habitService'
import { routineService } from '../services/routineService'
import { goalService } from '../services/goalService'
import { eventService } from '../services/eventService'
import { calculateTaskStats, getLocalDateString } from '../modules/tasks/taskUtils'

export default function DashboardPage() {
  const { user } = useAuth()
  const { resolvedTheme } = useTheme()
  const navigate = useNavigate()

  const [currentTime, setCurrentTime] = useState(() => new Date())
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [loadError, setLoadError] = useState(null)

  // Quick Add Modal
  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false)
  const [quickAddTab, setQuickAddTab] = useState('task')

  // Real Data States
  const [tasks, setTasks] = useState([])
  const [habits, setHabits] = useState([])
  const [routines, setRoutines] = useState([])
  const [goals, setGoals] = useState([])
  const [events, setEvents] = useState([])

  const loadAllData = useCallback(async (isManualRefresh = false) => {
    if (isManualRefresh) setIsRefreshing(true)
    setLoadError(null)
    try {
      const [tasksData, habitsData, routinesData, goalsData, eventsData] = await Promise.all([
        taskService.getTasks(),
        habitService.getHabits(),
        routineService.getRoutines(),
        goalService.getGoals(),
        eventService.getEvents(),
      ])

      setTasks(Array.isArray(tasksData) ? tasksData.filter((t) => !t.isArchived) : [])
      setHabits(Array.isArray(habitsData) ? habitsData.filter((h) => !h.isArchived) : [])
      setRoutines(Array.isArray(routinesData) ? routinesData : [])
      setGoals(Array.isArray(goalsData) ? goalsData : [])
      setEvents(Array.isArray(eventsData) ? eventsData : [])

      if (isManualRefresh) {
        alertSuccess({
          title: 'Dashboard Refreshed',
          text: 'Your workspace data is up to date.',
          timer: 1500,
        })
      }
    } catch (err) {
      console.error('[DashboardPage] Data fetch error:', err)
      setLoadError(err?.message || 'Unable to load dashboard data.')
      if (isManualRefresh) {
        alertError({
          title: 'Sync Failed',
          text: 'Unable to refresh data. Check your connection.',
        })
      }
    } finally {
      setIsLoading(false)
      if (isManualRefresh) setIsRefreshing(false)
    }
  }, [])

  useEffect(() => {
    loadAllData()
    const handleSync = () => loadAllData(false)
    const eventsList = [
      'lifeos-tasks-changed',
      'lifeos-habits-changed',
      'lifeos-routines-changed',
      'lifeos-goals-changed',
      'lifeos-events-changed',
    ]
    eventsList.forEach((ev) => window.addEventListener(ev, handleSync))
    return () => {
      eventsList.forEach((ev) => window.removeEventListener(ev, handleSync))
    }
  }, [loadAllData])

  // Live clock tick
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  // Greeting & Motivation
  const greeting = useMemo(() => {
    const hour = currentTime.getHours()
    if (hour < 12) return 'Good Morning'
    if (hour < 17) return 'Good Afternoon'
    return 'Good Evening'
  }, [currentTime])

  const displayName = user?.displayName || user?.name || 'Operator'

  const motivationalMessage = useMemo(() => {
    const hour = currentTime.getHours()
    if (hour < 12) return 'Focus on what matters most today — steady progress compounds.'
    if (hour < 17) return 'Keep your momentum intentional and protect your deep work blocks.'
    return 'Reflect on today’s wins and wind down with clarity.'
  }, [currentTime])

  // Derived Stats from Real Data
  const todayStr = useMemo(() => getLocalDateString(currentTime), [currentTime])
  const taskStats = useMemo(() => calculateTaskStats(tasks), [tasks])
  const habitStats = useMemo(() => habitService.calculateStats(habits), [habits])
  const routineStats = useMemo(() => routineService.calculateStats(routines), [routines])
  const goalStats = useMemo(() => goalService.calculateStats(goals), [goals])

  const todaysTasksCount = useMemo(
    () => tasks.filter((t) => !t.dueDate || t.dueDate === todayStr).length,
    [tasks, todayStr]
  )

  const upcomingEvents = useMemo(() => {
    return [...events]
      .filter((ev) => !ev.date || ev.date >= todayStr)
      .sort((a, b) => (a.date || '').localeCompare(b.date || ''))
      .slice(0, 5)
  }, [events, todayStr])

  // 7-Day Productivity Graph Data (Real Task & Habit Completions)
  const weeklyAnalyticsData = useMemo(() => {
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
    const result = []
    for (let i = 6; i >= 0; i--) {
      const d = new Date(currentTime)
      d.setDate(d.getDate() - i)
      const dStr = getLocalDateString(d)

      const tasksDone = tasks.filter(
        (t) =>
          t.status === 'Completed' &&
          (t.completedAt?.startsWith(dStr) || t.updatedAt?.startsWith(dStr) || t.dueDate === dStr)
      ).length

      const habitsDone = habits.filter((h) => {
        if (Array.isArray(h.completedDates) && h.completedDates.includes(dStr)) return true
        if (i === 0 && h.completedToday) return true
        return false
      }).length

      result.push({
        day: days[d.getDay()],
        date: dStr,
        tasks: tasksDone,
        habits: habitsDone,
        total: tasksDone + habitsDone,
      })
    }
    return result
  }, [tasks, habits, currentTime])

  // Weekly Progress Summary
  const weeklySummary = useMemo(() => {
    const tasksCompletedWeek = weeklyAnalyticsData.reduce((acc, d) => acc + d.tasks, 0)
    const habitsLoggedWeek = weeklyAnalyticsData.reduce((acc, d) => acc + d.habits, 0)
    const possibleHabitsWeek = habits.length * 7
    const habitConsistency =
      possibleHabitsWeek > 0 ? Math.min(100, Math.round((habitsLoggedWeek / possibleHabitsWeek) * 100)) : 0

    // Previous week comparison only if sufficient real data exists
    let prevWeekTasks = 0
    for (let i = 13; i >= 7; i--) {
      const d = new Date(currentTime)
      d.setDate(d.getDate() - i)
      const dStr = getLocalDateString(d)
      prevWeekTasks += tasks.filter(
        (t) =>
          t.status === 'Completed' &&
          (t.completedAt?.startsWith(dStr) || t.updatedAt?.startsWith(dStr))
      ).length
    }
    const hasPrevWeekData = prevWeekTasks > 0
    const weekDelta = hasPrevWeekData ? tasksCompletedWeek - prevWeekTasks : null

    return {
      tasksCompletedWeek,
      habitsLoggedWeek,
      habitConsistency,
      hasPrevWeekData,
      weekDelta,
    }
  }, [weeklyAnalyticsData, habits.length, tasks, currentTime])

  // Routine step aggregates
  const routineProgressSummary = useMemo(() => {
    let totalSteps = 0
    let completedSteps = 0
    routines.forEach((r) => {
      const steps = Array.isArray(r.steps) ? r.steps : []
      totalSteps += steps.length
      completedSteps += steps.filter((s) => s.completed).length
    })
    const remainingSteps = Math.max(0, totalSteps - completedSteps)
    const pct = totalSteps > 0 ? Math.round((completedSteps / totalSteps) * 100) : 0
    return { totalSteps, completedSteps, remainingSteps, pct }
  }, [routines])

  // Toggle Habit Completion
  const handleToggleHabit = async (habitId) => {
    try {
      await habitService.toggleHabitToday(habitId)
      await loadAllData(false)
    } catch {
      alertError({ title: 'Update Failed', text: 'Could not update habit status.' })
    }
  }

  const openQuickAdd = (tab) => {
    setQuickAddTab(tab)
    setIsQuickAddOpen(true)
  }

  // Theme-aware chart colors
  const primaryChartColor = resolvedTheme === 'dark' ? '#829783' : '#6B7F6B'
  const accentChartColor = resolvedTheme === 'dark' ? '#C17A59' : '#B76E4D'
  const gridStroke = resolvedTheme === 'dark' ? 'rgba(232,226,217,0.08)' : 'rgba(27,42,38,0.08)'
  const axisStroke = resolvedTheme === 'dark' ? '#968F83' : '#60716B'

  if (isLoading) {
    return <LoadingState message="Loading LifeOS Dashboard..." subtext="Syncing your workspace data" />
  }

  if (loadError && tasks.length === 0 && habits.length === 0) {
    return <ErrorState title="Dashboard Sync Error" message={loadError} onRetry={() => loadAllData(true)} />
  }

  const dailyOverviewCards = [
    {
      label: "Today's Tasks",
      value: todaysTasksCount,
      icon: ListChecks,
      tone: 'text-primary bg-primary/10',
      to: '/tasks',
    },
    {
      label: 'Completed Tasks',
      value: taskStats.completed,
      icon: CheckCircle2,
      tone: 'text-success bg-success/10',
      to: '/tasks',
    },
    {
      label: 'Pending Tasks',
      value: taskStats.pending,
      icon: CheckSquare,
      tone: 'text-warning bg-warning/10',
      to: '/tasks',
    },
    {
      label: 'Habits Completed',
      value: `${habitStats.completedToday}/${habitStats.total}`,
      icon: Flame,
      tone: 'text-accent bg-accent/10',
      to: '/habits',
    },
    {
      label: 'Active Goals',
      value: goalStats.active,
      icon: Target,
      tone: 'text-info bg-info/10',
      to: '/goals',
    },
    {
      label: 'Upcoming Events',
      value: upcomingEvents.length,
      icon: CalendarIcon,
      tone: 'text-primary bg-primary/10',
      to: '/calendar',
    },
  ]

  return (
    <div className="space-y-6 animate-fade-in">
      {/* A. WELCOME HEADER */}
      <section className="rounded-2xl bg-card border border-border p-5 sm:p-6 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2 text-xs font-mono text-primary uppercase tracking-wider">
            <Clock className="w-3.5 h-3.5 shrink-0" />
            <span>
              {currentTime.toLocaleDateString(undefined, {
                weekday: 'long',
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              })}
            </span>
            <span>•</span>
            <span>
              {currentTime.toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
              })}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground truncate">
            {greeting}, {displayName}
          </h1>
          <p className="text-sm text-muted-foreground">{motivationalMessage}</p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <Button
            variant="secondary"
            size="sm"
            icon={RefreshCw}
            isLoading={isRefreshing}
            onClick={() => loadAllData(true)}
          >
            Refresh
          </Button>
          <Button variant="primary" size="sm" icon={Plus} onClick={() => openQuickAdd('task')}>
            Quick Add
          </Button>
        </div>
      </section>

      {/* H. QUICK ACTIONS BAR (Accessible without dominating the page) */}
      <section className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-mono uppercase tracking-wider text-muted-foreground mr-1">
          Quick Actions:
        </span>
        <Button variant="outline" size="xs" icon={CheckSquare} onClick={() => openQuickAdd('task')}>
          Add Task
        </Button>
        <Button variant="outline" size="xs" icon={Flame} onClick={() => openQuickAdd('habit')}>
          Add Habit
        </Button>
        <Button variant="outline" size="xs" icon={FileText} onClick={() => openQuickAdd('note')}>
          Add Note
        </Button>
        <Button variant="outline" size="xs" icon={CalendarIcon} onClick={() => openQuickAdd('event')}>
          Add Event
        </Button>
        <Button variant="glow" size="xs" icon={Compass} onClick={() => navigate('/focus')}>
          Start Focus Session
        </Button>
      </section>

      {/* B. DAILY OVERVIEW */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
        {dailyOverviewCards.map((item) => {
          const Icon = item.icon
          return (
            <Link
              key={item.label}
              to={item.to}
              className="group rounded-2xl bg-card border border-border p-4 shadow-subtle hover:border-primary/40 transition-all flex flex-col justify-between gap-3"
            >
              <div className="flex items-center justify-between">
                <span className={`w-8 h-8 rounded-xl flex items-center justify-center ${item.tone}`}>
                  <Icon className="w-4 h-4" />
                </span>
                <ChevronRight className="w-3.5 h-3.5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>
              <div>
                <div className="text-xl sm:text-2xl font-extrabold font-mono text-foreground">
                  {item.value}
                </div>
                <div className="text-xs text-muted-foreground mt-0.5 truncate">{item.label}</div>
              </div>
            </Link>
          )
        })}
      </section>

      {/* C. MAIN PRODUCTIVITY GRAPH */}
      <Card
        title="Productivity Overview"
        subtitle="7-day task completion, habit consistency, and combined trend"
        icon={TrendingUp}
        action={
          <div className="flex items-center gap-3 text-[11px] font-mono text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-primary inline-block" /> Tasks
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-accent inline-block" /> Habits
            </span>
          </div>
        }
      >
        <div className="h-64 sm:h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={weeklyAnalyticsData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="tasksGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={primaryChartColor} stopOpacity={0.4} />
                  <stop offset="95%" stopColor={primaryChartColor} stopOpacity={0.0} />
                </linearGradient>
                <linearGradient id="habitsGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={accentChartColor} stopOpacity={0.35} />
                  <stop offset="95%" stopColor={accentChartColor} stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
              <XAxis dataKey="day" stroke={axisStroke} fontSize={11} tickLine={false} axisLine={false} />
              <YAxis stroke={axisStroke} fontSize={11} tickLine={false} axisLine={false} allowDecimals={false} />
              <RechartsTooltip
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const data = payload[0].payload
                    return (
                      <div className="p-3 rounded-xl bg-card border border-border shadow-lg text-xs space-y-1 font-mono">
                        <p className="font-bold text-foreground">
                          {data.day} ({data.date})
                        </p>
                        <p className="text-primary font-semibold">Tasks Completed: {data.tasks}</p>
                        <p className="text-accent font-semibold">Habits Logged: {data.habits}</p>
                      </div>
                    )
                  }
                  return null
                }}
              />
              <Area
                type="monotone"
                dataKey="tasks"
                stroke={primaryChartColor}
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#tasksGrad)"
              />
              <Area
                type="monotone"
                dataKey="habits"
                stroke={accentChartColor}
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#habitsGrad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {/* D. HABIT PROGRESS & E. ROUTINE PROGRESS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* D. Habit Progress */}
        <Card
          title="Habit Progress"
          subtitle="Today's completion & active streaks"
          icon={Flame}
          action={
            <Link
              to="/habits"
              className="text-xs font-semibold text-primary hover:underline flex items-center gap-1"
            >
              View All <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          }
        >
          {habits.length === 0 ? (
            <EmptyState
              icon={Flame}
              title="No active habits yet"
              description="Create your first daily habit to start tracking consistency and streaks."
              actionLabel="Add Habit"
              onAction={() => openQuickAdd('habit')}
            />
          ) : (
            <div className="space-y-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-muted-foreground">Today&apos;s Completion</span>
                  <span className="font-bold text-foreground">
                    {habitStats.completedToday}/{habitStats.total} ({habitStats.completionRate || 0}%)
                  </span>
                </div>
                <ProgressBar value={habitStats.completionRate || 0} size="sm" />
              </div>

              <div className="space-y-2">
                {habits.slice(0, 5).map((habit) => {
                  const HABIT_ICONS = {
                    Droplets,
                    Sparkles,
                    Brain,
                    Activity,
                    Moon,
                    Flame,
                    Heart,
                    Sun,
                    BookOpen,
                    Target,
                  }
                  const HabitIcon = HABIT_ICONS[habit.icon] || Flame
                  return (
                  <div
                    key={habit.id}
                    className="p-3 rounded-xl border border-border bg-muted/40 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                        <HabitIcon className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-semibold text-foreground truncate">
                          {habit.name || habit.title}
                        </p>
                        <p className="text-[11px] font-mono text-accent">
                          {habit.streak || 0} day streak
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleToggleHabit(habit.id)}
                      className={`w-7 h-7 rounded-lg flex items-center justify-center border transition-all shrink-0 ${
                        habit.completedToday
                          ? 'bg-primary border-primary text-white'
                          : 'border-border bg-card text-muted-foreground hover:border-primary'
                      }`}
                      aria-label={`Toggle habit ${habit.name || habit.title}`}
                    >
                      <Check className="w-4 h-4 stroke-[2.5]" />
                    </button>
                  </div>
                  )
                })}
              </div>
            </div>
          )}
        </Card>

        {/* E. Routine Progress */}
        <Card
          title="Routine Progress"
          subtitle="Today's routines & step completion"
          icon={Repeat}
          action={
            <Link
              to="/routines"
              className="text-xs font-semibold text-primary hover:underline flex items-center gap-1"
            >
              View All <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          }
        >
          {routines.length === 0 ? (
            <EmptyState
              icon={Repeat}
              title="No routines configured"
              description="Build a structured morning or evening routine to streamline your day."
              actionLabel="Add Routine"
              onAction={() => openQuickAdd('routine')}
            />
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-2.5 text-center">
                <div className="p-2.5 rounded-xl bg-muted/50 border border-border">
                  <div className="text-base font-bold font-mono text-foreground">
                    {routineProgressSummary.completedSteps}
                  </div>
                  <div className="text-[11px] text-muted-foreground">Completed Steps</div>
                </div>
                <div className="p-2.5 rounded-xl bg-muted/50 border border-border">
                  <div className="text-base font-bold font-mono text-foreground">
                    {routineProgressSummary.remainingSteps}
                  </div>
                  <div className="text-[11px] text-muted-foreground">Remaining Steps</div>
                </div>
                <div className="p-2.5 rounded-xl bg-muted/50 border border-border">
                  <div className="text-base font-bold font-mono text-primary">
                    {routineProgressSummary.pct}%
                  </div>
                  <div className="text-[11px] text-muted-foreground">Completion</div>
                </div>
              </div>

              <ProgressBar value={routineProgressSummary.pct} size="sm" />

              <div className="space-y-2">
                {routines.slice(0, 4).map((routine) => {
                  const steps = Array.isArray(routine.steps) ? routine.steps : []
                  const done = steps.filter((s) => s.completed).length
                  const rPct = steps.length > 0 ? Math.round((done / steps.length) * 100) : 0
                  return (
                    <Link
                      key={routine.id}
                      to={`/routines/${routine.id}`}
                      className="block p-3 rounded-xl border border-border bg-muted/40 hover:border-primary/40 transition-all"
                    >
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className="font-semibold text-foreground truncate">
                          {routine.title || routine.name}
                        </span>
                        <span className="font-mono text-muted-foreground shrink-0 ml-2">
                          {done}/{steps.length} steps ({rPct}%)
                        </span>
                      </div>
                      <ProgressBar value={rPct} size="xs" />
                    </Link>
                  )
                })}
              </div>
            </div>
          )}
        </Card>
      </div>

      {/* F. UPCOMING EVENTS & G. WEEKLY PROGRESS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* F. Upcoming Events */}
        <Card
          title="Upcoming Events"
          subtitle="Scheduled calendar milestones"
          icon={CalendarIcon}
          action={
            <Link
              to="/calendar"
              className="text-xs font-semibold text-primary hover:underline flex items-center gap-1"
            >
              Open Calendar <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          }
        >
          {upcomingEvents.length === 0 ? (
            <EmptyState
              icon={CalendarIcon}
              title="No upcoming events"
              description="Your schedule is clear. Add an event to keep track of important sessions."
              actionLabel="Add Event"
              onAction={() => openQuickAdd('event')}
            />
          ) : (
            <div className="space-y-2.5">
              {upcomingEvents.map((ev) => (
                <div
                  key={ev.id}
                  className="p-3 rounded-xl border border-border bg-muted/40 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-semibold text-foreground truncate">
                      {ev.title}
                    </p>
                    <p className="text-[11px] font-mono text-muted-foreground mt-0.5">
                      {ev.date || 'Today'} {ev.time ? `• ${ev.time}` : ''}
                    </p>
                  </div>
                  {ev.type && (
                    <Badge variant="primary" size="sm">
                      {ev.type}
                    </Badge>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* G. Weekly Progress */}
        <Card
          title="Weekly Progress"
          subtitle="7-day execution & consistency summary"
          icon={TrendingUp}
          action={
            <Link
              to="/analytics"
              className="text-xs font-semibold text-primary hover:underline flex items-center gap-1"
            >
              Analytics <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          }
        >
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="p-4 rounded-xl border border-border bg-muted/40">
                <div className="text-xs text-muted-foreground">Tasks Completed (7d)</div>
                <div className="text-2xl font-extrabold font-mono text-foreground mt-1">
                  {weeklySummary.tasksCompletedWeek}
                </div>
                {weeklySummary.hasPrevWeekData && (
                  <div
                    className={`text-[11px] font-mono mt-1 ${
                      weeklySummary.weekDelta >= 0 ? 'text-success' : 'text-warning'
                    }`}
                  >
                    {weeklySummary.weekDelta >= 0 ? '+' : ''}
                    {weeklySummary.weekDelta} vs last week
                  </div>
                )}
              </div>

              <div className="p-4 rounded-xl border border-border bg-muted/40">
                <div className="text-xs text-muted-foreground">Habit Consistency (7d)</div>
                <div className="text-2xl font-extrabold font-mono text-primary mt-1">
                  {weeklySummary.habitConsistency}%
                </div>
                <div className="text-[11px] font-mono text-muted-foreground mt-1">
                  {weeklySummary.habitsLoggedWeek} check-ins logged
                </div>
              </div>
            </div>

            <div className="p-3.5 rounded-xl border border-border bg-muted/30 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">Weekly Habit Consistency</span>
                <span className="font-mono font-bold text-foreground">
                  {weeklySummary.habitConsistency}%
                </span>
              </div>
              <ProgressBar value={weeklySummary.habitConsistency} size="sm" />
            </div>
          </div>
        </Card>
      </div>

      {/* Quick Add Modal */}
      <QuickAddModal
        isOpen={isQuickAddOpen}
        onClose={() => setIsQuickAddOpen(false)}
        initialTab={quickAddTab}
      />
    </div>
  )
}
