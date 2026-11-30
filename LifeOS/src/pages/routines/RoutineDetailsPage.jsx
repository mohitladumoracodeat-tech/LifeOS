import { useState, useEffect, useCallback } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import {
  ArrowLeft,
  Play,
  RotateCw,
  CheckCircle2,
  Circle,
  Pause,
  Copy,
  Trash2,
  Edit,
  History,
  Flame,
  Calendar,
  Clock,
  Layers,
  Sparkles,
} from 'lucide-react'
import Card from '../../components/ui/Card'
import Button from '../../components/ui/Button'
import Badge from '../../components/ui/Badge'
import ProgressBar from '../../components/ui/ProgressBar'
import { LoadingState } from '../../components/ui/LoadingState'
import RoutineFormModal from '../../modules/routines/components/RoutineFormModal'
import { routineService } from '../../services/routineService'
import {
  getRoutineIconComponent,
  getRoutineColorClasses,
  getStatusBadgeProps,
  formatSecondsToTime,
  calculateRoutineStreak,
  formatNextOccurrence,
} from '../../modules/routines/routineUtils'
import { alertConfirm, alertSuccess, alertError } from '../../utils/alert'

export default function RoutineDetailsPage() {
  const { id } = useParams()
  const navigate = useNavigate()

  const [routine, setRoutine] = useState(null)
  const [loading, setLoading] = useState(true)
  const [isEditModalOpen, setIsEditModalOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const loadRoutine = useCallback(async () => {
    try {
      setLoading(true)
      const data = await routineService.getRoutineById(id)
      setRoutine(data)
    } catch (err) {
      alertError({ text: err.message })
      navigate('/routines')
    } finally {
      setLoading(false)
    }
  }, [id, navigate])

  useEffect(() => {
    loadRoutine()
    window.addEventListener('lifeos-routines-changed', loadRoutine)
    return () => window.removeEventListener('lifeos-routines-changed', loadRoutine)
  }, [loadRoutine])

  if (loading || !routine) {
    return <LoadingState message="Accessing Routine Telemetry..." subtext="Synchronizing execution records and schedule" />
  }

  const IconComponent = getRoutineIconComponent(routine.icon)
  const colorClasses = getRoutineColorClasses(routine.color)
  const statusProps = getStatusBadgeProps(routine.status)

  const steps = routine.steps || []
  const totalSteps = steps.length
  const completedSteps = steps.filter((s) => s.completed).length
  const progressPct = totalSteps > 0 ? Math.round((completedSteps / totalSteps) * 100) : 0
  const isCompleted = routine.status === 'Completed' || (completedSteps === totalSteps && totalSteps > 0)
  const isPaused = routine.status === 'Paused'

  const streak = calculateRoutineStreak(routine)
  const nextOccurrence = formatNextOccurrence(routine)

  const handleToggleComplete = async () => {
    try {
      const updated = await routineService.toggleCompleteRoutine(routine.id)
      setRoutine(updated)
      if (updated.status === 'Completed') {
        alertSuccess({ title: 'Routine Completed! ⚡', text: 'All sequence steps completed.' })
      } else {
        alertSuccess({ title: 'Status Reset', text: 'Routine marked incomplete.' })
      }
    } catch (err) {
      alertError({ text: err.message })
    }
  }

  const handleToggleStep = async (stepId) => {
    const updatedSteps = steps.map((s) => (s.id === stepId ? { ...s, completed: !s.completed } : s))
    try {
      const updated = await routineService.updateRoutine(routine.id, { steps: updatedSteps })
      setRoutine(updated)
    } catch (err) {
      alertError({ text: err.message })
    }
  }

  const handleReset = async () => {
    try {
      const updated = await routineService.resetRoutineSteps(routine.id)
      setRoutine(updated)
      alertSuccess({ title: 'Protocol Reset', text: 'Step sequence reset to beginning.', timer: 1200 })
    } catch (err) {
      alertError({ text: err.message })
    }
  }

  const handleTogglePause = async () => {
    try {
      const updated = await routineService.togglePauseRoutine(routine.id)
      setRoutine(updated)
      alertSuccess({
        title: updated.status === 'Paused' ? 'Routine Paused' : 'Routine Resumed',
        timer: 1200,
      })
    } catch (err) {
      alertError({ text: err.message })
    }
  }

  const handleDuplicate = async () => {
    try {
      const dup = await routineService.duplicateRoutine(routine.id)
      alertSuccess({ title: 'Routine Cloned!', text: `Created ${dup.name}` })
      navigate(`/routines/${dup.id}`)
    } catch (err) {
      alertError({ text: err.message })
    }
  }

  const handleDelete = async () => {
    const res = await alertConfirm({
      title: 'Delete Routine Protocol?',
      text: `Are you sure you want to permanently delete "${routine.name}"?`,
      confirmText: 'Yes, delete',
      cancelText: 'Cancel',
      icon: 'warning',
    })

    if (res.isConfirmed) {
      try {
        await routineService.deleteRoutine(routine.id)
        alertSuccess({ title: 'Deleted', text: 'Routine removed.' })
        navigate('/routines')
      } catch (err) {
        alertError({ text: err.message })
      }
    }
  }

  const handleEditSubmit = async (formData) => {
    try {
      setIsSubmitting(true)
      const updated = await routineService.updateRoutine(routine.id, formData)
      setRoutine(updated)
      setIsEditModalOpen(false)
      alertSuccess({ title: 'Routine Updated', text: 'Protocol telemetry updated.' })
    } catch (err) {
      alertError({ text: err.message })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Top Breadcrumb & Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-stone-200/80 dark:border-forest-700/60">
        <div className="flex items-center gap-3">
          <Link
            to="/routines"
            className="p-2 rounded-xl text-stone-500 hover:text-forest-900 dark:hover:text-ivory-100 hover:bg-stone-100 dark:hover:bg-forest-800/60 transition"
            title="Back to Routines"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div className="flex items-center gap-3">
            <div
              className={`w-12 h-12 rounded-2xl flex items-center justify-center border ${colorClasses.bg} ${colorClasses.text} ${colorClasses.border} shadow-xs`}
            >
              <IconComponent className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="text-xl sm:text-2xl font-black text-forest-900 dark:text-ivory-100 tracking-tight">
                  {routine.name}
                </h1>
                <Badge variant={statusProps.variant} dot={statusProps.dot} glow={statusProps.glow} size="sm">
                  {statusProps.label}
                </Badge>
              </div>
              <p className="text-xs text-forest-700/70 dark:text-ivory-200/70 mt-0.5">
                {routine.category} • {routine.period} • {routine.frequency || 'Daily'} • Scheduled {routine.scheduledTime}
              </p>
            </div>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2 flex-wrap">
          <Button
            variant={isCompleted ? 'secondary' : 'primary'}
            icon={isCompleted ? RotateCw : CheckCircle2}
            onClick={handleToggleComplete}
          >
            {isCompleted ? 'Mark Incomplete' : 'Complete Routine'}
          </Button>

          <Button
            variant="secondary"
            icon={Play}
            onClick={() => navigate(`/routines/${routine.id}/execute`)}
          >
            Execution Player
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
            title="Clone routine"
          >
            Duplicate
          </Button>

          <Button
            variant="secondary"
            icon={isPaused ? Play : Pause}
            onClick={handleTogglePause}
            title={isPaused ? 'Resume routine' : 'Pause routine'}
          >
            {isPaused ? 'Resume' : 'Pause'}
          </Button>

          <Button
            variant="ghost"
            icon={Trash2}
            className="text-rose-500 hover:bg-rose-500/10"
            onClick={handleDelete}
            title="Delete routine"
          />
        </div>
      </div>

      {/* Main Grid: Details & Steps */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Progress & Ordered Steps Roadmap */}
        <div className="lg:col-span-2 space-y-6">
          {/* Progress Card */}
          <Card className="p-6 space-y-4 bg-white dark:bg-[#1a2824] border-stone-200/80 dark:border-forest-700/60">
            <div className="flex items-center justify-between text-xs font-mono font-semibold">
              <span className="text-forest-700/80 dark:text-ivory-300/80 flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-sage-600 dark:text-sage-400" />
                <span>Sequence Completion: {completedSteps} / {totalSteps} Steps</span>
              </span>
              <span className="text-sage-600 dark:text-sage-400 font-bold">{progressPct}%</span>
            </div>

            <ProgressBar value={progressPct} color={isCompleted ? 'sage' : colorClasses.progress} size="md" />

            <div className="flex items-center justify-between pt-2 text-xs">
              <span className="text-stone-500 dark:text-ivory-300/60 font-mono">
                Duration: {routine.durationMinutes || 30} mins
              </span>
              <Button
                size="xs"
                variant="ghost"
                icon={RotateCw}
                onClick={handleReset}
              >
                Reset Step Progress
              </Button>
            </div>
          </Card>

          {/* Ordered Protocol Steps */}
          <Card className="p-6 space-y-4 bg-white dark:bg-[#1a2824] border-stone-200/80 dark:border-forest-700/60">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-forest-900 dark:text-ivory-100">
                  Protocol Steps Checklist
                </h3>
                <p className="text-xs text-forest-700/70 dark:text-ivory-300/70">
                  Click any checkbox to record step progress directly.
                </p>
              </div>
              <span className="text-xs font-mono px-2.5 py-1 rounded-lg bg-stone-100 dark:bg-forest-800/80 text-forest-800 dark:text-ivory-200 border border-stone-200 dark:border-forest-700/60">
                {steps.length} Steps
              </span>
            </div>

            <div className="space-y-3">
              {steps.map((step, idx) => (
                <div
                  key={step.id || idx}
                  className={`p-4 rounded-xl border transition-all flex items-start gap-3.5 ${
                    step.completed
                      ? 'border-sage-500/30 bg-sage-500/10 dark:bg-sage-500/15'
                      : 'border-stone-200/80 dark:border-forest-700/60 bg-stone-50/50 dark:bg-forest-900/40 hover:border-sage-500/30'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleToggleStep(step.id)}
                    className="mt-0.5 shrink-0 transition"
                    title={step.completed ? 'Mark incomplete' : 'Mark completed'}
                    aria-label={`Toggle step ${step.title}`}
                  >
                    {step.completed ? (
                      <CheckCircle2 className="w-5 h-5 text-sage-600 dark:text-sage-400" />
                    ) : (
                      <div className="w-5 h-5 rounded-full border-2 border-stone-300 dark:border-forest-600 flex items-center justify-center font-mono text-[10px] text-stone-400 hover:border-sage-500 transition">
                        {idx + 1}
                      </div>
                    )}
                  </button>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h4
                        className={`text-sm font-semibold truncate ${
                          step.completed
                            ? 'line-through text-stone-400 dark:text-ivory-300/40'
                            : 'text-forest-900 dark:text-ivory-100'
                        }`}
                      >
                        {step.title}
                      </h4>
                      <span className="text-xs font-mono text-stone-400 shrink-0">
                        {step.durationMinutes}m
                      </span>
                    </div>
                    {step.description && (
                      <p className="text-xs text-forest-700/70 dark:text-ivory-300/70 mt-1 leading-relaxed">
                        {step.description}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </Card>

          {/* Execution History */}
          <Card className="p-6 space-y-4 bg-white dark:bg-[#1a2824] border-stone-200/80 dark:border-forest-700/60">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-forest-900 dark:text-ivory-100 flex items-center gap-2">
                  <History className="w-4 h-4 text-sage-600 dark:text-sage-400" />
                  <span>Execution Session History</span>
                </h3>
                <p className="text-xs text-forest-700/70 dark:text-ivory-300/70">
                  Telemetry logs and sessions recorded for this protocol.
                </p>
              </div>
              <span className="text-xs font-mono text-stone-400">
                {routine.executionHistory?.length || 0} Runs Logged
              </span>
            </div>

            {(!routine.executionHistory || routine.executionHistory.length === 0) ? (
              <div className="p-6 rounded-xl bg-stone-50 dark:bg-forest-900/40 border border-dashed border-stone-200 dark:border-forest-700/60 text-center text-xs text-stone-400 dark:text-ivory-300/50">
                No execution sessions recorded yet. Launch the Execution Player or mark the routine complete to start logging history.
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[320px] overflow-y-auto pr-1">
                {routine.executionHistory.map((session, i) => (
                  <div
                    key={session.id || i}
                    className="p-3.5 rounded-xl bg-stone-50/70 dark:bg-forest-900/50 border border-stone-200/80 dark:border-forest-700/60 flex items-center justify-between gap-4 text-xs"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-forest-900 dark:text-ivory-100">
                          {new Date(session.executedAt).toLocaleDateString('en-US', {
                            weekday: 'short',
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                        <Badge
                          variant={session.status === 'Completed' ? 'success' : 'warning'}
                          size="sm"
                        >
                          {session.status}
                        </Badge>
                      </div>
                      {session.notes && (
                        <p className="text-[11px] text-forest-700/70 dark:text-ivory-300/70 italic">
                          "{session.notes}"
                        </p>
                      )}
                    </div>

                    <div className="text-right shrink-0 font-mono text-xs text-stone-500">
                      <p className="font-bold text-sage-600 dark:text-sage-400">
                        {formatSecondsToTime(session.durationSeconds)}
                      </p>
                      <p className="text-[10px] text-stone-400">
                        {session.stepsCompleted}/{session.totalSteps} steps
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        {/* Right Column: Metadata & Protocol Blueprint */}
        <div className="space-y-6">
          <Card className="p-6 space-y-4 bg-white dark:bg-[#1a2824] border-stone-200/80 dark:border-forest-700/60">
            <h3 className="text-sm font-bold text-forest-900 dark:text-ivory-100 uppercase tracking-wider text-[11px] text-stone-400">
              Protocol Blueprint
            </h3>

            {routine.description && (
              <div className="space-y-1">
                <span className="text-xs font-semibold text-forest-800 dark:text-ivory-200">
                  Objective
                </span>
                <p className="text-xs text-forest-700/80 dark:text-ivory-300/80 leading-relaxed">
                  {routine.description}
                </p>
              </div>
            )}

            <div className="space-y-3 pt-2 border-t border-stone-100 dark:border-forest-700/60 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-stone-400">Circadian Period</span>
                <span className="font-semibold text-forest-900 dark:text-ivory-100">
                  {routine.period}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-stone-400">Frequency</span>
                <span className="font-semibold text-forest-900 dark:text-ivory-100">
                  {routine.frequency || 'Daily'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-stone-400">Scheduled Trigger</span>
                <span className="font-mono font-semibold text-forest-900 dark:text-ivory-100">
                  {routine.scheduledTime}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-stone-400">Next Occurrence</span>
                <span className="font-mono text-sage-600 dark:text-sage-400 font-semibold">
                  {nextOccurrence}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-stone-400">Total Duration</span>
                <span className="font-mono font-semibold text-sage-600 dark:text-sage-400">
                  {routine.duration || `${routine.durationMinutes || 30}m`}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-stone-400">Category</span>
                <span className="font-semibold text-forest-900 dark:text-ivory-100">
                  {routine.category}
                </span>
              </div>
              {streak > 0 && (
                <div className="flex items-center justify-between">
                  <span className="text-stone-400">Current Streak</span>
                  <span className="font-mono font-bold text-terracotta-600 dark:text-terracotta-400 flex items-center gap-1">
                    <Flame className="w-3.5 h-3.5" /> {streak} days
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between">
                <span className="text-stone-400">Start Date</span>
                <span className="font-mono text-stone-500 dark:text-ivory-300/60">
                  {routine.startDate || 'Immediate'}
                </span>
              </div>
              {routine.endDate && (
                <div className="flex items-center justify-between">
                  <span className="text-stone-400">End Date</span>
                  <span className="font-mono text-stone-500 dark:text-ivory-300/60">
                    {routine.endDate}
                  </span>
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-stone-100 dark:border-forest-700/60">
              <Button
                variant="primary"
                size="md"
                className="w-full"
                icon={Play}
                onClick={() => navigate(`/routines/${routine.id}/execute`)}
              >
                Launch Execution Mode
              </Button>
            </div>
          </Card>
        </div>
      </div>

      {/* Edit Form Modal */}
      <RoutineFormModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        onSubmit={handleEditSubmit}
        initialData={routine}
        isSubmitting={isSubmitting}
      />
    </div>
  )
}
