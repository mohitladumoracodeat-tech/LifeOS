import { Link, useNavigate } from 'react-router-dom'
import {
  Play,
  RotateCw,
  MoreVertical,
  CheckCircle2,
  Circle,
  Pause,
  Copy,
  Trash2,
  Edit,
  ExternalLink,
  Flame,
  Calendar,
  Clock,
  Layers,
} from 'lucide-react'
import Card from '../../../components/ui/Card'
import Badge from '../../../components/ui/Badge'
import Button from '../../../components/ui/Button'
import ProgressBar from '../../../components/ui/ProgressBar'
import Dropdown, { DropdownItem, DropdownDivider } from '../../../components/ui/Dropdown'
import {
  getRoutineIconComponent,
  getRoutineColorClasses,
  getStatusBadgeProps,
  calculateRoutineStreak,
  formatNextOccurrence,
} from '../routineUtils'

export default function RoutineCard({
  routine,
  onToggleComplete,
  onAdvance,
  onReset,
  onTogglePause,
  onDuplicate,
  onDelete,
  onEdit,
}) {
  const navigate = useNavigate()
  const IconComponent = getRoutineIconComponent(routine.icon)
  const colorClasses = getRoutineColorClasses(routine.color)
  const statusProps = getStatusBadgeProps(routine.status)

  const totalSteps = routine.totalSteps || (routine.steps ? routine.steps.length : 3)
  const completedSteps = routine.completedSteps || 0
  const progressPct = totalSteps > 0 ? Math.round((completedSteps / totalSteps) * 100) : 0
  const isCompleted = routine.status === 'Completed' || (completedSteps === totalSteps && totalSteps > 0)
  const isPaused = routine.status === 'Paused'

  const streak = calculateRoutineStreak(routine)
  const nextOccurrence = formatNextOccurrence(routine)

  return (
    <Card
      className="p-5 flex flex-col justify-between hover:border-sage-500/40 dark:hover:border-sage-400/30 transition-all duration-200 group relative bg-white dark:bg-[#1a2824] border-stone-200/80 dark:border-forest-700/60 shadow-xs hover:shadow-md"
      glow={routine.status === 'In Progress'}
    >
      {/* Top Header Row */}
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {/* Direct Complete Toggle Trigger */}
            <button
              type="button"
              onClick={() => onToggleComplete?.(routine.id)}
              className="shrink-0 transition-transform active:scale-95"
              title={isCompleted ? 'Mark as incomplete' : 'Mark routine completed'}
              aria-label={isCompleted ? 'Undo completion' : 'Complete routine'}
            >
              {isCompleted ? (
                <div className="w-11 h-11 rounded-2xl flex items-center justify-center bg-sage-500 text-white shadow-xs">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
              ) : (
                <div
                  className={`w-11 h-11 rounded-2xl flex items-center justify-center border ${colorClasses.bg} ${colorClasses.text} ${colorClasses.border} hover:border-sage-500/60`}
                >
                  <IconComponent className="w-5 h-5" />
                </div>
              )}
            </button>

            <div className="min-w-0">
              <Link
                to={`/routines/${routine.id}`}
                className="font-bold text-forest-900 dark:text-ivory-100 text-base hover:text-sage-600 dark:hover:text-sage-400 transition-colors truncate block"
              >
                {routine.name}
              </Link>
              <div className="flex items-center gap-1.5 mt-0.5 text-xs text-forest-700/70 dark:text-ivory-200/70">
                <span className="font-mono font-medium">{routine.scheduledTime}</span>
                <span>•</span>
                <span>{routine.duration || `${routine.durationMinutes || 30}m`}</span>
                <span>•</span>
                <span className="capitalize">{routine.period}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <Badge variant={statusProps.variant} dot={statusProps.dot} glow={statusProps.glow} size="sm">
              {statusProps.label}
            </Badge>

            <Dropdown
              trigger={
                <button
                  type="button"
                  className="p-1.5 rounded-lg text-stone-400 hover:text-forest-900 dark:hover:text-ivory-100 hover:bg-stone-100 dark:hover:bg-forest-800/60 transition"
                  aria-label="Routine Options"
                >
                  <MoreVertical className="w-4 h-4" />
                </button>
              }
            >
              <DropdownItem
                icon={isCompleted ? RotateCw : CheckCircle2}
                onClick={() => onToggleComplete?.(routine.id)}
              >
                {isCompleted ? 'Mark as Incomplete' : 'Complete Routine'}
              </DropdownItem>
              <DropdownItem
                icon={Play}
                onClick={() => navigate(`/routines/${routine.id}/execute`)}
              >
                Start Execution Player
              </DropdownItem>
              <DropdownItem
                icon={ExternalLink}
                onClick={() => navigate(`/routines/${routine.id}`)}
              >
                View Protocol Details
              </DropdownItem>
              <DropdownItem icon={Edit} onClick={() => onEdit?.(routine)}>
                Edit Protocol
              </DropdownItem>
              <DropdownItem icon={Copy} onClick={() => onDuplicate?.(routine.id)}>
                Duplicate Routine
              </DropdownItem>
              <DropdownItem
                icon={isPaused ? Play : Pause}
                onClick={() => onTogglePause?.(routine.id)}
              >
                {isPaused ? 'Resume Routine' : 'Pause Routine'}
              </DropdownItem>
              <DropdownDivider />
              <DropdownItem
                icon={RotateCw}
                onClick={() => onReset?.(routine.id)}
              >
                Reset Step Progress
              </DropdownItem>
              <DropdownItem
                icon={Trash2}
                danger
                onClick={() => onDelete?.(routine.id, routine.name)}
              >
                Delete Routine
              </DropdownItem>
            </Dropdown>
          </div>
        </div>

        {/* Description */}
        {routine.description && (
          <p className="text-xs text-forest-700/80 dark:text-ivory-200/80 line-clamp-2 leading-relaxed">
            {routine.description}
          </p>
        )}

        {/* Metadata Pills: Category, Frequency, Next Occurrence, Streak */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-stone-100 dark:bg-forest-800/60 border border-stone-200/60 dark:border-forest-700/60 text-forest-800 dark:text-ivory-200">
            {routine.category}
          </span>

          <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-stone-100 dark:bg-forest-800/60 border border-stone-200/60 dark:border-forest-700/60 text-forest-700 dark:text-ivory-300 flex items-center gap-1">
            <Calendar className="w-3 h-3 text-stone-400" />
            <span>{routine.frequency || 'Daily'}</span>
          </span>

          {streak > 0 && (
            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-terracotta-500/10 text-terracotta-700 dark:text-terracotta-300 border border-terracotta-500/20 flex items-center gap-1 font-mono">
              <Flame className="w-3 h-3" />
              <span>{streak}d streak</span>
            </span>
          )}

          <span className="text-[11px] text-stone-500 dark:text-ivory-300/70 font-mono ml-auto">
            {nextOccurrence}
          </span>
        </div>
      </div>

      {/* Progress & Quick Action Footer */}
      <div className="pt-3.5 mt-4 border-t border-stone-100 dark:border-forest-700/60 space-y-2.5">
        <div className="flex items-center justify-between text-xs font-mono">
          <span className="text-forest-700/70 dark:text-ivory-300/70 flex items-center gap-1">
            <Layers className="w-3.5 h-3.5" />
            <span>{completedSteps}/{totalSteps} Steps Complete</span>
          </span>
          <span className="font-bold text-sage-600 dark:text-sage-400">{progressPct}%</span>
        </div>

        <ProgressBar
          value={progressPct}
          color={isCompleted ? 'sage' : colorClasses.progress}
          size="sm"
        />

        <div className="flex items-center gap-2 pt-1">
          <Button
            size="sm"
            variant={isCompleted ? 'secondary' : 'primary'}
            className="flex-1"
            icon={Play}
            onClick={() => navigate(`/routines/${routine.id}/execute`)}
          >
            {isCompleted ? 'Review Execution' : completedSteps > 0 ? 'Resume Player' : 'Start Player'}
          </Button>

          <Button
            size="sm"
            variant="secondary"
            icon={isCompleted ? RotateCw : CheckCircle2}
            onClick={() => {
              if (isCompleted) {
                onToggleComplete?.(routine.id)
              } else {
                onAdvance?.(routine.id)
              }
            }}
            title={isCompleted ? 'Undo completion' : 'Advance 1 step'}
          >
            {isCompleted ? 'Undo' : 'Next Step'}
          </Button>
        </div>
      </div>
    </Card>
  )
}
