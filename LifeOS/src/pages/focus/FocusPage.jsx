import { useState, useEffect, useRef, useMemo, useCallback } from 'react'
import {
  Flame,
  Play,
  Pause,
  Square,
  Volume2,
  VolumeX,
  Clock,
  CheckCircle2,
  ListTodo,
  Target,
  AlertTriangle,
  EyeOff,
  Eye,
  Maximize2,
  Minimize2,
  Bell,
  BellOff,
  Calendar as CalendarIcon,
  BarChart3,
  History,
  Settings as SettingsIcon,
  LayoutDashboard,
  Sparkles,
  Plus,
  SkipForward,
  CloudRain,
  Trees,
  Waves,
  Wind,
} from 'lucide-react'
import { focusService } from '../../services/focusService'
import { taskService } from '../../services/taskService'
import { goalService } from '../../services/goalService'
import { focusAudio } from '../../utils/focusAudio'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Badge } from '../../components/ui/Badge'
import { alertSuccess, alertConfirm, alertError } from '../../utils/alert'

const NAV_SECTIONS = [
  { id: 'dashboard', label: 'Focus Dashboard', icon: LayoutDashboard },
  { id: 'timer', label: 'Timer', icon: Clock },
  { id: 'sessions', label: 'Focus Sessions', icon: ListTodo },
  { id: 'distractions', label: 'Distractions', icon: AlertTriangle },
  { id: 'history', label: 'Focus History', icon: History },
  { id: 'statistics', label: 'Statistics', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: SettingsIcon },
]

const SOUNDSCAPES = [
  { id: 'rain', label: 'Rain', desc: 'Synthesized rainfall', icon: CloudRain, bg: 'from-slate-700/80 via-sky-900/70 to-slate-900/90' },
  { id: 'forest', label: 'Forest', desc: 'Synthesized forest breeze', icon: Trees, bg: 'from-emerald-800/80 via-green-900/75 to-stone-900/90' },
  { id: 'river', label: 'River', desc: 'Synthesized river stream', icon: Waves, bg: 'from-teal-800/80 via-cyan-900/70 to-slate-900/90' },
  { id: 'wind', label: 'Wind', desc: 'Synthesized air & wind', icon: Wind, bg: 'from-sky-800/75 via-slate-700/70 to-emerald-950/90' },
]

function formatTime(seconds) {
  const safe = Math.max(0, Math.floor(seconds))
  const h = Math.floor(safe / 3600)
  const m = Math.floor((safe % 3600) / 60)
  const s = safe % 60
  if (h > 0) {
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  }
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

function getLocalMonthDays(year, month) {
  const firstDay = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  return { firstDay, daysInMonth }
}

export default function FocusPage() {
  const [activeSection, setActiveSection] = useState('dashboard')
  const [settings, setSettings] = useState(() => focusService.getSettings())
  const [mode, setMode] = useState('Pomodoro')
  const [customHours, setCustomHours] = useState(0)
  const [customMinutes, setCustomMinutes] = useState(45)
  const [customSeconds, setCustomSeconds] = useState(0)
  const [showCustomModal, setShowCustomModal] = useState(false)
  const [durationMinutes, setDurationMinutes] = useState(() => focusService.getSettings().focusDuration)
  const [status, setStatus] = useState('Ready') // Ready | Running | Paused | Completed
  const [timeLeftSec, setTimeLeftSec] = useState(() => focusService.getSettings().focusDuration * 60)

  // Timestamp refs for accurate background-tab timing (paused time excluded)
  const endTimeMsRef = useRef(null)
  const remainingMsRef = useRef(focusService.getSettings().focusDuration * 60 * 1000)
  const sessionStartIsoRef = useRef(null)
  const activeRunStartMsRef = useRef(null)
  const accumulatedFocusMsRef = useRef(0)
  const completionGuardRef = useRef(false)

  // Session linking & notes
  const [tasks, setTasks] = useState([])
  const [goals, setGoals] = useState([])
  const [selectedTaskId, setSelectedTaskId] = useState('')
  const [selectedGoalId, setSelectedGoalId] = useState('')
  const [sessionNotes, setSessionNotes] = useState('')

  // Distraction management
  const [distractions, setDistractions] = useState([])
  const [distractionInput, setDistractionInput] = useState('')
  const [focusMode, setFocusMode] = useState(false)
  const [dndReminder, setDndReminder] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [notifPermission, setNotifPermission] = useState(() =>
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'
  )

  // Audio state
  const [activeSound, setActiveSound] = useState(null)
  const [isSoundPlaying, setIsSoundPlaying] = useState(false)
  const [audioError, setAudioError] = useState('')
  const audioSupported = useMemo(() => focusAudio.isSupported(), [])

  // Stats & history
  const [stats, setStats] = useState({
    totalMinutes: 0,
    totalHours: 0,
    dailyMinutes: 0,
    weeklyMinutes: 0,
    monthlyMinutes: 0,
    sessionCount: 0,
    streak: 0,
    averageDuration: 0,
    totalDistractions: 0,
    calendarMap: {},
    recentSessions: [],
    allSessions: [],
  })

  const loadAll = useCallback(async () => {
    const [s, tList, gList] = await Promise.all([
      focusService.getStats(),
      taskService.getTasks().catch(() => []),
      goalService.getGoals().catch(() => []),
    ])
    setStats(s)
    setTasks(Array.isArray(tList) ? tList.filter((t) => !t.completed) : [])
    setGoals(Array.isArray(gList) ? gList : [])
  }, [])

  useEffect(() => {
    loadAll()
    const onFocusChanged = () => loadAll()
    window.addEventListener('lifeos-focus-changed', onFocusChanged)
    return () => {
      window.removeEventListener('lifeos-focus-changed', onFocusChanged)
      focusAudio.dispose()
    }
  }, [loadAll])

  // Restore active/paused timer safely on mount
  useEffect(() => {
    const saved = focusService.getTimerState()
    if (!saved) return
    if (saved.mode) setMode(saved.mode)
    if (saved.durationMinutes) setDurationMinutes(saved.durationMinutes)
    if (saved.selectedTaskId) setSelectedTaskId(saved.selectedTaskId)
    if (saved.selectedGoalId) setSelectedGoalId(saved.selectedGoalId)
    if (saved.sessionNotes) setSessionNotes(saved.sessionNotes)
    if (Array.isArray(saved.distractions)) setDistractions(saved.distractions)
    sessionStartIsoRef.current = saved.sessionStartIso || null
    accumulatedFocusMsRef.current = Number(saved.accumulatedFocusMs) || 0

    if (saved.status === 'Running' && saved.endTimeMs) {
      const rem = saved.endTimeMs - Date.now()
      if (rem > 0) {
        endTimeMsRef.current = saved.endTimeMs
        remainingMsRef.current = rem
        activeRunStartMsRef.current = saved.activeRunStartMs || Date.now()
        setTimeLeftSec(Math.ceil(rem / 1000))
        setStatus('Running')
      } else {
        // Timer finished while away
        focusService.clearTimerState()
      }
    } else if (saved.status === 'Paused' && saved.remainingMs > 0) {
      remainingMsRef.current = saved.remainingMs
      setTimeLeftSec(Math.ceil(saved.remainingMs / 1000))
      setStatus('Paused')
    }
  }, [])

  // Fullscreen listener
  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', onFsChange)
    return () => document.removeEventListener('fullscreenchange', onFsChange)
  }, [])

  const getModeDuration = useCallback(
    (targetMode) => {
      if (targetMode === 'Pomodoro') return settings.focusDuration
      if (targetMode === 'Deep Sprint') return settings.deepDuration
      if (targetMode === 'Short Break') return settings.shortBreakDuration
      if (targetMode === 'Long Break') return settings.longBreakDuration
      return Math.max(1, Math.min(180, Number(customMinutes) || 30))
    },
    [settings, customMinutes]
  )

  const persistTimerSnapshot = useCallback(
    (nextStatus) => {
      if (nextStatus === 'Ready' || nextStatus === 'Completed') {
        focusService.clearTimerState()
        return
      }
      focusService.saveTimerState({
        status: nextStatus,
        mode,
        durationMinutes,
        endTimeMs: endTimeMsRef.current,
        remainingMs: remainingMsRef.current,
        sessionStartIso: sessionStartIsoRef.current,
        activeRunStartMs: activeRunStartMsRef.current,
        accumulatedFocusMs: accumulatedFocusMsRef.current,
        selectedTaskId,
        selectedGoalId,
        sessionNotes,
        distractions,
      })
    },
    [mode, durationMinutes, selectedTaskId, selectedGoalId, sessionNotes, distractions]
  )

  const handleSessionCompleted = useCallback(async () => {
    if (completionGuardRef.current) return
    completionGuardRef.current = true

    if (activeRunStartMsRef.current) {
      accumulatedFocusMsRef.current += Date.now() - activeRunStartMsRef.current
      activeRunStartMsRef.current = null
    }

    const actualMinutes = Math.max(1, Math.round(accumulatedFocusMsRef.current / 60000))
    const linkedTask = tasks.find((t) => t.id === selectedTaskId)
    const linkedGoal = goals.find((g) => g.id === selectedGoalId)
    const isBreak = mode === 'Short Break' || mode === 'Long Break'

    if (settings.timerSoundEnabled) {
      focusAudio.setVolume(settings.soundVolume)
      focusAudio.playCompletionChime()
    }

    if (
      settings.notificationsEnabled &&
      typeof Notification !== 'undefined' &&
      Notification.permission === 'granted'
    ) {
      try {
        new Notification('LifeOS Focus Complete', {
          body: `${mode} (${actualMinutes}m) finished.`,
        })
      } catch {
        // ignore notification errors
      }
    }

    if (!isBreak) {
      await focusService.logSession({
        duration: actualMinutes,
        actualDurationMinutes: actualMinutes,
        plannedDurationMinutes: durationMinutes,
        mode,
        linkedTaskId: linkedTask?.id || null,
        linkedTaskTitle: linkedTask?.title || null,
        linkedGoalId: linkedGoal?.id || null,
        linkedGoalTitle: linkedGoal?.title || null,
        notes: sessionNotes.trim(),
        distractions,
        startTime: sessionStartIsoRef.current || new Date(Date.now() - actualMinutes * 60000).toISOString(),
        endTime: new Date().toISOString(),
        completionKey: `${sessionStartIsoRef.current || Date.now()}-${mode}`,
      })
      alertSuccess('Focus Block Complete', `Logged ${actualMinutes}m ${mode} session!`)
    } else {
      alertSuccess('Break Complete', `${mode} finished. Ready for your next focus block.`)
    }

    focusService.clearTimerState()
    accumulatedFocusMsRef.current = 0
    sessionStartIsoRef.current = null
    endTimeMsRef.current = null
    setDistractions([])
    setSessionNotes('')
    await loadAll()

    // Auto-start handling
    if (!isBreak && settings.autoStartBreak) {
      const nextMins = settings.shortBreakDuration
      setMode('Short Break')
      setDurationMinutes(nextMins)
      remainingMsRef.current = nextMins * 60 * 1000
      endTimeMsRef.current = Date.now() + remainingMsRef.current
      activeRunStartMsRef.current = Date.now()
      sessionStartIsoRef.current = new Date().toISOString()
      completionGuardRef.current = false
      setTimeLeftSec(nextMins * 60)
      setStatus('Running')
    } else if (isBreak && settings.autoStartFocus) {
      const nextMins = settings.focusDuration
      setMode('Pomodoro')
      setDurationMinutes(nextMins)
      remainingMsRef.current = nextMins * 60 * 1000
      endTimeMsRef.current = Date.now() + remainingMsRef.current
      activeRunStartMsRef.current = Date.now()
      sessionStartIsoRef.current = new Date().toISOString()
      completionGuardRef.current = false
      setTimeLeftSec(nextMins * 60)
      setStatus('Running')
    } else {
      remainingMsRef.current = durationMinutes * 60 * 1000
      setTimeLeftSec(durationMinutes * 60)
      setStatus('Completed')
    }
  }, [
    tasks,
    goals,
    selectedTaskId,
    selectedGoalId,
    mode,
    settings,
    durationMinutes,
    sessionNotes,
    distractions,
    loadAll,
  ])

  // Timestamp-based tick loop (accurate even when tab is backgrounded)
  useEffect(() => {
    if (status !== 'Running') return undefined

    const tick = () => {
      if (!endTimeMsRef.current) return
      const remMs = endTimeMsRef.current - Date.now()
      if (remMs <= 0) {
        setTimeLeftSec(0)
        handleSessionCompleted()
      } else {
        setTimeLeftSec(Math.ceil(remMs / 1000))
      }
    }

    tick()
    const id = setInterval(tick, 500)
    const onVisibility = () => {
      if (document.visibilityState === 'visible') tick()
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [status, handleSessionCompleted])

  const handleStart = () => {
    if (status === 'Running') return // Prevent duplicate starts
    completionGuardRef.current = false
    const now = Date.now()
    if (status === 'Ready' || status === 'Completed') {
      remainingMsRef.current = durationMinutes * 60 * 1000
      accumulatedFocusMsRef.current = 0
      sessionStartIsoRef.current = new Date(now).toISOString()
    }
    endTimeMsRef.current = now + remainingMsRef.current
    activeRunStartMsRef.current = now
    setStatus('Running')
    persistTimerSnapshot('Running')
  }

  const handlePause = () => {
    if (status !== 'Running') return
    const now = Date.now()
    if (endTimeMsRef.current) {
      remainingMsRef.current = Math.max(0, endTimeMsRef.current - now)
    }
    if (activeRunStartMsRef.current) {
      accumulatedFocusMsRef.current += now - activeRunStartMsRef.current
      activeRunStartMsRef.current = null
    }
    endTimeMsRef.current = null
    setTimeLeftSec(Math.ceil(remainingMsRef.current / 1000))
    setStatus('Paused')
    persistTimerSnapshot('Paused')
  }

  const handleStop = async () => {
    if (status === 'Ready') return
    const elapsedMs =
      accumulatedFocusMsRef.current +
      (status === 'Running' && activeRunStartMsRef.current ? Date.now() - activeRunStartMsRef.current : 0)

    if (elapsedMs >= 15000 || distractions.length > 0 || sessionNotes.trim()) {
      const confirmed = await alertConfirm(
        'Stop Focus Session?',
        'Stopping now will discard this uncompleted session.'
      )
      if (!confirmed) return
    }

    endTimeMsRef.current = null
    activeRunStartMsRef.current = null
    accumulatedFocusMsRef.current = 0
    sessionStartIsoRef.current = null
    remainingMsRef.current = durationMinutes * 60 * 1000
    setTimeLeftSec(durationMinutes * 60)
    setStatus('Ready')
    focusService.clearTimerState()
  }

  const handleSelectMode = (nextMode) => {
    if (status === 'Running' || status === 'Paused') return
    if (nextMode === 'Custom') {
      setShowCustomModal(true)
      return
    }
    const mins = getModeDuration(nextMode)
    setMode(nextMode)
    setDurationMinutes(mins)
    remainingMsRef.current = mins * 60 * 1000
    setTimeLeftSec(mins * 60)
    setStatus('Ready')
  }

  const handleStartCustomDuration = () => {
    const hrs = Math.max(0, Math.min(12, Number(customHours) || 0))
    const mins = Math.max(0, Math.min(59, Number(customMinutes) || 0))
    const secs = Math.max(0, Math.min(59, Number(customSeconds) || 0))
    const totalMs = Math.max(1000, (hrs * 3600 + mins * 60 + secs) * 1000)
    const totalMinsRounded = Math.max(1, Math.round(totalMs / 60000))
    setMode('Custom')
    setDurationMinutes(totalMinsRounded)
    remainingMsRef.current = totalMs
    accumulatedFocusMsRef.current = 0
    const now = Date.now()
    sessionStartIsoRef.current = new Date(now).toISOString()
    endTimeMsRef.current = now + totalMs
    activeRunStartMsRef.current = now
    completionGuardRef.current = false
    setTimeLeftSec(Math.ceil(totalMs / 1000))
    setStatus('Running')
    setShowCustomModal(false)
    focusService.saveTimerState({
      status: 'Running',
      mode: 'Custom',
      durationMinutes: totalMinsRounded,
      endTimeMs: endTimeMsRef.current,
      remainingMs: totalMs,
      sessionStartIso: sessionStartIsoRef.current,
      activeRunStartMs: now,
      accumulatedFocusMs: 0,
      selectedTaskId,
      selectedGoalId,
      sessionNotes,
      distractions,
    })
  }

  const handleAddDistraction = (e) => {
    e.preventDefault()
    const label = distractionInput.trim() || 'Unspecified distraction'
    const entry = {
      id: `dist-${Date.now().toString(36)}`,
      label,
      timestamp: new Date().toISOString(),
    }
    setDistractions((prev) => [entry, ...prev])
    setDistractionInput('')
  }

  const handleToggleSound = (soundId) => {
    if (!audioSupported) {
      setAudioError('Web Audio API is not supported in this browser.')
      return
    }
    setAudioError('')
    if (activeSound === soundId && isSoundPlaying) {
      focusAudio.stop()
      setIsSoundPlaying(false)
      return
    }
    focusAudio.setVolume(settings.soundVolume)
    const res = focusAudio.playSound(soundId)
    if (res.ok) {
      setActiveSound(soundId)
      setIsSoundPlaying(true)
    } else {
      setAudioError(res.reason || 'Unable to play synthesized soundscape.')
      setIsSoundPlaying(false)
    }
  }

  const handleVolumeChange = (val) => {
    const vol = Math.max(0, Math.min(1, Number(val)))
    focusAudio.setVolume(vol)
    const next = focusService.saveSettings({ soundVolume: vol })
    setSettings(next)
  }

  const handleToggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        if (!document.documentElement.requestFullscreen) {
          alertError('Fullscreen Unavailable', 'Your browser does not support fullscreen mode.')
          return
        }
        await document.documentElement.requestFullscreen()
      } else {
        await document.exitFullscreen()
      }
    } catch {
      alertError('Fullscreen Blocked', 'Fullscreen request was denied by the browser.')
    }
  }

  const handleRequestNotifications = async () => {
    if (typeof Notification === 'undefined') {
      setNotifPermission('unsupported')
      alertError('Notifications Unsupported', 'Browser notifications are not supported here.')
      return
    }
    if (Notification.permission === 'denied') {
      setNotifPermission('denied')
      alertError('Notifications Blocked', 'Please allow notifications in your browser site settings.')
      return
    }
    const result = await Notification.requestPermission()
    setNotifPermission(result)
    if (result === 'granted') {
      const next = focusService.saveSettings({ notificationsEnabled: true })
      setSettings(next)
    }
  }

  const updateSetting = (patch) => {
    const next = focusService.saveSettings(patch)
    setSettings(next)
    if (status === 'Ready' || status === 'Completed') {
      const mins =
        mode === 'Pomodoro'
          ? next.focusDuration
          : mode === 'Deep Sprint'
            ? next.deepDuration
            : mode === 'Short Break'
              ? next.shortBreakDuration
              : mode === 'Long Break'
                ? next.longBreakDuration
                : durationMinutes
      setDurationMinutes(mins)
      remainingMsRef.current = mins * 60 * 1000
      setTimeLeftSec(mins * 60)
    }
  }

  const totalSec = Math.max(1, durationMinutes * 60)
  const progressPercent = Math.min(100, Math.max(0, Math.round(((totalSec - timeLeftSec) / totalSec) * 100)))
  const dailyTargetPercent = Math.min(
    100,
    Math.round((stats.dailyMinutes / Math.max(1, settings.dailyTargetMinutes)) * 100)
  )

  const nowDate = new Date()
  const { firstDay, daysInMonth } = getLocalMonthDays(nowDate.getFullYear(), nowDate.getMonth())
  const monthPrefix = `${nowDate.getFullYear()}-${String(nowDate.getMonth() + 1).padStart(2, '0')}`

  const statusBadgeVariant =
    status === 'Running' ? 'success' : status === 'Paused' ? 'warning' : status === 'Completed' ? 'primary' : 'default'

  return (
    <div className="space-y-6 animate-fade-in max-w-6xl mx-auto pb-10">
      {/* Header */}
      {!focusMode && (
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-border/40 pb-5">
          <div>
            <div className="flex items-center gap-2 text-primary font-mono text-xs uppercase tracking-wider mb-1">
              <Flame className="w-4 h-4 text-orange-500" />
              <span>Neuro-Focus & Productivity</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
              Focus Matrix & Telemetry
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              Timestamp-accurate intervals, distraction tracking, synthesized soundscapes, and session telemetry.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant={focusMode ? 'primary' : 'outline'}
              size="sm"
              onClick={() => setFocusMode((v) => !v)}
              className="gap-1.5"
            >
              <EyeOff className="w-4 h-4" />
              Focus Mode
            </Button>
            <Button variant="outline" size="sm" onClick={handleToggleFullscreen} className="gap-1.5">
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              {isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
            </Button>
          </div>
        </div>
      )}

      {/* Do Not Disturb Reminder Banner */}
      {dndReminder && (
        <div className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 text-xs text-foreground">
          <div className="flex items-center gap-2">
            <BellOff className="w-4 h-4 text-amber-500 shrink-0" />
            <span>
              <strong>Do Not Disturb Reminder:</strong> Mute your phone and desktop notifications for uninterrupted deep work. (In-app reminder only)
            </span>
          </div>
          <button
            type="button"
            onClick={() => setDndReminder(false)}
            className="text-muted-foreground hover:text-foreground font-medium"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Focus Mode Minimal Bar */}
      {focusMode && (
        <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl border border-primary/30 bg-primary/5">
          <div className="flex items-center gap-2 text-xs font-semibold text-primary">
            <Eye className="w-4 h-4" />
            <span>Focus Mode Active — Distractions minimized</span>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleToggleFullscreen} className="gap-1.5">
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              {isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
            </Button>
            <Button variant="primary" size="sm" onClick={() => setFocusMode(false)}>
              Exit Focus Mode
            </Button>
          </div>
        </div>
      )}

      {/* 7 Navigation Sections */}
      {!focusMode && (
        <nav aria-label="Focus Sections" className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {NAV_SECTIONS.map((sec) => {
            const Icon = sec.icon
            const active = activeSection === sec.id
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => setActiveSection(sec.id)}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${active
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'bg-card border border-border/60 text-muted-foreground hover:text-foreground hover:bg-muted/50'
                  }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {sec.label}
              </button>
            )
          })}
        </nav>
      )}

      {/* TIMER + 3-COLUMN DASHBOARD VIEW */}
      {(focusMode || activeSection === 'dashboard' || activeSection === 'timer') && (
        <div
          className={`grid grid-cols-1 ${focusMode
              ? 'max-w-xl mx-auto'
              : activeSection === 'timer'
                ? 'max-w-2xl mx-auto'
                : 'md:grid-cols-2 lg:grid-cols-12'
            } gap-6 items-stretch`}
        >
          {/* LEFT COLUMN: Circular Timer + Focus History */}
          <Card
            className={`${focusMode || activeSection === 'timer' ? '' : 'md:col-span-1 lg:col-span-4 h-full'
              } p-2 bg-card/85 backdrop-blur-md border-border/60 text-center space-y-5`}
            bodyClassName="h-full flex flex-col justify-between"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Timer
              </span>
              <Badge variant={statusBadgeVariant}>{status}</Badge>
            </div>

            {/* Major Segment (270-degree Open Bottom Arc) SVG Timer Ring */}
            <div className="relative w-56 h-56 mx-auto flex items-center justify-center">
              <svg className="w-full h-full rotate-[135deg]" viewBox="0 0 200 200" aria-hidden="true">
                <defs>
                  <linearGradient id="focusRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#f3e3c3" />
                    <stop offset="100%" stopColor="#c5944f" />
                  </linearGradient>
                </defs>
                {(() => {
                  const radius = 84
                  const circumference = 2 * Math.PI * radius
                  const arcLength = circumference * 0.75
                  const activeLength = status === 'Ready' ? arcLength : arcLength * (progressPercent / 100)
                  return (
                    <>
                      <circle
                        cx="100"
                        cy="100"
                        r={radius}
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="8"
                        strokeLinecap="round"
                        strokeDasharray={`${arcLength} ${circumference}`}
                        className="text-muted/35"
                      />
                      <circle
                        cx="100"
                        cy="100"
                        r={radius}
                        fill="none"
                        stroke="url(#focusRingGrad)"
                        strokeWidth="8"
                        strokeLinecap="round"
                        strokeDasharray={`${activeLength} ${circumference}`}
                        style={{ filter: 'drop-shadow(0 0 6px rgba(232, 201, 146, 0.45))' }}
                        className="transition-all duration-500"
                      />
                    </>
                  )
                })()}
              </svg>

              <div className="absolute inset-0 flex flex-col items-center justify-center px-4">
                <div className="text-2xl sm:text-3xl font-bold tracking-tight font-mono text-foreground tabular-nums">
                  {formatTime(timeLeftSec)}
                </div>
                <div className="mt-3 flex flex-col items-center gap-1.5">
                  {status !== 'Running' ? (
                    <button
                      type="button"
                      onClick={handleStart}
                      className="px-6 py-2 rounded-full text-xs font-bold uppercase tracking-wider bg-gradient-to-r from-[#d8b477] to-[#b88946] text-[#172018] shadow-md hover:brightness-105 transition-all"
                    >
                      {status === 'Paused' ? 'Resume' : 'Start'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handlePause}
                      className="px-6 py-2 rounded-full text-xs font-bold uppercase tracking-wider bg-gradient-to-r from-[#d8b477] to-[#b88946] text-[#172018] shadow-md hover:brightness-105 transition-all"
                    >
                      Pause
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleStop}
                    disabled={status === 'Ready'}
                    className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground hover:text-foreground disabled:opacity-40 transition-colors"
                  >
                    Stop
                  </button>
                </div>
              </div>
            </div>

            {/* Mode Presets Pill Bar */}
            <div className="inline-flex items-center justify-center rounded-full border border-border/60 bg-muted/30 px-1.5 py-1 w-full max-w-[330px] mx-auto">
              {[
                { id: 'Pomodoro', label: 'Focus' },
                { id: 'Short Break', label: 'Short Break' },
                { id: 'Long Break', label: 'Long Break' },
                { id: 'Custom', label: 'Custom' },
              ].map((m, idx, arr) => (
                <div key={m.id} className="flex items-center">
                  <button
                    type="button"
                    disabled={status === 'Running' || status === 'Paused'}
                    onClick={() => handleSelectMode(m.id)}
                    className={`px-2 py-1 rounded-full text-[10.5px] font-semibold whitespace-nowrap transition-all disabled:opacity-50 ${mode === m.id
                        ? 'bg-primary/25 text-foreground shadow-sm'
                        : 'text-muted-foreground hover:text-foreground'
                      }`}
                  >
                    {m.label}
                  </button>
                  {idx < arr.length - 1 && (
                    <span className="h-3 w-px bg-border/60 mx-0.5 shrink-0" aria-hidden="true" />
                  )}
                </div>
              ))}
            </div>

            {/* Focus History inside Left Column (Dashboard) */}
            {!focusMode && activeSection === 'dashboard' && (
              <div className="pt-4 border-t border-border/50 text-left space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-foreground">Focus History</span>
                  <button
                    type="button"
                    onClick={() => setActiveSection('history')}
                    className="text-[11px] text-primary hover:underline"
                  >
                    View all
                  </button>
                </div>
                {stats.recentSessions.length === 0 ? (
                  <p className="text-xs text-muted-foreground py-2">
                    No completed sessions yet.
                  </p>
                ) : (
                  <div className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
                    {stats.recentSessions.slice(0, 5).map((s) => (
                      <div
                        key={s.id}
                        className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-muted/30 border border-border/40 text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/15 text-emerald-400 shrink-0">
                            Done
                          </span>
                          <span className="truncate text-foreground">
                            {s.linkedTaskTitle || s.taskLinked || 'Focus Session'}
                          </span>
                        </div>
                        <span className="text-[11px] font-mono text-muted-foreground shrink-0">
                          {s.actualDurationMinutes ?? s.duration}m
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </Card>

          {/* MIDDLE COLUMN: Goal/Task Integration, Daily Target & Focus Calendar */}
          {!focusMode && activeSection === 'dashboard' && (
            <div className="md:col-span-1 lg:col-span-4 flex flex-col gap-6 h-full">
              {/* Goal / Task Integration & Focus Sessions */}
              <Card className="p-5 bg-card/85 backdrop-blur-md border-border/60 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold text-foreground">Goal / Task Integration</h2>
                  <span className="px-2 py-0.5 rounded-md bg-muted/60 text-xs font-mono text-foreground">
                    {stats.sessionCount}
                  </span>
                </div>
                <div className="space-y-2.5">
                  <select
                    aria-label="Link Task"
                    value={selectedTaskId}
                    onChange={(e) => setSelectedTaskId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs text-foreground"
                  >
                    <option value="">Select Task (optional)...</option>
                    {tasks.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.title}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Link Goal"
                    value={selectedGoalId}
                    onChange={(e) => setSelectedGoalId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs text-foreground"
                  >
                    <option value="">Select Goal (optional)...</option>
                    {goals.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.title}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={sessionNotes}
                    onChange={(e) => setSessionNotes(e.target.value)}
                    placeholder="Session note..."
                    className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs text-foreground"
                  />
                </div>
                <div className="pt-2 border-t border-border/40 space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">Daily Target</span>
                    <span className="font-semibold text-foreground">
                      {stats.dailyMinutes}m / {settings.dailyTargetMinutes}m
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-[#d8b477] to-[#b88946] transition-all duration-300"
                      style={{ width: `${dailyTargetPercent}%` }}
                    />
                  </div>
                </div>
              </Card>

              {/* Focus Calendar & Streak */}
              <Card
                className="p-5 bg-card/85 backdrop-blur-md border-border/60 flex-1"
                bodyClassName="h-full flex flex-col justify-between gap-4"
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Focus Calendar
                  </h2>
                  <span className="text-[11px] font-mono text-muted-foreground">
                    {nowDate.toLocaleString(undefined, { month: 'short', year: 'numeric' })}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center flex-1">
                  <div className="sm:col-span-5 space-y-2">
                    <div className="text-2xl font-extrabold leading-tight text-foreground">
                      {stats.streak} DAYS
                      <br />
                      STREAK 🔥
                    </div>
                    <div className="text-xs text-muted-foreground">
                      This Month: {stats.monthlyMinutes}m
                    </div>
                  </div>
                  <div className="sm:col-span-7 grid grid-cols-7 gap-1.5 text-center text-[11px] text-muted-foreground font-mono">
                    {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
                      <div key={`${d}-${i}`} className="py-1 font-semibold">
                        {d}
                      </div>
                    ))}
                    {Array.from({ length: firstDay }).map((_, idx) => (
                      <div key={`dash-empty-${idx}`} />
                    ))}
                    {Array.from({ length: daysInMonth }).map((_, idx) => {
                      const day = idx + 1
                      const key = `${monthPrefix}-${String(day).padStart(2, '0')}`
                      const entry = stats.calendarMap[key]
                      return (
                        <div
                          key={key}
                          title={entry ? `${entry.sessions} session(s), ${entry.minutes}m` : 'No sessions'}
                          className={`py-1.5 rounded-full text-xs font-semibold ${entry
                              ? 'bg-[#c5944f]/30 text-[#e8c992] border border-[#c5944f]/60'
                              : 'text-muted-foreground'
                            }`}
                        >
                          {day}
                        </div>
                      )
                    })}
                  </div>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-border/40 text-xs text-muted-foreground">
                  <span>Active days: {Object.keys(stats.calendarMap).length}</span>
                  <span>Total: {stats.sessionCount} sessions</span>
                </div>
              </Card>
            </div>
          )}

          {/* RIGHT COLUMN: Distraction Management, Focus Sounds & Telemetry */}
          {!focusMode && activeSection === 'dashboard' && (
            <div className="md:col-span-2 lg:col-span-4 flex flex-col gap-6 h-full">
              {/* Distraction Management */}
              <Card className="bg-card/85 backdrop-blur-md border-border/60 space-y-3.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-foreground pb-4">Distraction Management</h3>
                </div>
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs text-foreground">
                    <span className="flex items-center gap-2">
                      <EyeOff className="w-3.5 h-3.5 text-muted-foreground" />
                      Focus Mode (Distraction-Free)
                    </span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={focusMode}
                      aria-label="Toggle Focus Mode"
                      onClick={() => setFocusMode((v) => !v)}
                      className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ${focusMode ? 'bg-primary' : 'bg-muted'
                        }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow transition duration-200 ${focusMode ? 'translate-x-4' : 'translate-x-0'
                          }`}
                      />
                    </button>
                  </div>
                  <div className="flex items-center justify-between text-xs text-foreground">
                    <span className="flex items-center gap-2">
                      <BellOff className="w-3.5 h-3.5 text-muted-foreground" />
                      Do Not Disturb Reminder
                    </span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={dndReminder}
                      aria-label="Toggle Do Not Disturb Reminder"
                      onClick={() => setDndReminder((v) => !v)}
                      className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ${dndReminder ? 'bg-primary' : 'bg-muted'
                        }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow transition duration-200 ${dndReminder ? 'translate-x-4' : 'translate-x-0'
                          }`}
                      />
                    </button>
                  </div>
                  <form onSubmit={handleAddDistraction} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={distractionInput}
                    onChange={(e) => setDistractionInput(e.target.value)}
                    placeholder="Log Distraction..."
                    className="flex-1 px-3 py-1.5 rounded-xl border border-border bg-background text-xs text-foreground"
                  />
                  <Button type="submit" variant="outline" size="sm">
                    Add
                  </Button>
                </form>
                </div>
              </Card>

              {/* Focus Sounds */}
              <Card className="p-5 bg-card/85 backdrop-blur-md border-border/60 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-bold text-foreground">Focus Sounds</h2>
                    <p className="text-[11px] text-muted-foreground">
                      Synthesized soundscapes (Web Audio API)
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label={isSoundPlaying ? 'Pause sound' : 'Play sound'}
                      onClick={() => handleToggleSound(activeSound || 'rain')}
                    >
                      {isSoundPlaying ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label="Next soundscape"
                      onClick={() => {
                        const idx = SOUNDSCAPES.findIndex((s) => s.id === activeSound)
                        const next = SOUNDSCAPES[(idx + 1) % SOUNDSCAPES.length]
                        handleToggleSound(next.id)
                      }}
                    >
                      <SkipForward className="w-4 h-4" />
                    </Button>
                  </div>
                </div>

                {!audioSupported || audioError ? (
                  <p className="text-xs text-amber-500 bg-amber-500/10 p-2.5 rounded-lg">
                    {audioError || 'Audio playback is unavailable in this browser.'}
                  </p>
                ) : (
                  <>
                    <div className="grid grid-cols-4 gap-2.5">
                      {SOUNDSCAPES.map((s) => {
                        const playing = activeSound === s.id && isSoundPlaying
                        const Icon = s.icon
                        return (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => handleToggleSound(s.id)}
                            title={s.desc}
                            className="group flex flex-col items-center gap-1.5 text-center"
                          >
                            <div
                              className={`w-full aspect-[4/3] rounded-xl bg-gradient-to-br ${s.bg} flex items-center justify-center border transition-all ${playing
                                  ? 'border-[#e8c992] ring-2 ring-[#e8c992]/40 scale-[1.02]'
                                  : 'border-border/50 group-hover:border-border'
                                }`}
                            >
                              <Icon className="w-5 h-5 text-white/90 drop-shadow" />
                            </div>
                            <span
                              className={`text-xs font-medium ${playing ? 'text-[#e8c992]' : 'text-foreground'
                                }`}
                            >
                              {s.label}
                            </span>
                          </button>
                        )
                      })}
                    </div>
                    <div className="flex items-center gap-2.5 pt-1">
                      <Volume2 className="w-4 h-4 text-muted-foreground shrink-0" />
                      <input
                        aria-label="Sound volume"
                        type="range"
                        min={0}
                        max={1}
                        step={0.05}
                        value={settings.soundVolume}
                        onChange={(e) => handleVolumeChange(e.target.value)}
                        className="flex-1 accent-[#e8c992]"
                      />
                    </div>
                  </>
                )}
              </Card>

              {/* Telemetry Summary */}
              <Card className="p-5 bg-card/85 backdrop-blur-md border-border/60 flex-1 flex flex-col justify-center">
                <div className="space-y-3">
                  <div className="flex items-center justify-between py-1.5 border-b border-border/40">
                    <span className="text-xs text-muted-foreground">Daily Focus Time</span>
                    <span className="text-sm font-bold text-foreground">{stats.dailyMinutes}m</span>
                  </div>
                  <div className="flex items-center justify-between py-1.5 border-b border-border/40">
                    <span className="text-xs text-muted-foreground">Focus Streak</span>
                    <span className="text-sm font-bold text-foreground">{stats.streak} days</span>
                  </div>
                  <div className="flex items-center justify-between py-1.5">
                    <span className="text-xs text-muted-foreground">Completed Blocks</span>
                    <span className="text-sm font-bold text-foreground">{stats.sessionCount}</span>
                  </div>
                </div>
              </Card>
            </div>
          )}
        </div>
      )}

      {/* FOCUS SESSIONS (Task/Goal Linking & Notes) */}
      {!focusMode && activeSection === 'sessions' && (
        <Card className="p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-foreground flex items-center gap-2">
              <Target className="w-4 h-4 text-primary" />
              Session Context & Task / Goal Linking
            </h2>
            <span className="text-xs text-muted-foreground">
              Linked items are not auto-completed when timer finishes
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="focus-task-select" className="text-xs font-semibold text-muted-foreground">
                Link Task
              </label>
              <select
                id="focus-task-select"
                value={selectedTaskId}
                onChange={(e) => setSelectedTaskId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm text-foreground"
              >
                <option value="">No linked task</option>
                {tasks.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="focus-goal-select" className="text-xs font-semibold text-muted-foreground">
                Link Goal
              </label>
              <select
                id="focus-goal-select"
                value={selectedGoalId}
                onChange={(e) => setSelectedGoalId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm text-foreground"
              >
                <option value="">No linked goal</option>
                {goals.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.title}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="space-y-1.5">
            <label htmlFor="focus-session-notes" className="text-xs font-semibold text-muted-foreground">
              Session Notes
            </label>
            <textarea
              id="focus-session-notes"
              rows={2}
              value={sessionNotes}
              onChange={(e) => setSessionNotes(e.target.value)}
              placeholder="What are you focusing on in this block?"
              className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm text-foreground resize-none"
            />
          </div>
        </Card>
      )}

      {/* DISTRACTIONS SECTION */}
      {!focusMode && activeSection === 'distractions' && (
        <Card className="p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-foreground pb-4">Distraction Management</h2>
              <p className="text-xs text-muted-foreground">
                Current session distractions: <strong>{distractions.length}</strong> • Total logged: <strong>{stats.totalDistractions}</strong>
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant={dndReminder ? 'primary' : 'outline'}
                size="sm"
                onClick={() => setDndReminder((v) => !v)}
                className="gap-1.5"
              >
                <BellOff className="w-4 h-4" />
                {dndReminder ? 'DND Reminder On' : 'DND Reminder'}
              </Button>
              <Button variant="outline" size="sm" onClick={() => setFocusMode(true)} className="gap-1.5">
                <EyeOff className="w-4 h-4" />
                Enter Focus Mode
              </Button>
            </div>
          </div>

          <form onSubmit={handleAddDistraction} className="flex items-center gap-2">
            <input
              type="text"
              value={distractionInput}
              onChange={(e) => setDistractionInput(e.target.value)}
              placeholder="Note what distracted you (e.g., Slack ping, phone check)..."
              className="flex-1 px-3 py-2 rounded-xl border border-border bg-background text-sm text-foreground"
            />
            <Button type="submit" variant="primary" size="sm">
              Log Distraction
            </Button>
          </form>

          {distractions.length === 0 ? (
            <p className="text-xs text-muted-foreground py-4 text-center">
              No distractions logged in the current session.
            </p>
          ) : (
            <div className="space-y-2">
              {distractions.map((d) => (
                <div
                  key={d.id}
                  className="flex items-center justify-between px-3 py-2 rounded-xl border border-border/50 bg-muted/30 text-xs"
                >
                  <span className="text-foreground">{d.label}</span>
                  <span className="text-muted-foreground font-mono">
                    {new Date(d.timestamp).toLocaleTimeString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* FOCUS HISTORY SECTION */}
      {!focusMode && activeSection === 'history' && (
        <Card className="p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-foreground flex items-center gap-2">
              <History className="w-4 h-4 text-primary" />
              Focus History
            </h2>
            <span className="text-xs text-muted-foreground">{stats.sessionCount} completed</span>
          </div>
          {stats.allSessions.length === 0 ? (
            <div className="py-8 text-center text-sm text-muted-foreground">
              No completed focus sessions yet. Start your first timer to build your history.
            </div>
          ) : (
            <div className="space-y-2.5">
              {(activeSection === 'history' ? stats.allSessions : stats.recentSessions).map((s) => (
                <div
                  key={s.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3.5 rounded-xl border border-border/60 bg-muted/20"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                      <span className="text-sm font-semibold text-foreground">
                        {s.linkedTaskTitle || s.taskLinked || 'Focus Session'}
                      </span>
                      <Badge variant="default">{s.mode}</Badge>
                    </div>
                    {(s.linkedGoalTitle || s.notes) && (
                      <p className="text-xs text-muted-foreground pl-6">
                        {s.linkedGoalTitle ? `Goal: ${s.linkedGoalTitle}` : ''}
                        {s.linkedGoalTitle && s.notes ? ' • ' : ''}
                        {s.notes || ''}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-3 pl-6 sm:pl-0 text-xs text-muted-foreground font-mono">
                    <span>{s.actualDurationMinutes ?? s.duration}m</span>
                    <span>•</span>
                    <span>{new Date(s.endTime || s.createdAt).toLocaleDateString()}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* STATISTICS & FOCUS CALENDAR */}
      {!focusMode && activeSection === 'statistics' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Card className="lg:col-span-5 p-6 space-y-4">
            <h2 className="text-base font-bold text-foreground flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-primary" />
              Productivity Metrics
            </h2>
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3.5 rounded-xl bg-muted/30 border border-border/50">
                <div className="text-xs text-muted-foreground">Today</div>
                <div className="text-xl font-bold text-foreground">{stats.dailyMinutes}m</div>
              </div>
              <div className="p-3.5 rounded-xl bg-muted/30 border border-border/50">
                <div className="text-xs text-muted-foreground">Last 7 Days</div>
                <div className="text-xl font-bold text-foreground">{stats.weeklyMinutes}m</div>
              </div>
              <div className="p-3.5 rounded-xl bg-muted/30 border border-border/50">
                <div className="text-xs text-muted-foreground">This Month</div>
                <div className="text-xl font-bold text-foreground">{stats.monthlyMinutes}m</div>
              </div>
              <div className="p-3.5 rounded-xl bg-muted/30 border border-border/50">
                <div className="text-xs text-muted-foreground">Focus Streak</div>
                <div className="text-xl font-bold text-foreground">{stats.streak} days</div>
              </div>
            </div>
          </Card>

          <Card className="lg:col-span-7 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                <CalendarIcon className="w-4 h-4 text-primary" />
                Focus Calendar ({nowDate.toLocaleString(undefined, { month: 'long', year: 'numeric' })})
              </h2>
            </div>
            <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] text-muted-foreground font-mono">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                <div key={d} className="py-1">
                  {d}
                </div>
              ))}
              {Array.from({ length: firstDay }).map((_, idx) => (
                <div key={`empty-${idx}`} />
              ))}
              {Array.from({ length: daysInMonth }).map((_, idx) => {
                const day = idx + 1
                const key = `${monthPrefix}-${String(day).padStart(2, '0')}`
                const entry = stats.calendarMap[key]
                return (
                  <div
                    key={key}
                    title={entry ? `${entry.sessions} session(s), ${entry.minutes}m` : 'No sessions'}
                    className={`py-2 rounded-lg text-xs font-semibold border ${entry
                        ? 'bg-primary/20 border-primary/50 text-primary'
                        : 'bg-muted/20 border-border/40 text-muted-foreground'
                      }`}
                  >
                    {day}
                  </div>
                )
              })}
            </div>
          </Card>
        </div>
      )}

      {/* SETTINGS SECTION */}
      {!focusMode && activeSection === 'settings' && (
        <Card className="p-6 space-y-6">
          <h2 className="text-base font-bold text-foreground flex items-center gap-2">
            <SettingsIcon className="w-4 h-4 text-primary" />
            Focus Settings
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="space-y-1">
              <label htmlFor="set-focus" className="text-xs font-semibold text-muted-foreground">
                Focus (min)
              </label>
              <input
                id="set-focus"
                type="number"
                min={1}
                max={180}
                value={settings.focusDuration}
                onChange={(e) => updateSetting({ focusDuration: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="set-deep" className="text-xs font-semibold text-muted-foreground">
                Deep Sprint (min)
              </label>
              <input
                id="set-deep"
                type="number"
                min={1}
                max={180}
                value={settings.deepDuration}
                onChange={(e) => updateSetting({ deepDuration: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="set-short" className="text-xs font-semibold text-muted-foreground">
                Short Break (min)
              </label>
              <input
                id="set-short"
                type="number"
                min={1}
                max={60}
                value={settings.shortBreakDuration}
                onChange={(e) => updateSetting({ shortBreakDuration: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="set-long" className="text-xs font-semibold text-muted-foreground">
                Long Break (min)
              </label>
              <input
                id="set-long"
                type="number"
                min={1}
                max={180}
                value={settings.longBreakDuration}
                onChange={(e) => updateSetting({ longBreakDuration: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="set-target" className="text-xs font-semibold text-muted-foreground">
                Daily Focus Target (min)
              </label>
              <input
                id="set-target"
                type="number"
                min={10}
                max={720}
                value={settings.dailyTargetMinutes}
                onChange={(e) => updateSetting({ dailyTargetMinutes: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-border/50">
            <label className="flex items-center justify-between p-3 rounded-xl border border-border/60 bg-muted/20 cursor-pointer">
              <span className="text-xs font-semibold text-foreground">Auto-Start Break</span>
              <input
                type="checkbox"
                checked={settings.autoStartBreak}
                onChange={(e) => updateSetting({ autoStartBreak: e.target.checked })}
                className="accent-primary w-4 h-4"
              />
            </label>
            <label className="flex items-center justify-between p-3 rounded-xl border border-border/60 bg-muted/20 cursor-pointer">
              <span className="text-xs font-semibold text-foreground">Auto-Start Focus Session</span>
              <input
                type="checkbox"
                checked={settings.autoStartFocus}
                onChange={(e) => updateSetting({ autoStartFocus: e.target.checked })}
                className="accent-primary w-4 h-4"
              />
            </label>
            <label className="flex items-center justify-between p-3 rounded-xl border border-border/60 bg-muted/20 cursor-pointer">
              <span className="text-xs font-semibold text-foreground">Timer Completion Chime</span>
              <input
                type="checkbox"
                checked={settings.timerSoundEnabled}
                onChange={(e) => updateSetting({ timerSoundEnabled: e.target.checked })}
                className="accent-primary w-4 h-4"
              />
            </label>
            <div className="flex items-center justify-between p-3 rounded-xl border border-border/60 bg-muted/20">
              <div>
                <div className="text-xs font-semibold text-foreground">Browser Notifications</div>
                <div className="text-[11px] text-muted-foreground">Status: {notifPermission}</div>
              </div>
              <Button variant="outline" size="sm" onClick={handleRequestNotifications} className="gap-1.5">
                <Bell className="w-3.5 h-3.5" />
                {notifPermission === 'granted' ? 'Enabled' : 'Enable'}
              </Button>
            </div>
          </div>
        </Card>
      )}
      {/* Set Custom Duration Modal */}
      {showCustomModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="custom-duration-title"
        >
          <Card className="w-full max-w-md p-6 bg-card border-border/70 shadow-2xl text-center space-y-5">
            <h2 id="custom-duration-title" className="text-xl font-bold text-foreground">
              Set Custom Duration
            </h2>

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <div className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
                  Hours
                </div>
                <div className="flex items-center justify-between px-2.5 py-2.5 rounded-xl border border-border bg-background">
                  <span className="text-xs text-muted-foreground">hr</span>
                  <input
                    aria-label="Custom hours"
                    type="number"
                    min={0}
                    max={12}
                    value={String(customHours).padStart(2, '0')}
                    onChange={(e) => setCustomHours(Math.max(0, Math.min(12, Number(e.target.value) || 0)))}
                    className="w-12 text-center text-xl font-bold bg-transparent text-foreground focus:outline-none"
                  />
                </div>
                <div className="text-xs text-muted-foreground">Hours</div>
              </div>

              <div className="space-y-1.5">
                <div className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
                  Minutes
                </div>
                <div className="flex items-center justify-between px-2.5 py-2.5 rounded-xl border border-border bg-background">
                  <span className="text-xs text-muted-foreground">min</span>
                  <input
                    aria-label="Custom minutes"
                    type="number"
                    min={0}
                    max={59}
                    value={String(customMinutes).padStart(2, '0')}
                    onChange={(e) => setCustomMinutes(Math.max(0, Math.min(59, Number(e.target.value) || 0)))}
                    className="w-12 text-center text-xl font-bold bg-transparent text-foreground focus:outline-none"
                  />
                </div>
                <div className="text-xs text-muted-foreground">Minutes</div>
              </div>

              <div className="space-y-1.5">
                <div className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
                  Seconds
                </div>
                <div className="flex items-center justify-between px-2.5 py-2.5 rounded-xl border border-border bg-background">
                  <span className="text-xs text-muted-foreground">sec</span>
                  <input
                    aria-label="Custom seconds"
                    type="number"
                    min={0}
                    max={59}
                    value={String(customSeconds).padStart(2, '0')}
                    onChange={(e) => setCustomSeconds(Math.max(0, Math.min(59, Number(e.target.value) || 0)))}
                    className="w-12 text-center text-xl font-bold bg-transparent text-foreground focus:outline-none"
                  />
                </div>
                <div className="text-xs text-muted-foreground">Seconds</div>
              </div>
            </div>

            <div className="flex items-center justify-center gap-4 pt-2">
              <button
                type="button"
                onClick={handleStartCustomDuration}
                className="px-6 py-2.5 rounded-full text-xs font-bold uppercase tracking-wider bg-gradient-to-r from-[#d8b477] to-[#b88946] text-[#172018] shadow-md hover:brightness-105 transition-all"
              >
                Start Focus
              </button>
              <button
                type="button"
                onClick={() => setShowCustomModal(false)}
                className="px-4 py-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground hover:text-foreground transition-colors"
              >
                Cancel
              </button>
            </div>
          </Card>
        </div>
      )}
    </div>
  )
}
