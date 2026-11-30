import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Play,
  Pause,
  SkipForward,
  CheckCircle2,
  X,
  Clock,
  Sparkles,
  ChevronRight,
} from 'lucide-react'
import Card from '../../../components/ui/Card'
import Button from '../../../components/ui/Button'
import ProgressBar from '../../../components/ui/ProgressBar'
import {
  getRoutineIconComponent,
  getRoutineColorClasses,
  formatSecondsToTime,
} from '../routineUtils'
import { routineService } from '../../../services/routineService'
import { alertConfirm, alertSuccess } from '../../../utils/alert'

export default function RoutineExecutionPlayer({ routine, onFinished }) {
  const navigate = useNavigate()
  const IconComponent = getRoutineIconComponent(routine.icon)
  const colorClasses = getRoutineColorClasses(routine.color)

  const steps = routine.steps && routine.steps.length > 0
    ? routine.steps
    : [
        { id: 'st-1', title: 'Preparation & Prime', durationMinutes: 5, description: '' },
        { id: 'st-2', title: 'Core Procedural Action', durationMinutes: 20, description: '' },
        { id: 'st-3', title: 'Debrief & Transition', durationMinutes: 5, description: '' },
      ]

  const [currentStepIndex, setCurrentStepIndex] = useState(0)
  const [isPlaying, setIsPlaying] = useState(true)
  const [totalElapsedSeconds, setTotalElapsedSeconds] = useState(0)
  const [stepSecondsRemaining, setStepSecondsRemaining] = useState(
    (steps[0]?.durationMinutes || 10) * 60
  )
  const [completedStepIds, setCompletedStepIds] = useState([])
  const [executionNotes, setExecutionNotes] = useState('')
  const [isCompletedState, setIsCompletedState] = useState(false)
  const [isSaving, setIsSaving] = useState(false)

  const currentStep = steps[currentStepIndex] || steps[0]
  const currentStepDuration = (currentStep.durationMinutes || 10) * 60
  const stepProgressPct = Math.min(
    100,
    Math.round(((currentStepDuration - stepSecondsRemaining) / currentStepDuration) * 100)
  )
  const totalRoutineProgressPct = Math.round(
    ((completedStepIds.length + (stepProgressPct / 100)) / steps.length) * 100
  )

  // Timer loop
  useEffect(() => {
    let interval = null
    if (isPlaying && !isCompletedState) {
      interval = setInterval(() => {
        setTotalElapsedSeconds((prev) => prev + 1)
        setStepSecondsRemaining((prev) => {
          if (prev <= 1) {
            return 0
          }
          return prev - 1
        })
      }, 1000)
    }
    return () => clearInterval(interval)
  }, [isPlaying, isCompletedState])

  // Reset step timer when moving to a new step
  const loadStepTimer = (stepIdx) => {
    const s = steps[stepIdx]
    setStepSecondsRemaining((s?.durationMinutes || 10) * 60)
  }

  // Next / Complete current step
  const handleCompleteCurrentStep = () => {
    const updatedCompleted = Array.from(new Set([...completedStepIds, currentStep.id]))
    setCompletedStepIds(updatedCompleted)

    if (currentStepIndex < steps.length - 1) {
      const nextIdx = currentStepIndex + 1
      setCurrentStepIndex(nextIdx)
      loadStepTimer(nextIdx)
    } else {
      finishExecution(updatedCompleted.length, 'Completed')
    }
  }

  // Skip current step
  const handleSkipStep = () => {
    if (currentStepIndex < steps.length - 1) {
      const nextIdx = currentStepIndex + 1
      setCurrentStepIndex(nextIdx)
      loadStepTimer(nextIdx)
    } else {
      finishExecution(completedStepIds.length, 'Partial')
    }
  }

  // Finish routine execution
  const finishExecution = async (completedCount, status = 'Completed') => {
    setIsPlaying(false)
    setIsCompletedState(true)
  }

  const handleSaveAndExit = async () => {
    try {
      setIsSaving(true)
      await routineService.recordExecution(routine.id, {
        executedAt: new Date().toISOString(),
        durationSeconds: totalElapsedSeconds,
        stepsCompleted: completedStepIds.length,
        totalSteps: steps.length,
        status: completedStepIds.length === steps.length ? 'Completed' : 'Partial',
        notes: executionNotes,
      })

      alertSuccess({
        title: 'Execution Logged! ⚡',
        text: `Protocol session recorded successfully (${formatSecondsToTime(totalElapsedSeconds)} total duration).`,
      })

      if (onFinished) {
        onFinished()
      } else {
        navigate(`/routines/${routine.id}`)
      }
    } catch (err) {
      console.error(err)
    } finally {
      setIsSaving(false)
    }
  }

  // Abort execution confirmation
  const handleAbort = async () => {
    const res = await alertConfirm({
      title: 'Abort Protocol Execution?',
      text: 'Your current session progress will not be logged.',
      confirmText: 'Yes, abort',
      cancelText: 'Resume',
      icon: 'warning',
    })

    if (res.isConfirmed) {
      navigate(`/routines/${routine.id}`)
    }
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Top Header Bar */}
      <div className="flex items-center justify-between pb-4 border-b border-stone-200/80 dark:border-forest-700/60">
        <div className="flex items-center gap-3">
          <div
            className={`w-10 h-10 rounded-2xl flex items-center justify-center border ${colorClasses.bg} ${colorClasses.text} ${colorClasses.border}`}
          >
            <IconComponent className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-forest-900 dark:text-ivory-100 flex items-center gap-2">
              <span>{routine.name}</span>
              <span className="text-xs px-2 py-0.5 rounded-md bg-sage-500/10 text-sage-600 dark:text-sage-400 border border-sage-500/20 font-mono">
                Live Player
              </span>
            </h2>
            <p className="text-xs text-forest-700/70 dark:text-ivory-200/70">
              {routine.category} • {routine.scheduledTime} • Step {currentStepIndex + 1} of {steps.length}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-stone-100 dark:bg-forest-800/80 border border-stone-200 dark:border-forest-700/60 text-xs font-mono text-forest-900 dark:text-ivory-100">
            <Clock className="w-3.5 h-3.5 text-sage-600 dark:text-sage-400" />
            <span>Elapsed: {formatSecondsToTime(totalElapsedSeconds)}</span>
          </div>

          <button
            type="button"
            onClick={handleAbort}
            className="p-2 rounded-xl text-stone-400 hover:text-rose-500 hover:bg-rose-500/10 transition"
            title="Abort execution"
            aria-label="Abort execution"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Main Execution View or Completion Celebration */}
      {!isCompletedState ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Active Step Focus Card (2 cols) */}
          <div className="lg:col-span-2 space-y-6">
            <Card className="p-6 sm:p-8 space-y-6 relative overflow-hidden bg-white dark:bg-[#1a2824] border-stone-200/80 dark:border-forest-700/60" glow>
              {/* Step indicator pill */}
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="px-3 py-1 rounded-full bg-sage-500/10 text-sage-700 dark:text-sage-300 font-semibold border border-sage-500/20">
                  STEP {currentStepIndex + 1} OF {steps.length}
                </span>

                <span className="text-stone-400 dark:text-ivory-300/60">
                  Allocated: {currentStep.durationMinutes || 10}m
                </span>
              </div>

              {/* Title & Description */}
              <div className="space-y-2">
                <h3 className="text-2xl sm:text-3xl font-black text-forest-900 dark:text-ivory-100 tracking-tight">
                  {currentStep.title}
                </h3>
                {currentStep.description && (
                  <p className="text-sm text-forest-700/80 dark:text-ivory-300/80 leading-relaxed">
                    {currentStep.description}
                  </p>
                )}
              </div>

              {/* Central Large Countdown Display */}
              <div className="py-6 flex flex-col items-center justify-center">
                <div className="text-6xl sm:text-7xl font-mono font-black tracking-tight text-forest-900 dark:text-ivory-100 drop-shadow-xs">
                  {formatSecondsToTime(stepSecondsRemaining)}
                </div>
                <p className="text-xs font-mono text-stone-400 dark:text-ivory-300/60 mt-2">
                  {stepSecondsRemaining === 0 ? 'Step duration reached. Advance when ready.' : 'Time remaining for active step'}
                </p>
              </div>

              {/* Step Progress Bar */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-mono text-stone-500 dark:text-ivory-300/60">
                  <span>Step Progress</span>
                  <span>{stepProgressPct}%</span>
                </div>
                <ProgressBar value={stepProgressPct} color="sage" size="sm" />
              </div>

              {/* Interactive Player Controls */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-stone-100 dark:border-forest-700/60">
                <div className="flex items-center gap-2">
                  <Button
                    size="md"
                    variant={isPlaying ? 'secondary' : 'primary'}
                    icon={isPlaying ? Pause : Play}
                    onClick={() => setIsPlaying(!isPlaying)}
                  >
                    {isPlaying ? 'Pause' : 'Resume Timer'}
                  </Button>

                  <Button
                    size="md"
                    variant="ghost"
                    icon={SkipForward}
                    onClick={handleSkipStep}
                    title="Skip to next step"
                  >
                    Skip
                  </Button>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    size="md"
                    variant="primary"
                    icon={CheckCircle2}
                    onClick={handleCompleteCurrentStep}
                  >
                    {currentStepIndex === steps.length - 1 ? 'Finish Protocol' : 'Complete Step & Next'}
                  </Button>
                </div>
              </div>
            </Card>

            {/* Next Step Preview Card */}
            {currentStepIndex < steps.length - 1 && (
              <div className="p-4 rounded-2xl bg-white dark:bg-[#1a2824] border border-stone-200/80 dark:border-forest-700/60 flex items-center justify-between gap-4 shadow-xs">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="text-xs font-mono px-2 py-0.5 rounded-md bg-stone-100 dark:bg-forest-800/80 text-stone-500 dark:text-ivory-300">
                    NEXT
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-forest-900 dark:text-ivory-100 truncate">
                      {steps[currentStepIndex + 1]?.title}
                    </p>
                    <p className="text-xs text-stone-500 dark:text-ivory-300/60 truncate">
                      {steps[currentStepIndex + 1]?.durationMinutes || 10} minutes allocated
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 text-stone-400 shrink-0" />
              </div>
            )}
          </div>

          {/* Steps Sequence Progress Sidebar (1 col) */}
          <div className="space-y-4">
            <Card className="p-5 space-y-4 bg-white dark:bg-[#1a2824] border-stone-200/80 dark:border-forest-700/60">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="text-forest-900 dark:text-ivory-100">Protocol Roadmap</span>
                <span className="font-mono text-sage-600 dark:text-sage-400">{totalRoutineProgressPct}%</span>
              </div>

              <ProgressBar value={totalRoutineProgressPct} color="sage" size="xs" />

              {/* Step Checklist */}
              <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
                {steps.map((st, idx) => {
                  const isCurrent = idx === currentStepIndex
                  const isDone = completedStepIds.includes(st.id)

                  return (
                    <div
                      key={st.id || idx}
                      className={`p-3 rounded-xl border text-xs transition-all flex items-start gap-3 ${
                        isCurrent
                          ? 'border-sage-500 bg-sage-500/10 dark:bg-sage-500/20 shadow-xs'
                          : isDone
                          ? 'border-sage-500/30 bg-sage-500/5 text-stone-500 dark:text-ivory-300/50'
                          : 'border-stone-200/80 dark:border-forest-700/60 bg-stone-50/50 dark:bg-forest-900/40 text-forest-800 dark:text-ivory-200'
                      }`}
                    >
                      <div className="mt-0.5">
                        {isDone ? (
                          <CheckCircle2 className="w-4 h-4 text-sage-600 dark:text-sage-400" />
                        ) : isCurrent ? (
                          <div className="w-4 h-4 rounded-full border-2 border-sage-500 flex items-center justify-center">
                            <span className="w-1.5 h-1.5 rounded-full bg-sage-500 animate-ping" />
                          </div>
                        ) : (
                          <span className="w-4 h-4 rounded-full border border-stone-300 dark:border-forest-700 flex items-center justify-center font-mono text-[10px] text-stone-400">
                            {idx + 1}
                          </span>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p
                          className={`font-semibold truncate ${
                            isCurrent
                              ? 'text-sage-700 dark:text-sage-300'
                              : isDone
                              ? 'line-through text-stone-400 dark:text-ivory-300/40'
                              : 'text-forest-900 dark:text-ivory-100'
                          }`}
                        >
                          {st.title}
                        </p>
                        <p className="text-[10px] text-stone-400 font-mono mt-0.5">
                          {st.durationMinutes} mins
                        </p>
                      </div>
                    </div>
                  )
                })}
              </div>
            </Card>
          </div>
        </div>
      ) : (
        /* Completion Celebration Screen */
        <Card className="p-8 sm:p-12 text-center space-y-6 max-w-2xl mx-auto bg-white dark:bg-[#1a2824] border-stone-200/80 dark:border-forest-700/60" glow>
          <div className="w-20 h-20 rounded-3xl bg-sage-500/10 text-sage-600 dark:text-sage-400 border border-sage-500/20 flex items-center justify-center mx-auto shadow-xs">
            <Sparkles className="w-10 h-10 animate-bounce" />
          </div>

          <div className="space-y-2">
            <h3 className="text-2xl sm:text-3xl font-black text-forest-900 dark:text-ivory-100 tracking-tight">
              Protocol Sequence Completed!
            </h3>
            <p className="text-sm text-forest-700/70 dark:text-ivory-200/70 max-w-md mx-auto">
              You executed <span className="font-semibold text-forest-900 dark:text-ivory-100">{completedStepIds.length} of {steps.length} steps</span> in <span className="font-mono font-semibold text-sage-600 dark:text-sage-400">{formatSecondsToTime(totalElapsedSeconds)}</span>.
            </p>
          </div>

          {/* Quick Stats Grid */}
          <div className="grid grid-cols-2 gap-4 max-w-md mx-auto py-2">
            <div className="p-4 rounded-xl bg-stone-50 dark:bg-forest-900/60 border border-stone-200/80 dark:border-forest-700/60">
              <span className="text-xs text-stone-400">Total Duration</span>
              <p className="text-xl font-mono font-bold text-forest-900 dark:text-ivory-100 mt-1">
                {formatSecondsToTime(totalElapsedSeconds)}
              </p>
            </div>
            <div className="p-4 rounded-xl bg-stone-50 dark:bg-forest-900/60 border border-stone-200/80 dark:border-forest-700/60">
              <span className="text-xs text-stone-400">Completion Yield</span>
              <p className="text-xl font-mono font-bold text-sage-600 dark:text-sage-400 mt-1">
                {Math.round((completedStepIds.length / steps.length) * 100)}%
              </p>
            </div>
          </div>

          {/* Session Debrief Notes */}
          <div className="text-left space-y-2 max-w-md mx-auto">
            <label className="block text-xs font-semibold text-forest-800 dark:text-ivory-200">
              Session Debrief / Cognitive State (Optional)
            </label>
            <textarea
              value={executionNotes}
              onChange={(e) => setExecutionNotes(e.target.value)}
              placeholder="Record biometric feedback, focus intensity, or environmental calibration notes..."
              rows={3}
              className="w-full px-3.5 py-2.5 text-xs rounded-xl bg-stone-50 dark:bg-forest-900/50 border border-stone-200/80 dark:border-forest-700/60 text-forest-900 dark:text-ivory-100 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-sage-500/40"
            />
          </div>

          <div className="flex items-center justify-center gap-3 pt-4 border-t border-stone-100 dark:border-forest-700/60">
            <Button
              variant="primary"
              size="lg"
              isLoading={isSaving}
              icon={CheckCircle2}
              onClick={handleSaveAndExit}
            >
              Commit Telemetry & Finish
            </Button>
          </div>
        </Card>
      )}
    </div>
  )
}
