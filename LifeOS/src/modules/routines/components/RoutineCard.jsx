import { Link, useNavigate } from 'react-router-dom'
import {
  Play,
  RotateCw,
  MoreVertical,
  CheckCircle2,
  Pause,
  Copy,
  Trash2,
  Edit,
  ExternalLink,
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
} from '../routineUtils'

export default function RoutineCard({
  routine,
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

  return (
    <Card
      className="p-5 flex flex-col justify-between hover:border-brand-500/40 transition-all duration-200 group relative"
      glow={routine.status === 'In Progress'}
    >
      {/* Top Header Row */}
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 border ${colorClasses.bg} ${colorClasses.text} ${colorClasses.border}`}
            >
              <IconComponent className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <Link
                to={`/routines/${routine.id}`}
                className="font-bold text-slate-900 dark:text-dark-text-primary text-base hover:text-brand-500 dark:hover:text-brand-400 transition-colors truncate block"
              >
                {routine.name}
              </Link>
              <div className="flex items-center gap-2 mt-0.5 text-xs text-slate-500 dark:text-dark-text-muted">
                <span className="font-mono">{routine.scheduledTime}</span>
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
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-dark-surface transition"
                  aria-label="Routine Options"
                >
                  <MoreVertical className="w-4 h-4" />
                </button>
              }
            >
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
          <p className="text-xs text-slate-500 dark:text-dark-text-muted line-clamp-2 leading-relaxed">
            {routine.description}
          </p>
        )}

        {/* Category Pill */}
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-md bg-slate-100 dark:bg-dark-surface border border-slate-200/60 dark:border-dark-border text-slate-600 dark:text-dark-text-secondary">
            {routine.category}
          </span>
          {routine.steps && routine.steps.length > 0 && (
            <span className="text-[11px] text-slate-400 font-mono">
              {routine.steps.length} sequential steps
            </span>
          )}
        </div>
      </div>

      {/* Progress & Quick Action Footer */}
      <div className="pt-4 mt-4 border-t border-slate-100 dark:border-dark-border/60 space-y-3">
        <div className="flex items-center justify-between text-xs font-mono">
          <span className="text-slate-500 dark:text-dark-text-muted">
            {completedSteps}/{totalSteps} Steps Complete
          </span>
          <span className="font-bold text-brand-500">{progressPct}%</span>
        </div>

        <ProgressBar
          value={progressPct}
          color={isCompleted ? 'emerald' : colorClasses.progress}
          size="sm"
        />

        <div className="flex items-center gap-2 pt-1">
          <Button
            size="sm"
            variant="primary"
            className="flex-1"
            icon={Play}
            onClick={() => navigate(`/routines/${routine.id}/execute`)}
          >
            {isCompleted ? 'Re-Run Protocol' : completedSteps > 0 ? 'Resume Execution' : 'Execute Routine'}
          </Button>

          <Button
            size="sm"
            variant="secondary"
            icon={isCompleted ? RotateCw : CheckCircle2}
            onClick={() => {
              if (isCompleted) {
                onReset?.(routine.id)
              } else {
                onAdvance?.(routine.id)
              }
            }}
            title={isCompleted ? 'Reset cycle' : 'Advance 1 step'}
          >
            {isCompleted ? 'Reset' : 'Next Step'}
          </Button>
        </div>
      </div>
    </Card>
  )
}
