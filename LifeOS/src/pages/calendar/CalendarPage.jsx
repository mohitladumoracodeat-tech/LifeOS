import { useState, useEffect, useMemo, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Plus,
  Clock,
  MapPin,
  Trash2,
  Edit3,
  Search,
  Settings,
  CheckSquare,
  Flame,
  Repeat,
  Target,
  Bell,
  X,
} from 'lucide-react'
import { eventService } from '../../services/eventService'
import { taskService } from '../../services/taskService'
import { habitService } from '../../services/habitService'
import { routineService } from '../../services/routineService'
import { goalService } from '../../services/goalService'
import { getLocalDateString } from '../../modules/tasks/taskUtils'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Badge } from '../../components/ui/Badge'
import { Modal } from '../../components/ui/Modal'
import { Input } from '../../components/ui/Input'
import EmptyState from '../../components/ui/EmptyState'
import { LoadingState } from '../../components/ui/LoadingState'
import { alertConfirm, alertSuccess, alertError } from '../../utils/alert'

const PREFS_KEY = 'lifeos_calendar_prefs'

const CATEGORIES = [
  { id: 'Work', label: 'Work', color: 'bg-primary/15 text-primary border-primary/30', dot: 'bg-primary' },
  { id: 'Health', label: 'Health', color: 'bg-success/15 text-success border-success/30', dot: 'bg-success' },
  { id: 'Learning', label: 'Learning', color: 'bg-info/15 text-info border-info/30', dot: 'bg-info' },
  { id: 'Strategy', label: 'Strategy', color: 'bg-accent/15 text-accent border-accent/30', dot: 'bg-accent' },
  { id: 'Personal', label: 'Personal', color: 'bg-warning/15 text-warning border-warning/30', dot: 'bg-warning' },
  { id: 'Other', label: 'Other', color: 'bg-muted text-muted-foreground border-border', dot: 'bg-muted-foreground' },
]

const RECURRING_OPTIONS = ['None', 'Daily', 'Weekly', 'Monthly', 'Yearly']
const REMINDER_OPTIONS = ['None', '5m before', '15m before', '30m before', '1h before', '1d before']

function resolveEventDateStr(rawDate, todayStr) {
  if (!rawDate || rawDate === 'Today') return todayStr
  if (rawDate === 'Tomorrow') {
    const d = new Date()
    d.setDate(d.getDate() + 1)
    return getLocalDateString(d)
  }
  if (/^\d{4}-\d{2}-\d{2}/.test(rawDate)) return rawDate.slice(0, 10)
  return todayStr
}

function formatTimeDisplay(time24, format = '12h') {
  if (!time24) return ''
  if (/AM|PM/i.test(time24)) return time24
  const [hhStr, mmStr] = time24.split(':')
  const hh = Number(hhStr)
  if (Number.isNaN(hh)) return time24
  if (format === '24h') return `${String(hh).padStart(2, '0')}:${mmStr || '00'}`
  const suffix = hh >= 12 ? 'PM' : 'AM'
  const h12 = hh % 12 || 12
  return `${h12}:${mmStr || '00'} ${suffix}`
}

function matchesRecurring(eventDateStr, targetDateStr, recurrence) {
  if (!recurrence || recurrence === 'None') return eventDateStr === targetDateStr
  if (targetDateStr < eventDateStr) return false
  if (eventDateStr === targetDateStr) return true
  const start = new Date(`${eventDateStr}T00:00:00`)
  const target = new Date(`${targetDateStr}T00:00:00`)
  if (recurrence === 'Daily') return true
  if (recurrence === 'Weekly') return start.getDay() === target.getDay()
  if (recurrence === 'Monthly') return start.getDate() === target.getDate()
  if (recurrence === 'Yearly') return start.getMonth() === target.getMonth() && start.getDate() === target.getDate()
  return false
}

export default function CalendarPage() {
  const navigate = useNavigate()
  const todayStr = useMemo(() => getLocalDateString(new Date()), [])

  // Data
  const [events, setEvents] = useState([])
  const [tasks, setTasks] = useState([])
  const [habits, setHabits] = useState([])
  const [routines, setRoutines] = useState([])
  const [goals, setGoals] = useState([])
  const [loading, setLoading] = useState(true)

  // View & Navigation
  const [view, setView] = useState('month') // day | week | month | year
  const [currentDate, setCurrentDate] = useState(() => new Date())
  const [selectedDateStr, setSelectedDateStr] = useState(todayStr)

  // Search, Filters & Settings
  const [search, setSearch] = useState('')
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)
  const [prefs, setPrefs] = useState(() => {
    try {
      const saved = localStorage.getItem(PREFS_KEY)
      if (saved) return JSON.parse(saved)
    } catch {
      // ignore
    }
    return {
      weekStart: 'monday',
      timeFormat: '12h',
      showTasks: true,
      showHabits: true,
      showRoutines: true,
      showGoals: true,
      visibleCategories: CATEGORIES.map((c) => c.id),
    }
  })

  // Modals
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingEvent, setEditingEvent] = useState(null)
  const [detailEvent, setDetailEvent] = useState(null)
  const [formState, setFormState] = useState({
    title: '',
    description: '',
    date: todayStr,
    endDate: todayStr,
    startTime: '09:00',
    endTime: '10:00',
    allDay: false,
    type: 'Work',
    location: '',
    recurrence: 'None',
    reminders: ['15m before'],
  })

  useEffect(() => {
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(prefs))
    } catch {
      // ignore
    }
  }, [prefs])

  const loadAll = useCallback(async () => {
    try {
      setLoading(true)
      const [evData, tData, hData, rData, gData] = await Promise.all([
        eventService.getEvents(),
        taskService.getTasks(),
        habitService.getHabits(),
        routineService.getRoutines(),
        goalService.getGoals(),
      ])
      setEvents(Array.isArray(evData) ? evData : [])
      setTasks(Array.isArray(tData) ? tData.filter((t) => !t.isArchived) : [])
      setHabits(Array.isArray(hData) ? hData.filter((h) => !h.isArchived) : [])
      setRoutines(Array.isArray(rData) ? rData.filter((r) => !r.isArchived) : [])
      setGoals(Array.isArray(gData) ? gData : [])
    } catch {
      alertError({ title: 'Sync Error', text: 'Unable to load calendar data.' })
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadAll()
    window.addEventListener('lifeos-events-changed', loadAll)
    return () => window.removeEventListener('lifeos-events-changed', loadAll)
  }, [loadAll])

  // Navigation helpers
  const navigatePeriod = (dir) => {
    const next = new Date(currentDate)
    if (view === 'month') next.setMonth(next.getMonth() + dir)
    else if (view === 'year') next.setFullYear(next.getFullYear() + dir)
    setCurrentDate(next)
  }

  const goToday = () => {
    const now = new Date()
    setCurrentDate(now)
    setSelectedDateStr(getLocalDateString(now))
  }

  // Events for a given date (with search, category filter, and recurrence expansion)
  const getEventsForDate = useCallback(
    (dateStr) => {
      return events.filter((ev) => {
        const cat = ev.type || 'Work'
        if (!prefs.visibleCategories.includes(cat)) return false
        if (search.trim()) {
          const q = search.toLowerCase()
          const match =
            (ev.title || '').toLowerCase().includes(q) ||
            (ev.description || '').toLowerCase().includes(q) ||
            (ev.location || '').toLowerCase().includes(q)
          if (!match) return false
        }
        const evStart = resolveEventDateStr(ev.date, todayStr)
        return matchesRecurring(evStart, dateStr, ev.recurrence)
      })
    },
    [events, prefs.visibleCategories, search, todayStr]
  )

  // Integrated LifeOS items for a given date (read-only projection, zero duplication)
  const getIntegratedItemsForDate = useCallback(
    (dateStr) => {
      const items = []
      if (prefs.showTasks) {
        tasks
          .filter((t) => t.dueDate && t.dueDate.slice(0, 10) === dateStr)
          .forEach((t) =>
            items.push({
              id: `task-${t.id}`,
              kind: 'Task',
              title: t.title,
              meta: t.status || 'Pending',
              route: '/tasks',
              icon: CheckSquare,
              tone: 'bg-primary/15 text-primary',
            })
          )
      }
      if (prefs.showHabits && dateStr === todayStr) {
        habits.forEach((h) =>
          items.push({
            id: `habit-${h.id}`,
            kind: 'Habit',
            title: h.name || h.title,
            meta: h.completedToday ? 'Completed today' : 'Pending today',
            route: '/habits',
            icon: Flame,
            tone: 'bg-accent/15 text-accent',
          })
        )
      }
      if (prefs.showRoutines && dateStr === todayStr) {
        routines.forEach((r) =>
          items.push({
            id: `routine-${r.id}`,
            kind: 'Routine',
            title: r.name || r.title,
            meta: r.scheduledTime || 'Daily',
            route: `/routines/${r.id}`,
            icon: Repeat,
            tone: 'bg-info/15 text-info',
          })
        )
      }
      if (prefs.showGoals) {
        goals
          .filter((g) => g.targetDate && g.targetDate.slice(0, 10) === dateStr)
          .forEach((g) =>
            items.push({
              id: `goal-${g.id}`,
              kind: 'Goal',
              title: g.title,
              meta: `${g.progress || 0}% progress`,
              route: '/goals',
              icon: Target,
              tone: 'bg-success/15 text-success',
            })
          )
      }
      return items
    },
    [tasks, habits, routines, goals, prefs, todayStr]
  )

  // CRUD Handlers
  const openCreateModal = (dateOverride) => {
    setEditingEvent(null)
    const d = dateOverride || selectedDateStr
    setFormState({
      title: '',
      description: '',
      date: d,
      endDate: d,
      startTime: '09:00',
      endTime: '10:00',
      allDay: false,
      type: 'Work',
      location: '',
      recurrence: 'None',
      reminders: ['15m before'],
    })
    setIsFormOpen(true)
  }

  const openEditModal = (ev) => {
    setEditingEvent(ev)
    const d = resolveEventDateStr(ev.date, todayStr)
    setFormState({
      title: ev.title || '',
      description: ev.description || '',
      date: d,
      endDate: ev.endDate || d,
      startTime: ev.startTime || '09:00',
      endTime: ev.endTime || '10:00',
      allDay: Boolean(ev.allDay),
      type: ev.type || 'Work',
      location: ev.location || '',
      recurrence: ev.recurrence || 'None',
      reminders: Array.isArray(ev.reminders) ? ev.reminders : ['15m before'],
    })
    setDetailEvent(null)
    setIsFormOpen(true)
  }

  const handleSaveEvent = async (e) => {
    e.preventDefault()
    if (!formState.title.trim()) {
      alertError({ title: 'Title Required', text: 'Please enter an event title.' })
      return
    }
    if (formState.endDate < formState.date) {
      alertError({ title: 'Invalid Dates', text: 'End date cannot be before start date.' })
      return
    }
    if (!formState.allDay && formState.endDate === formState.date && formState.endTime <= formState.startTime) {
      alertError({ title: 'Invalid Time', text: 'End time must be after start time.' })
      return
    }

    const payload = {
      ...formState,
      title: formState.title.trim(),
      time: formState.allDay ? 'All Day' : formatTimeDisplay(formState.startTime, prefs.timeFormat),
      duration: formState.allDay ? 'All Day' : `${formState.startTime} - ${formState.endTime}`,
    }

    try {
      if (editingEvent) {
        await eventService.updateEvent(editingEvent.id, payload)
        alertSuccess({ title: 'Event Updated', timer: 1300 })
      } else {
        await eventService.createEvent(payload)
        alertSuccess({ title: 'Event Scheduled', timer: 1300 })
      }
      setIsFormOpen(false)
      setEditingEvent(null)
      await loadAll()
    } catch (err) {
      alertError({ title: 'Save Failed', text: err.message })
    }
  }

  const handleDeleteEvent = async (ev) => {
    const res = await alertConfirm({
      title: 'Delete Event?',
      text: `Remove "${ev.title}" from your calendar?`,
      confirmText: 'Delete',
    })
    if (res?.isConfirmed) {
      await eventService.deleteEvent(ev.id)
      setDetailEvent(null)
      alertSuccess({ title: 'Event Deleted', timer: 1200 })
      await loadAll()
    }
  }

  // Month Grid Days
  const monthDays = useMemo(() => {
    const year = currentDate.getFullYear()
    const month = currentDate.getMonth()
    const firstDay = new Date(year, month, 1)
    const startOffset =
      prefs.weekStart === 'monday' ? (firstDay.getDay() + 6) % 7 : firstDay.getDay()
    const gridStart = new Date(year, month, 1 - startOffset)
    const cells = []
    for (let i = 0; i < 42; i++) {
      const d = new Date(gridStart)
      d.setDate(gridStart.getDate() + i)
      cells.push({
        date: d,
        dateStr: getLocalDateString(d),
        inMonth: d.getMonth() === month,
      })
    }
    return cells
  }, [currentDate, prefs.weekStart])

  const weekdayLabels =
    prefs.weekStart === 'monday'
      ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
      : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

  const selectedEvents = useMemo(
    () => getEventsForDate(selectedDateStr),
    [getEventsForDate, selectedDateStr]
  )
  const selectedIntegrated = useMemo(
    () => getIntegratedItemsForDate(selectedDateStr),
    [getIntegratedItemsForDate, selectedDateStr]
  )

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/60 pb-5">
        <div>
          <div className="flex items-center gap-2 text-primary font-mono text-xs uppercase tracking-wider mb-1">
            <CalendarIcon className="w-4 h-4" />
            <span>Calendar &amp; Schedule</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
            Calendar
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            Manage events, recurring schedules, reminders, and integrated LifeOS items.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:flex-initial sm:w-64 min-w-[200px]">
            <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search events..."
              className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-border bg-card text-xs sm:text-sm text-foreground outline-none focus:border-primary"
              aria-label="Search calendar events"
            />
          </div>
          <Button
            variant="secondary"
            size="sm"
            icon={Settings}
            onClick={() => setIsSettingsOpen((v) => !v)}
          >
            Preferences
          </Button>
          <Button variant="primary" size="sm" icon={Plus} onClick={() => openCreateModal()}>
            Add Event
          </Button>
        </div>
      </div>

      {/* Collapsible Calendar Settings */}
      {isSettingsOpen && (
        <Card className="p-4 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-foreground">Calendar Preferences</h3>
            <button type="button" onClick={() => setIsSettingsOpen(false)} className="text-muted-foreground hover:text-foreground">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block font-semibold text-foreground mb-1">Week Starts On</label>
              <select
                value={prefs.weekStart}
                onChange={(e) => setPrefs((p) => ({ ...p, weekStart: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-border bg-card text-foreground"
              >
                <option value="monday">Monday</option>
                <option value="sunday">Sunday</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-foreground mb-1">Time Format</label>
              <select
                value={prefs.timeFormat}
                onChange={(e) => setPrefs((p) => ({ ...p, timeFormat: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-border bg-card text-foreground"
              >
                <option value="12h">12-Hour (AM/PM)</option>
                <option value="24h">24-Hour</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-foreground mb-1">Integrations</label>
              <div className="flex flex-wrap gap-2 pt-1">
                {[
                  { key: 'showTasks', label: 'Tasks' },
                  { key: 'showHabits', label: 'Habits' },
                  { key: 'showRoutines', label: 'Routines' },
                  { key: 'showGoals', label: 'Goals' },
                ].map((item) => (
                  <label key={item.key} className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={prefs[item.key]}
                      onChange={(e) => setPrefs((p) => ({ ...p, [item.key]: e.target.checked }))}
                      className="rounded border-border"
                    />
                    <span>{item.label}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          {/* Category Visibility */}
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border/60">
            <span className="text-xs font-semibold text-muted-foreground mr-1">Categories:</span>
            {CATEGORIES.map((c) => {
              const active = prefs.visibleCategories.includes(c.id)
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() =>
                    setPrefs((p) => ({
                      ...p,
                      visibleCategories: active
                        ? p.visibleCategories.filter((x) => x !== c.id)
                        : [...p.visibleCategories, c.id],
                    }))
                  }
                  className={`px-2.5 py-1 rounded-lg text-xs border transition-all ${
                    active ? c.color : 'bg-muted/40 text-muted-foreground border-border opacity-60'
                  }`}
                >
                  {c.label}
                </button>
              )
            })}
          </div>
        </Card>
      )}

      {loading ? (
        <LoadingState message="Loading Calendar..." />
      ) : (
        /* Main 2-Column Desktop Layout (Stacks Vertically on Mobile) */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* LEFT SIDE: Main Calendar */}
          <div className="lg:col-span-8 space-y-4">
            <Card className="p-4 sm:p-5 space-y-4">
              {/* Controls Row */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => navigatePeriod(-1)}
                    className="p-2 rounded-xl border border-border bg-card hover:bg-muted text-foreground"
                    aria-label="Previous period"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={goToday}
                    className="px-3 py-1.5 rounded-xl border border-border bg-card hover:bg-muted text-xs font-semibold text-foreground"
                  >
                    Today
                  </button>
                  <button
                    type="button"
                    onClick={() => navigatePeriod(1)}
                    className="p-2 rounded-xl border border-border bg-card hover:bg-muted text-foreground"
                    aria-label="Next period"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                  <h2 className="text-base sm:text-lg font-bold text-foreground ml-1">
                    {view === 'year'
                      ? currentDate.getFullYear()
                      : currentDate.toLocaleDateString(undefined, {
                          month: 'long',
                          year: 'numeric',
                        })}
                  </h2>
                </div>

                {/* View Selector (Month & Year only) */}
                <div className="flex items-center gap-1 p-1 rounded-xl bg-muted border border-border">
                  {['month', 'year'].map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setView(v)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold capitalize transition-all ${
                        view === v
                          ? 'bg-primary text-primary-foreground shadow-sm'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>

              {/* MONTH VIEW */}
              {view === 'month' && (
                <div>
                  <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-mono text-muted-foreground pb-2">
                    {weekdayLabels.map((d) => (
                      <div key={d}>{d}</div>
                    ))}
                  </div>
                  <div className="grid grid-cols-7 gap-1">
                    {monthDays.map((cell) => {
                      const dayEvents = getEventsForDate(cell.dateStr)
                      const isToday = cell.dateStr === todayStr
                      const isSelected = cell.dateStr === selectedDateStr
                      return (
                        <button
                          key={cell.dateStr}
                          type="button"
                          onClick={() => setSelectedDateStr(cell.dateStr)}
                          className={`min-h-[68px] sm:min-h-[82px] p-1.5 rounded-xl border text-left flex flex-col justify-between transition-all ${
                            isSelected
                              ? 'border-primary bg-primary/10 ring-1 ring-primary/30'
                              : isToday
                                ? 'border-accent/50 bg-accent/5'
                                : 'border-border/60 bg-card hover:bg-muted/50'
                          } ${!cell.inMonth ? 'opacity-45' : ''}`}
                        >
                          <span
                            className={`text-xs font-mono font-bold ${
                              isToday ? 'text-accent' : isSelected ? 'text-primary' : 'text-foreground'
                            }`}
                          >
                            {cell.date.getDate()}
                          </span>
                          <div className="space-y-0.5 w-full overflow-hidden">
                            {dayEvents.slice(0, 2).map((ev) => (
                              <div
                                key={ev.id}
                                className="text-[10px] px-1 py-0.5 rounded bg-primary/15 text-primary truncate font-medium"
                              >
                                {ev.title}
                              </div>
                            ))}
                            {dayEvents.length > 2 && (
                              <div className="text-[9px] font-mono text-muted-foreground">
                                +{dayEvents.length - 2} more
                              </div>
                            )}
                          </div>
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* YEAR VIEW */}
              {view === 'year' && (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                  {Array.from({ length: 12 }, (_, m) => {
                    const mDate = new Date(currentDate.getFullYear(), m, 1)
                    const isCurrentMonth =
                      m === new Date().getMonth() &&
                      currentDate.getFullYear() === new Date().getFullYear()
                    return (
                      <button
                        key={m}
                        type="button"
                        onClick={() => {
                          setCurrentDate(mDate)
                          setView('month')
                        }}
                        className={`p-3 rounded-xl border text-left transition-all ${
                          isCurrentMonth
                            ? 'border-primary bg-primary/10'
                            : 'border-border bg-card hover:bg-muted/50'
                        }`}
                      >
                        <div className="text-sm font-bold text-foreground">
                          {mDate.toLocaleDateString(undefined, { month: 'long' })}
                        </div>
                        <div className="text-[11px] font-mono text-muted-foreground mt-1">
                          {currentDate.getFullYear()}
                        </div>
                      </button>
                    )
                  })}
                </div>
              )}
            </Card>
          </div>

          {/* RIGHT SIDE: Selected Date Agenda Panel */}
          <div className="lg:col-span-4 space-y-4">
            {/* Selected Date Details & Agenda */}
            <Card
              title={new Date(`${selectedDateStr}T00:00:00`).toLocaleDateString(undefined, {
                weekday: 'short',
                month: 'short',
                day: 'numeric',
              })}
              subtitle="Scheduled events & linked items"
              icon={CalendarIcon}
              action={
                <Button variant="outline" size="xs" icon={Plus} onClick={() => openCreateModal(selectedDateStr)}>
                  Add
                </Button>
              }
            >
              <div className="space-y-4 lg:max-h-[540px] lg:overflow-y-auto lg:pr-1">
                {selectedEvents.length === 0 ? (
                  <EmptyState
                    icon={CalendarIcon}
                    title="No events scheduled"
                    description="Your agenda is clear for this date."
                    actionLabel="Add Event"
                    onAction={() => openCreateModal(selectedDateStr)}
                  />
                ) : (
                  <div className="space-y-2.5">
                    {selectedEvents.map((ev) => (
                      <div
                        key={ev.id}
                        onClick={() => setDetailEvent(ev)}
                        className="p-3 rounded-xl border border-border bg-muted/40 hover:border-primary/40 cursor-pointer space-y-1.5 transition-all"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="text-sm font-semibold text-foreground">{ev.title}</h4>
                          <Badge variant="primary" size="sm">{ev.type || 'Work'}</Badge>
                        </div>
                        <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono text-muted-foreground">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3 h-3" /> {ev.allDay ? 'All Day' : ev.time}
                          </span>
                          {ev.location && (
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="w-3 h-3" /> {ev.location}
                            </span>
                          )}
                          {ev.recurrence && ev.recurrence !== 'None' && (
                            <span className="inline-flex items-center gap-1 text-accent">
                              <Repeat className="w-3 h-3" /> {ev.recurrence}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Integrated LifeOS Items */}
                {selectedIntegrated.length > 0 && (
                  <div className="pt-3 border-t border-border/60 space-y-2">
                    <div className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
                      Linked LifeOS Items
                    </div>
                    {selectedIntegrated.map((item) => {
                      const Icon = item.icon
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => navigate(item.route)}
                          className="w-full p-2.5 rounded-xl border border-border bg-card hover:border-primary/40 flex items-center justify-between gap-2 text-left transition-all"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${item.tone}`}>
                              <Icon className="w-3.5 h-3.5" />
                            </span>
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-foreground truncate">{item.title}</div>
                              <div className="text-[10px] font-mono text-muted-foreground">{item.kind} • {item.meta}</div>
                            </div>
                          </div>
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* Event Details Modal */}
      <Modal
        isOpen={Boolean(detailEvent)}
        onClose={() => setDetailEvent(null)}
        title={detailEvent?.title || 'Event Details'}
        subtitle={detailEvent?.type || 'Event'}
      >
        {detailEvent && (
          <div className="space-y-4 text-sm">
            {detailEvent.description && (
              <p className="text-muted-foreground">{detailEvent.description}</p>
            )}
            <div className="space-y-2 text-xs font-mono text-foreground">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-primary" />
                <span>
                  {resolveEventDateStr(detailEvent.date, todayStr)} •{' '}
                  {detailEvent.allDay ? 'All Day' : detailEvent.duration || detailEvent.time}
                </span>
              </div>
              {detailEvent.location && (
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-primary" />
                  <span>{detailEvent.location}</span>
                </div>
              )}
              {detailEvent.reminders?.length > 0 && (
                <div className="flex items-center gap-2">
                  <Bell className="w-4 h-4 text-accent" />
                  <span>Reminders: {detailEvent.reminders.join(', ')}</span>
                </div>
              )}
            </div>
            <div className="flex items-center justify-end gap-2 pt-3 border-t border-border/60">
              <Button variant="outline" size="sm" icon={Edit3} onClick={() => openEditModal(detailEvent)}>
                Edit
              </Button>
              <Button variant="danger" size="sm" icon={Trash2} onClick={() => handleDeleteEvent(detailEvent)}>
                Delete
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Create / Edit Event Modal */}
      <Modal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        title={editingEvent ? 'Edit Event' : 'Create Event'}
      >
        <form onSubmit={handleSaveEvent} className="space-y-4">
          <Input
            label="Event Title"
            required
            value={formState.title}
            onChange={(e) => setFormState((s) => ({ ...s, title: e.target.value }))}
            placeholder="e.g., Weekly Strategy Review"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Start Date"
              type="date"
              required
              value={formState.date}
              onChange={(e) => setFormState((s) => ({ ...s, date: e.target.value }))}
            />
            <Input
              label="End Date"
              type="date"
              required
              value={formState.endDate}
              onChange={(e) => setFormState((s) => ({ ...s, endDate: e.target.value }))}
            />
          </div>

          <label className="flex items-center gap-2 text-xs font-semibold text-foreground cursor-pointer">
            <input
              type="checkbox"
              checked={formState.allDay}
              onChange={(e) => setFormState((s) => ({ ...s, allDay: e.target.checked }))}
            />
            <span>All-Day Event</span>
          </label>

          {!formState.allDay && (
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Start Time"
                type="time"
                value={formState.startTime}
                onChange={(e) => setFormState((s) => ({ ...s, startTime: e.target.value }))}
              />
              <Input
                label="End Time"
                type="time"
                value={formState.endTime}
                onChange={(e) => setFormState((s) => ({ ...s, endTime: e.target.value }))}
              />
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">Category</label>
              <select
                value={formState.type}
                onChange={(e) => setFormState((s) => ({ ...s, type: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-border bg-card text-sm text-foreground"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>{c.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">Recurrence</label>
              <select
                value={formState.recurrence}
                onChange={(e) => setFormState((s) => ({ ...s, recurrence: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-border bg-card text-sm text-foreground"
              >
                {RECURRING_OPTIONS.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-foreground mb-1">Reminder</label>
            <select
              value={formState.reminders[0] || 'None'}
              onChange={(e) =>
                setFormState((s) => ({
                  ...s,
                  reminders: e.target.value === 'None' ? [] : [e.target.value],
                }))
              }
              className="w-full px-3 py-2 rounded-xl border border-border bg-card text-sm text-foreground"
            >
              {REMINDER_OPTIONS.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </div>

          <Input
            label="Location"
            value={formState.location}
            onChange={(e) => setFormState((s) => ({ ...s, location: e.target.value }))}
            placeholder="Optional location or meeting link"
          />

          <Input
            label="Description"
            value={formState.description}
            onChange={(e) => setFormState((s) => ({ ...s, description: e.target.value }))}
            placeholder="Optional notes"
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setIsFormOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              {editingEvent ? 'Save Changes' : 'Schedule Event'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
