import { Link, useNavigate } from 'react-router-dom'
import {
  Flame,
  Check,
  Plus,
  Minus,
  MoreVertical,
  Calendar,
  Edit,
  Copy,
  Trash2,
  Pause,
  Play,
  Archive,
  RotateCcw,
} from 'lucide-react'
import Card from '../../../components/ui/Card'
import Badge from '../../../components/ui/Badge'
import Button from '../../../components/ui/Button'
import ProgressBar from '../../../components/ui/ProgressBar'
import Dropdown, { DropdownItem, DropdownDivider } from '../../../components/ui/Dropdown'
import {
  getHabitIconComponent,
  getHabitColorClasses,
  getPast7DaysCompletion,
} from '../habitUtils'

export default function HabitCard({
  habit,
  onToggleToday,
  onLogProgress,
  onTogglePause,
  onToggleArchive,
  onDuplicate,
  onDelete,
  onEdit,
  onOpenLogModal,
}) {
  const navigate = useNavigate()
  const IconComponent = getHabitIconComponent(habit.icon)
  const colorClasses = getHabitColorClasses(habit.color)

  const targetVal = habit.targetValue || 1
  const currentVal = habit.currentValueToday || (habit.completedToday ? targetVal : 0)
  const isCompleted = habit.completedToday || currentVal >= targetVal
  const isPaused = Boolean(habit.isPaused)
  const isArchived = Boolean(habit.isArchived)
  const progressPct = targetVal > 0 ? Math.min(100, Math.round((currentVal / targetVal) * 100)) : 0
  const past7Days = getPast7DaysCompletion(habit)

  return (
    <Card
      className={`p-5 flex flex-col justify-between hover:border-terracotta-500/40 transition-all duration-200 group relative border-stone-200/80 dark:border-forest-700/60 bg-white/80 dark:bg-forest-900/40 ${
        isArchived ? 'opacity-65 grayscale-[30%]' : isPaused ? 'opacity-75' : ''
      }`}
      glow={isCompleted && !isArchived}
    >
      {/* Top Header Row */}
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 border ${colorClasses.bg} ${colorClasses.text} ${colorClasses.border}`}
            >
              {IconComponent ? (
                <IconComponent className="w-5 h-5" />
              ) : (
                <span className="text-xl">{habit.icon || '✨'}</span>
              )}
            </div>

            <div className="min-w-0">
              <Link
                to={`/habits/${habit.id}`}
                className="font-bold text-forest-900 dark:text-ivory-100 text-base hover:text-terracotta-600 dark:hover:text-terracotta-400 transition-colors truncate block"
              >
                {habit.name}
              </Link>
              <div className="flex items-center gap-2 mt-0.5 text-xs text-forest-700/70 dark:text-ivory-200/70">
                <span className="font-semibold text-terracotta-600 dark:text-terracotta-400 flex items-center gap-1 font-mono">
                  <Flame className="w-3.5 h-3.5 fill-current" /> {habit.streak || 0}d streak
                </span>
                <span>•</span>
                <span className="font-mono">Best: {habit.longestStreak || habit.streak || 0}d</span>
                <span>•</span>
                <span>{habit.frequency || 'Daily'}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {isArchived ? (
              <Badge variant="neutral" size="sm">
                Archived
              </Badge>
            ) : isPaused ? (
              <Badge variant="warning" size="sm">
                Paused
              </Badge>
            ) : null}

            <Dropdown
              trigger={
                <button
                  type="button"
                  className="p-1.5 rounded-lg text-forest-700/60 hover:text-forest-900 dark:text-ivory-200/60 dark:hover:text-ivory-100 hover:bg-stone-100 dark:hover:bg-forest-800 transition"
                  aria-label="Habit Options"
                >
                  <MoreVertical className="w-4 h-4" />
                </button>
              }
            >
              <DropdownItem
                icon={Calendar}
                onClick={() => navigate(`/habits/${habit.id}`)}
              >
                View Analytics & Heatmap
              </DropdownItem>
              {!isArchived && (
                <DropdownItem
                  icon={Plus}
                  onClick={() => onOpenLogModal?.(habit)}
                >
                  Log Custom Value / Notes
                </DropdownItem>
              )}
              <DropdownItem icon={Edit} onClick={() => onEdit?.(habit)}>
                Edit Habit
              </DropdownItem>
              <DropdownItem icon={Copy} onClick={() => onDuplicate?.(habit.id)}>
                Duplicate Habit
              </DropdownItem>
              {!isArchived && (
                <DropdownItem
                  icon={isPaused ? Play : Pause}
                  onClick={() => onTogglePause?.(habit.id)}
                >
                  {isPaused ? 'Resume Habit' : 'Pause Habit'}
                </DropdownItem>
              )}
              <DropdownItem
                icon={isArchived ? RotateCcw : Archive}
                onClick={() => onToggleArchive?.(habit.id)}
              >
                {isArchived ? 'Restore Habit' : 'Archive Habit'}
              </DropdownItem>
              <DropdownDivider />
              <DropdownItem
                icon={Trash2}
                danger
                onClick={() => onDelete?.(habit.id, habit.name)}
              >
                Delete Habit
              </DropdownItem>
            </Dropdown>
          </div>
        </div>

        {/* Description */}
        {habit.description && (
          <p className="text-xs text-forest-700/70 dark:text-ivory-200/70 line-clamp-2 leading-relaxed">
            {habit.description}
          </p>
        )}

        {/* Target Badge & Category */}
        <div className="flex items-center justify-between text-xs">
          <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-md bg-stone-100 dark:bg-forest-900/60 border border-stone-200/80 dark:border-forest-700/60 text-forest-800 dark:text-ivory-100 font-mono">
            {habit.category}
          </span>
          <span className="text-xs font-mono font-semibold text-forest-700/80 dark:text-ivory-200/80">
            Target: {habit.target || `${targetVal} ${habit.unit || 'times'}`}
          </span>
        </div>

        {/* 7-Day Mini Heatmap Dots */}
        <div className="pt-1">
          <div className="flex items-center justify-between text-[10px] text-forest-700/60 dark:text-ivory-200/60 mb-1.5 font-mono">
            <span>7-Day Consistency</span>
            <span>{past7Days.filter((d) => d.completed).length}/7 Completed</span>
          </div>
          <div className="grid grid-cols-7 gap-1.5">
            {past7Days.map((d, idx) => (
              <div
                key={idx}
                className="flex flex-col items-center gap-1"
                title={`${d.dateStr}: ${d.completed ? 'Completed' : 'Not completed'}`}
              >
                <div
                  className={`w-full h-2 rounded-md transition-all ${
                    d.completed
                      ? `${colorClasses.text.replace('text-', 'bg-')} shadow-xs`
                      : 'bg-stone-200 dark:bg-forest-800 border border-stone-300/40 dark:border-forest-700/40'
                  } ${d.isToday ? 'ring-1 ring-terracotta-500' : ''}`}
                />
                <span className="text-[9px] font-mono text-forest-700/50 dark:text-ivory-200/50">
                  {d.dayName}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Progress & Quick Log Footer */}
      <div className="pt-4 mt-4 border-t border-stone-200/60 dark:border-forest-700/60 space-y-3">
        {targetVal > 1 && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-forest-700/70 dark:text-ivory-200/70">
                Today: {currentVal} / {targetVal} {habit.unit}
              </span>
              <span className="font-bold text-terracotta-600 dark:text-terracotta-400">{progressPct}%</span>
            </div>
            <ProgressBar
              value={progressPct}
              color={isCompleted ? 'emerald' : colorClasses.progress}
              size="sm"
            />
          </div>
        )}

        <div className="flex items-center gap-2">
          {isArchived ? (
            <Button
              size="sm"
              variant="secondary"
              className="w-full font-semibold text-xs border-stone-300 dark:border-forest-700"
              icon={RotateCcw}
              onClick={(e) => {
                e.stopPropagation()
                onToggleArchive?.(habit.id)
              }}
            >
              Restore to Active
            </Button>
          ) : targetVal > 1 ? (
            /* Multi-value Increment / Decrement Controls */
            <div className="flex items-center justify-between w-full gap-2">
              <div className="flex items-center gap-1">
                <Button
                  size="sm"
                  variant="secondary"
                  icon={Minus}
                  disabled={currentVal <= 0 || isPaused}
                  onClick={(e) => {
                    e.stopPropagation()
                    onLogProgress?.(habit.id, -1)
                  }}
                  title="Decrement quantity"
                  aria-label="Decrement count"
                />
                <Button
                  size="sm"
                  variant="secondary"
                  icon={Plus}
                  disabled={isPaused}
                  onClick={(e) => {
                    e.stopPropagation()
                    onLogProgress?.(habit.id, 1)
                  }}
                  title="Increment quantity"
                  aria-label="Increment count"
                />
              </div>

              <Button
                size="sm"
                variant={isCompleted ? 'secondary' : 'primary'}
                className="flex-1 font-semibold text-xs"
                icon={isCompleted ? Check : Plus}
                disabled={isPaused}
                onClick={(e) => {
                  e.stopPropagation()
                  if (isCompleted) {
                    onToggleToday?.(habit.id)
                  } else {
                    onLogProgress?.(habit.id, 1)
                  }
                }}
              >
                {isCompleted ? 'Completed 🔥' : `Log +1 ${habit.unit}`}
              </Button>
            </div>
          ) : (
            /* Binary Toggle Button */
            <Button
              size="sm"
              variant={isCompleted ? 'secondary' : 'primary'}
              className="w-full font-semibold text-xs"
              icon={isCompleted ? Check : Flame}
              disabled={isPaused}
              onClick={(e) => {
                e.stopPropagation()
                onToggleToday?.(habit.id)
              }}
            >
              {isCompleted ? 'Completed Today! 🔥' : 'Mark as Done Today'}
            </Button>
          )}
        </div>
      </div>
    </Card>
  )
}
