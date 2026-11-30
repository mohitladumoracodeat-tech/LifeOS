import { useState, useEffect, useCallback } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import {
  ArrowLeft,
  Flame,
  Check,
  Plus,
  Minus,
  Sparkles,
  Edit,
  Copy,
  Trash2,
  Pause,
  Play,
  FileText,
  TrendingUp,
  Target,
  Archive,
  RotateCcw,
} from 'lucide-react'
import Card from '../../components/ui/Card'
import Button from '../../components/ui/Button'
import Badge from '../../components/ui/Badge'
import ProgressBar from '../../components/ui/ProgressBar'
import { LoadingState } from '../../components/ui/LoadingState'
import HabitCalendarView from '../../modules/habits/components/HabitCalendarView'
import HabitFormModal from '../../modules/habits/components/HabitFormModal'
import HabitLogModal from '../../modules/habits/components/HabitLogModal'
import { habitService, getLocalDateString } from '../../services/habitService'
import {
  getHabitIconComponent,
  getHabitColorClasses,
} from '../../modules/habits/habitUtils'
import { alertConfirm, alertSuccess, alertError } from '../../utils/alert'

export default function HabitDetailsPage() {
  const { id } = useParams()
  const navigate = useNavigate()

  const [habit, setHabit] = useState(null)
  const [loading, setLoading] = useState(true)
  const [isEditModalOpen, setIsEditModalOpen] = useState(false)
  const [isLogModalOpen, setIsLogModalOpen] = useState(false)
  const [selectedLogDate, setSelectedLogDate] = useState(getLocalDateString())
  const [newNoteText, setNewNoteText] = useState('')
  const [isSubmittingNote, setIsSubmittingNote] = useState(false)

  const loadHabit = useCallback(async () => {
    try {
      setLoading(true)
      const data = await habitService.getHabitById(id)
      setHabit(data)
    } catch (err) {
      alertError({ text: err.message })
      navigate('/habits')
    } finally {
      setLoading(false)
    }
  }, [id, navigate])

  useEffect(() => {
    loadHabit()
    window.addEventListener('lifeos-habits-changed', loadHabit)
    return () => window.removeEventListener('lifeos-habits-changed', loadHabit)
  }, [loadHabit])

  if (loading || !habit) {
    return <LoadingState message="Accessing Habit Matrix Telemetry..." />
  }

  const IconComponent = getHabitIconComponent(habit.icon)
  const colorClasses = getHabitColorClasses(habit.color)

  const targetVal = habit.targetValue || 1
  const currentVal = habit.currentValueToday || (habit.completedToday ? targetVal : 0)
  const isCompleted = habit.completedToday || currentVal >= targetVal
  const isPaused = Boolean(habit.isPaused)
  const isArchived = Boolean(habit.isArchived)
  const progressPct = targetVal > 0 ? Math.min(100, Math.round((currentVal / targetVal) * 100)) : 0

  const handleToggleToday = async () => {
    try {
      const updated = await habitService.toggleHabitToday(habit.id)
      setHabit(updated)
      alertSuccess({
        title: updated.completedToday ? 'Habit Recorded! 🔥' : 'Habit Reset',
        timer: 1200,
      })
    } catch (err) {
      alertError({ text: err.message })
    }
  }

  const handleLogProgress = async (delta) => {
    try {
      const updated = await habitService.logHabitProgress(habit.id, undefined, delta, false)
      setHabit(updated)
    } catch (err) {
      alertError({ text: err.message })
    }
  }

  const handleTogglePause = async () => {
    try {
      const updated = await habitService.togglePauseHabit(habit.id)
      setHabit(updated)
      alertSuccess({
        title: updated.isPaused ? 'Habit Paused' : 'Habit Resumed',
        timer: 1200,
      })
    } catch (err) {
      alertError({ text: err.message })
    }
  }

  const handleToggleArchive = async () => {
    try {
      const updated = await habitService.toggleArchiveHabit(habit.id)
      setHabit(updated)
      alertSuccess({
        title: updated.isArchived ? 'Habit Archived' : 'Habit Restored',
        text: updated.isArchived
          ? 'Moved to archived patterns. Historical completions and streak preserved.'
          : 'Habit restored to your active matrix.',
        timer: 1500,
      })
    } catch (err) {
      alertError({ text: err.message })
    }
  }

  const handleDuplicate = async () => {
    try {
      const dup = await habitService.duplicateHabit(habit.id)
      alertSuccess({ title: 'Habit Cloned!', text: `Created ${dup.name}` })
      navigate(`/habits/${dup.id}`)
    } catch (err) {
      alertError({ text: err.message })
    }
  }

  const handleDelete = async () => {
    const res = await alertConfirm({
      title: 'Delete Habit Pattern?',
      text: `Are you sure you want to permanently delete "${habit.name}"?`,
      confirmText: 'Yes, delete',
      cancelText: 'Cancel',
      icon: 'warning',
    })

    if (res.isConfirmed) {
      try {
        await habitService.deleteHabit(habit.id)
        alertSuccess({ title: 'Deleted', text: 'Habit removed.' })
        navigate('/habits')
      } catch (err) {
        alertError({ text: err.message })
      }
    }
  }

  const handleEditSubmit = async (formData) => {
    try {
      const updated = await habitService.updateHabit(habit.id, formData)
      setHabit(updated)
      setIsEditModalOpen(false)
      alertSuccess({ title: 'Habit Updated', text: 'Telemetry parameters saved.' })
    } catch (err) {
      alertError({ text: err.message })
    }
  }

  const handleDayClick = (day) => {
    setSelectedLogDate(day.dateStr)
    setIsLogModalOpen(true)
  }

  const handleLogModalSubmit = async (habitId, dateStr, value, isAbsolute, note) => {
    const updated = await habitService.logHabitProgress(habitId, dateStr, value, isAbsolute, note)
    setHabit(updated)
    alertSuccess({ title: 'Progress Logged!', text: 'Historical telemetry updated.', timer: 1500 })
  }

  const handleAddNote = async (e) => {
    e.preventDefault()
    if (!newNoteText.trim()) return

    try {
      setIsSubmittingNote(true)
      const updated = await habitService.addHabitNote(habit.id, newNoteText.trim())
      setHabit(updated)
      setNewNoteText('')
      alertSuccess({ title: 'Note Logged', text: 'Behavioral reflection attached.' })
    } catch (err) {
      alertError({ text: err.message })
    } finally {
      setIsSubmittingNote(false)
    }
  }

  const handleDeleteNote = async (noteId) => {
    try {
      const updated = await habitService.deleteHabitNote(habit.id, noteId)
      setHabit(updated)
    } catch (err) {
      alertError({ text: err.message })
    }
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Top Header & Breadcrumbs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-slate-200/80 dark:border-white/10">
        <div className="flex items-center gap-3">
          <Link
            to="/habits"
            className="p-2 rounded-xl text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-dark-surface transition"
            title="Back to Habits"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div className="flex items-center gap-3">
            <div
              className={`w-12 h-12 rounded-2xl flex items-center justify-center border ${colorClasses.bg} ${colorClasses.text} ${colorClasses.border} shadow-xs`}
            >
              {IconComponent ? (
                <IconComponent className="w-6 h-6" />
              ) : (
                <span className="text-2xl">{habit.icon || '✨'}</span>
              )}
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-dark-text-primary tracking-tight">
                  {habit.name}
                </h1>
                {isPaused && (
                  <Badge variant="warning" size="sm">
                    Paused
                  </Badge>
                )}
                {isArchived && (
                  <Badge variant="default" size="sm" className="bg-forest-500/10 text-forest-600 dark:text-forest-400 border border-forest-500/20">
                    Archived
                  </Badge>
                )}
              </div>
              <p className="text-xs text-slate-500 dark:text-dark-text-muted mt-0.5">
                {habit.category} • {habit.frequency} Target • Goal: {habit.target}
              </p>
            </div>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2 flex-wrap">
          <Button
            variant={isCompleted ? 'secondary' : 'primary'}
            icon={isCompleted ? Check : Flame}
            disabled={isPaused || isArchived}
            onClick={handleToggleToday}
          >
            {isCompleted ? 'Completed Today! 🔥' : 'Mark as Done Today'}
          </Button>

          <Button
            variant="secondary"
            icon={Edit}
            onClick={() => setIsEditModalOpen(true)}
          >
            Edit
          </Button>

          <Button
            variant="secondary"
            icon={Copy}
            onClick={handleDuplicate}
            title="Duplicate Habit"
          >
            Duplicate
          </Button>

          <Button
            variant="secondary"
            icon={isArchived ? RotateCcw : Archive}
            onClick={handleToggleArchive}
            title={isArchived ? 'Restore habit pattern' : 'Archive habit pattern'}
          >
            {isArchived ? 'Restore' : 'Archive'}
          </Button>

          <Button
            variant="secondary"
            icon={isPaused ? Play : Pause}
            onClick={handleTogglePause}
            title={isPaused ? 'Resume habit' : 'Pause habit'}
          >
            {isPaused ? 'Resume' : 'Pause'}
          </Button>

          <Button
            variant="ghost"
            icon={Trash2}
            className="text-rose-500 hover:bg-rose-500/10"
            onClick={handleDelete}
            title="Delete habit"
          />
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
              {habit.streak || 0} days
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
              {habit.longestStreak || habit.streak || 0} days
            </span>
          </div>
        </Card>

        <Card className="p-4 flex items-center gap-3.5 border-forest-500/10 dark:border-dark-border">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-forest-500/10 text-forest-500 dark:text-forest-400 border border-forest-500/20 shrink-0">
            <Target className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <span className="text-[11px] font-semibold text-forest-500/60 dark:text-dark-text-muted uppercase tracking-wider block truncate">
              Target Quota
            </span>
            <span className="text-xl sm:text-2xl font-bold font-mono text-forest-500 dark:text-dark-text-primary">
              {targetVal} {habit.unit}
            </span>
          </div>
        </Card>

        <Card className="p-4 flex items-center gap-3.5 border-forest-500/10 dark:border-dark-border">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-sage-500/15 text-sage-600 dark:text-sage-400 border border-sage-500/20 shrink-0">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <span className="text-[11px] font-semibold text-forest-500/60 dark:text-dark-text-muted uppercase tracking-wider block truncate">
              Total History
            </span>
            <span className="text-xl sm:text-2xl font-bold font-mono text-sage-600 dark:text-sage-400">
              {Object.keys(habit.history || {}).filter((k) => habit.history[k]?.completed).length} completions
            </span>
          </div>
        </Card>
      </div>

      {/* Today's Stepper & Quantitative Logger */}
      <Card className="p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-dark-text-primary">
              Today's Logging Vector
            </h3>
            <p className="text-xs text-slate-500 dark:text-dark-text-muted mt-0.5">
              Target: {targetVal} {habit.unit} per day
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="secondary"
              icon={Minus}
              disabled={currentVal <= 0 || isPaused}
              onClick={() => handleLogProgress(-1)}
              aria-label="Decrease today count"
            />
            <span className="font-mono text-lg font-bold min-w-[60px] text-center text-slate-900 dark:text-white">
              {currentVal} / {targetVal}
            </span>
            <Button
              size="sm"
              variant="secondary"
              icon={Plus}
              disabled={isPaused}
              onClick={() => handleLogProgress(1)}
              aria-label="Increase today count"
            />
            <Button
              size="sm"
              variant="ghost"
              className="text-xs"
              onClick={() => {
                setSelectedLogDate(getLocalDateString())
                setIsLogModalOpen(true)
              }}
            >
              Custom Value
            </Button>
          </div>
        </div>

        <ProgressBar value={progressPct} color={isCompleted ? 'emerald' : colorClasses.progress} size="md" />
      </Card>

      {/* Calendar Consistency Heatmap */}
      <HabitCalendarView habit={habit} onDayClick={handleDayClick} />

      {/* Notes & Behavioral Reflections */}
      <Card className="p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-dark-text-primary flex items-center gap-2">
              <FileText className="w-4 h-4 text-brand-500" />
              <span>Behavioral Notes & Qualitative Reflections</span>
            </h3>
            <p className="text-xs text-slate-500">
              Document cues, friction points, physiological observations, and mental state.
            </p>
          </div>
          <span className="text-xs font-mono text-slate-400">
            {habit.notes?.length || 0} Notes Logged
          </span>
        </div>

        {/* Add Note Form */}
        <form onSubmit={handleAddNote} className="space-y-3">
          <textarea
            value={newNoteText}
            onChange={(e) => setNewNoteText(e.target.value)}
            placeholder="Record insights or observations about this habit..."
            rows={2}
            className="w-full px-3.5 py-2.5 text-xs rounded-xl bg-slate-50 dark:bg-dark-surface border border-slate-200/80 dark:border-dark-border text-slate-900 dark:text-dark-text-primary focus:outline-none focus:ring-2 focus:ring-brand-500/30"
          />
          <div className="flex justify-end">
            <Button
              type="submit"
              size="sm"
              variant="primary"
              isLoading={isSubmittingNote}
              disabled={!newNoteText.trim()}
              icon={Plus}
            >
              Attach Note
            </Button>
          </div>
        </form>

        {/* Notes List */}
        <div className="space-y-2.5 pt-2">
          {(!habit.notes || habit.notes.length === 0) ? (
            <p className="text-xs text-slate-400 text-center py-4 italic">
              No behavioral notes recorded yet.
            </p>
          ) : (
            habit.notes.map((note) => (
              <div
                key={note.id}
                className="p-3.5 rounded-xl bg-slate-50/70 dark:bg-dark-surface/60 border border-slate-200/80 dark:border-dark-border flex items-start justify-between gap-3 text-xs"
              >
                <div className="space-y-1">
                  <span className="font-mono text-[11px] font-semibold text-brand-500">
                    {note.date || new Date(note.createdAt).toLocaleDateString()}
                  </span>
                  <p className="text-slate-800 dark:text-dark-text-secondary leading-relaxed">
                    {note.text}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteNote(note.id)}
                  className="p-1 text-slate-400 hover:text-rose-500 transition shrink-0"
                  title="Delete Note"
                  aria-label="Delete Note"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      </Card>

      {/* Edit Form Modal */}
      <HabitFormModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        onSubmit={handleEditSubmit}
        initialData={habit}
      />

      {/* Log Modal */}
      <HabitLogModal
        isOpen={isLogModalOpen}
        onClose={() => setIsLogModalOpen(false)}
        habit={habit}
        initialDate={selectedLogDate}
        onSubmit={handleLogModalSubmit}
      />
    </div>
  )
}
