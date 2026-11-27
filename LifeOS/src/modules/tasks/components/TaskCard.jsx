import { Link } from 'react-router-dom'
import {
  Calendar,
  CheckCircle2,
  Clock,
  MoreVertical,
  Edit2,
  Copy,
  Archive,
  Trash2,
  ListTodo,
  ArrowRightLeft,
} from 'lucide-react'
import Badge from '../../../components/ui/Badge'
import Dropdown, { DropdownItem, DropdownDivider } from '../../../components/ui/Dropdown'
import {
  getPriorityBadgeProps,
  getCategoryColor,
  isTaskOverdue,
} from '../taskUtils'

export default function TaskCard({
  task,
  onToggleComplete,
  onEdit,
  onDuplicate,
  onArchive,
  onDelete,
  onStatusChange,
  isDraggable = false,
  onDragStart,
}) {
  const isOverdue = isTaskOverdue(task)
  const priorityProps = getPriorityBadgeProps(task.priority)
  const categoryClasses = getCategoryColor(task.category)

  const completedSubtasks = (task.subtasks || []).filter((s) => s.completed).length
  const totalSubtasks = (task.subtasks || []).length

  return (
    <div
      draggable={isDraggable}
      onDragStart={(e) => onDragStart?.(e, task)}
      className={`
        relative group rounded-2xl p-4 transition-all duration-200
        bg-white dark:bg-dark-card border border-slate-200/80 dark:border-dark-border
        shadow-subtle hover:shadow-glow-sm hover:border-brand-500/40
        ${isDraggable ? 'cursor-grab active:cursor-grabbing' : ''}
        ${task.status === 'Completed' ? 'opacity-75' : ''}
      `}
    >
      {/* Top Header: Category, Priority, Action Dropdown */}
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span
            className={`text-[10px] font-semibold px-2 py-0.5 rounded-md border ${categoryClasses}`}
          >
            {task.category}
          </span>
          <Badge size="sm" {...priorityProps}>
            {task.priority}
          </Badge>
          {isOverdue && (
            <Badge size="sm" variant="danger" dot>
              Overdue
            </Badge>
          )}
        </div>

        <Dropdown
          align="right"
          width="w-44"
          trigger={
            <button
              type="button"
              className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white transition-colors"
              onClick={(e) => e.stopPropagation()}
            >
              <MoreVertical className="w-4 h-4" />
            </button>
          }
        >
          <div className="p-1 space-y-0.5 text-xs">
            <Link to={`/tasks/${task.id}`}>
              <DropdownItem icon={ListTodo}>View Details</DropdownItem>
            </Link>
            <DropdownItem icon={Edit2} onClick={() => onEdit?.(task)}>
              Edit Task
            </DropdownItem>
            <DropdownItem icon={Copy} onClick={() => onDuplicate?.(task.id)}>
              Duplicate
            </DropdownItem>
            <DropdownItem icon={Archive} onClick={() => onArchive?.(task.id)}>
              {task.isArchived ? 'Restore' : 'Archive'}
            </DropdownItem>
            <DropdownItem icon={Trash2} danger onClick={() => onDelete?.(task.id)}>
              Delete
            </DropdownItem>
            {onStatusChange && (
              <>
                <DropdownDivider />
                <div className="px-3 py-1 text-[9px] font-bold text-slate-400 dark:text-dark-text-muted uppercase tracking-wider">
                  Move Column
                </div>
                {['Pending', 'In Progress', 'Completed', 'Cancelled']
                  .filter((s) => s !== task.status)
                  .map((s) => (
                    <DropdownItem
                      key={s}
                      icon={ArrowRightLeft}
                      onClick={() => onStatusChange(task.id, s)}
                    >
                      {s}
                    </DropdownItem>
                  ))}
              </>
            )}
          </div>
        </Dropdown>
      </div>

      {/* Task Title & Checkbox */}
      <div className="flex items-start gap-2.5 mb-2">
        <button
          type="button"
          onClick={() => onToggleComplete?.(task.id)}
          className={`mt-0.5 w-4 h-4 rounded-md flex items-center justify-center border transition-colors shrink-0 ${
            task.status === 'Completed'
              ? 'bg-emerald-500 border-emerald-500 text-white'
              : 'border-slate-300 dark:border-dark-border hover:border-brand-500'
          }`}
          title={task.status === 'Completed' ? 'Mark Incomplete' : 'Mark Completed'}
        >
          {task.status === 'Completed' && <CheckCircle2 className="w-3.5 h-3.5" />}
        </button>

        <Link
          to={`/tasks/${task.id}`}
          className={`text-xs font-bold leading-snug hover:text-brand-500 transition-colors line-clamp-2 ${
            task.status === 'Completed'
              ? 'line-through text-slate-400 dark:text-dark-text-muted'
              : 'text-slate-900 dark:text-dark-text-primary'
          }`}
        >
          {task.title}
        </Link>
      </div>

      {/* Task Description excerpt */}
      {task.description && (
        <p className="text-[11px] text-slate-500 dark:text-dark-text-muted line-clamp-2 mb-3">
          {task.description}
        </p>
      )}

      {/* Tags chips */}
      {task.tags && task.tags.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-3">
          {task.tags.slice(0, 3).map((tag) => (
            <span
              key={tag}
              className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-slate-100 dark:bg-dark-surface text-slate-500 dark:text-dark-text-muted"
            >
              #{tag}
            </span>
          ))}
          {task.tags.length > 3 && (
            <span className="text-[9px] font-mono text-slate-400">
              +{task.tags.length - 3}
            </span>
          )}
        </div>
      )}

      {/* Footer: Due date & Subtask progress */}
      <div className="flex items-center justify-between pt-2.5 border-t border-slate-100 dark:border-dark-border/60 text-[11px] text-slate-400">
        <div className="flex items-center gap-1.5">
          <Calendar className="w-3 h-3 text-slate-400" />
          <span className={isOverdue ? 'text-rose-500 font-semibold' : ''}>
            {task.dueDate}
          </span>
          {task.startTime && (
            <span className="flex items-center gap-0.5 text-[10px]">
              <Clock className="w-2.5 h-2.5" /> {task.startTime}
            </span>
          )}
        </div>

        {totalSubtasks > 0 && (
          <div className="flex items-center gap-1 font-mono text-[10px]">
            <ListTodo className="w-3 h-3 text-brand-500" />
            <span>
              {completedSubtasks}/{totalSubtasks}
            </span>
          </div>
        )}
      </div>

      {/* Mobile-Friendly Quick Move Buttons */}
      {onStatusChange && (
        <div className="md:hidden pt-2.5 mt-2.5 border-t border-slate-100 dark:border-dark-border/40 flex items-center justify-between gap-1">
          <span className="text-[10px] text-slate-400 flex items-center gap-1 font-medium">
            <ArrowRightLeft className="w-3 h-3 text-brand-500" /> Move:
          </span>
          <div className="flex items-center gap-1 flex-wrap justify-end">
            {['Pending', 'In Progress', 'Completed', 'Cancelled']
              .filter((s) => s !== task.status)
              .map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    onStatusChange(task.id, s)
                  }}
                  className="px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-dark-surface hover:bg-brand-500/10 hover:text-brand-500 text-slate-600 dark:text-dark-text-secondary border border-slate-200/80 dark:border-dark-border transition-colors font-semibold text-[9px]"
                >
                  {s === 'In Progress' ? 'Progress' : s}
                </button>
              ))}
          </div>
        </div>
      )}
    </div>
  )
}
