import { useState, useEffect, useCallback } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import {
  ArrowLeft,
  Play,
  RotateCw,
  CheckCircle2,
  Pause,
  Copy,
  Trash2,
  Edit,
  History,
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
    return <LoadingState message="Accessing Protocol Telemetry..." />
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-slate-200/80 dark:border-white/10">
        <div className="flex items-center gap-3">
          <Link
            to="/routines"
            className="p-2 rounded-xl text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-dark-surface transition"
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
                <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-dark-text-primary tracking-tight">
                  {routine.name}
                </h1>
                <Badge variant={statusProps.variant} dot={statusProps.dot} glow={statusProps.glow} size="sm">
                  {statusProps.label}
                </Badge>
              </div>
              <p className="text-xs text-slate-500 dark:text-dark-text-muted mt-0.5">
                {routine.category} • {routine.period} Protocol • Scheduled {routine.scheduledTime}
              </p>
            </div>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2 flex-wrap">
          <Button
            variant="primary"
            icon={Play}
            onClick={() => navigate(`/routines/${routine.id}/execute`)}
          >
            Execute Protocol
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
          <Card className="p-6 space-y-4">
            <div className="flex items-center justify-between text-xs font-mono font-semibold">
              <span className="text-slate-500">
                Current Sequence Completion: {completedSteps} / {totalSteps} Steps
              </span>
              <span className="text-brand-500 font-bold">{progressPct}%</span>
            </div>

            <ProgressBar value={progressPct} color={isCompleted ? 'emerald' : colorClasses.progress} size="md" />

            <div className="flex items-center justify-between pt-2 text-xs">
              <span className="text-slate-400">
                Target Allocation: {routine.durationMinutes || 30} mins
              </span>
              <Button
                size="xs"
                variant="ghost"
                icon={RotateCw}
                onClick={handleReset}
              >
                Reset Progress
              </Button>
            </div>
          </Card>

          {/* Ordered Protocol Steps */}
          <Card className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-dark-text-primary">
                  Protocol Steps Breakdown
                </h3>
                <p className="text-xs text-slate-500">
                  Sequential phases designed for minimal cognitive friction.
                </p>
              </div>
              <span className="text-xs font-mono px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-dark-surface text-slate-600 dark:text-dark-text-secondary border border-slate-200 dark:border-dark-border">
                {steps.length} Steps
              </span>
            </div>

            <div className="space-y-3">
              {steps.map((step, idx) => (
                <div
                  key={step.id || idx}
                  className={`p-4 rounded-xl border transition-all flex items-start gap-3.5 ${
                    step.completed
                      ? 'border-emerald-500/30 bg-emerald-500/5 dark:bg-emerald-500/10'
                      : 'border-slate-200/80 dark:border-dark-border bg-white dark:bg-dark-surface/60 hover:border-brand-500/30'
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
                      <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                    ) : (
                      <div className="w-5 h-5 rounded-full border-2 border-slate-300 dark:border-dark-border flex items-center justify-center font-mono text-[10px] text-slate-400 hover:border-brand-500 transition">
                        {idx + 1}
                      </div>
                    )}
                  </button>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h4
                        className={`text-sm font-semibold truncate ${
                          step.completed
                            ? 'line-through text-slate-400 dark:text-dark-text-muted'
                            : 'text-slate-900 dark:text-dark-text-primary'
                        }`}
                      >
                        {step.title}
                      </h4>
                      <span className="text-xs font-mono text-slate-400 shrink-0">
                        {step.durationMinutes}m
                      </span>
                    </div>
                    {step.description && (
                      <p className="text-xs text-slate-500 dark:text-dark-text-muted mt-1 leading-relaxed">
                        {step.description}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </Card>

          {/* Execution History */}
          <Card className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-dark-text-primary flex items-center gap-2">
                  <History className="w-4 h-4 text-brand-500" />
                  <span>Execution Session History</span>
                </h3>
                <p className="text-xs text-slate-500">
                  Telemetry logs recorded by the execution player.
                </p>
              </div>
              <span className="text-xs font-mono text-slate-400">
                {routine.executionHistory?.length || 0} Runs Logged
              </span>
            </div>

            {(!routine.executionHistory || routine.executionHistory.length === 0) ? (
              <div className="p-6 rounded-xl bg-slate-50 dark:bg-dark-surface/40 border border-dashed border-slate-200 dark:border-dark-border text-center text-xs text-slate-400">
                No execution sessions recorded yet. Launch the Execution Player to start tracking duration and completion telemetry.
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[320px] overflow-y-auto pr-1">
                {routine.executionHistory.map((session, i) => (
                  <div
                    key={session.id || i}
                    className="p-3.5 rounded-xl bg-white dark:bg-dark-surface/80 border border-slate-200/80 dark:border-dark-border flex items-center justify-between gap-4 text-xs"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-900 dark:text-dark-text-primary">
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
                        <p className="text-[11px] text-slate-500 dark:text-dark-text-muted italic">
                          "{session.notes}"
                        </p>
                      )}
                    </div>

                    <div className="text-right shrink-0 font-mono text-xs text-slate-500">
                      <p className="font-bold text-brand-500">
                        {formatSecondsToTime(session.durationSeconds)}
                      </p>
                      <p className="text-[10px] text-slate-400">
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
          <Card className="p-6 space-y-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-dark-text-primary uppercase tracking-wider text-[11px] text-slate-400">
              Protocol Overview
            </h3>

            {routine.description && (
              <div className="space-y-1">
                <span className="text-xs font-semibold text-slate-700 dark:text-dark-text-secondary">
                  Objective
                </span>
                <p className="text-xs text-slate-600 dark:text-dark-text-muted leading-relaxed">
                  {routine.description}
                </p>
              </div>
            )}

            <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-dark-border/60 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Circadian Period</span>
                <span className="font-semibold text-slate-800 dark:text-dark-text-primary">
                  {routine.period}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Scheduled Trigger</span>
                <span className="font-mono font-semibold text-slate-800 dark:text-dark-text-primary">
                  {routine.scheduledTime}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Total Duration</span>
                <span className="font-mono font-semibold text-brand-500">
                  {routine.duration || `${routine.durationMinutes || 30}m`}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Category</span>
                <span className="font-semibold text-slate-800 dark:text-dark-text-primary">
                  {routine.category}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Start Date</span>
                <span className="font-mono text-slate-600 dark:text-dark-text-muted">
                  {routine.startDate || 'Immediate'}
                </span>
              </div>
              {routine.endDate && (
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">End Date</span>
                  <span className="font-mono text-slate-600 dark:text-dark-text-muted">
                    {routine.endDate}
                  </span>
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-slate-100 dark:border-dark-border/60">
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
