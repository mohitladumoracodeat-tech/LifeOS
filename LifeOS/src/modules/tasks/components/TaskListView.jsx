import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Calendar,
  CheckCircle2,
  MoreVertical,
  Edit2,
  Copy,
  Archive,
  Trash2,
  ListTodo,
  CheckSquare,
} from 'lucide-react'
import Badge from '../../../components/ui/Badge'
import Button from '../../../components/ui/Button'
import EmptyState from '../../../components/ui/EmptyState'
import Dropdown, { DropdownItem } from '../../../components/ui/Dropdown'
import {
  getPriorityBadgeProps,
  getStatusBadgeProps,
  getCategoryColor,
  isTaskOverdue,
} from '../taskUtils'

export default function TaskListView({
  tasks = [],
  onToggleComplete,
  onEdit,
  onDuplicate,
  onArchive,
  onDelete,
  onBulkComplete,
  onBulkArchive,
  onBulkDelete,
  onCreateClick,
}) {
  const [selectedIds, setSelectedIds] = useState([])

  const isAllSelected = tasks.length > 0 && selectedIds.length === tasks.length

  const handleSelectAll = () => {
    if (isAllSelected) {
      setSelectedIds([])
    } else {
      setSelectedIds(tasks.map((t) => t.id))
    }
  }

  const handleToggleSelect = (id) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter((item) => item !== id))
    } else {
      setSelectedIds([...selectedIds, id])
    }
  }

  if (tasks.length === 0) {
    return (
      <EmptyState
        title="No tasks match these filters"
        description="Try adjusting your query, clearing filter parameters, or create a new task protocol."
        actionLabel="Create Task"
        onAction={onCreateClick}
      />
    )
  }

  return (
    <div className="space-y-3">
      {/* Bulk Action Bar (Visible when 1+ selected) */}
      {selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-2xl bg-brand-500/10 border border-brand-500/30 backdrop-blur-md animate-in fade-in duration-200">
          <div className="flex items-center gap-2 text-xs font-semibold text-brand-600 dark:text-brand-300">
            <CheckSquare className="w-4 h-4" />
            <span>{selectedIds.length} tasks selected</span>
          </div>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                onBulkComplete?.(selectedIds)
                setSelectedIds([])
              }}
            >
              Mark Completed
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                onBulkArchive?.(selectedIds)
                setSelectedIds([])
              }}
            >
              Archive
            </Button>
            <Button
              size="sm"
              variant="danger"
              onClick={() => {
                onBulkDelete?.(selectedIds)
                setSelectedIds([])
              }}
            >
              Delete
            </Button>
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="text-xs text-slate-400 hover:text-slate-600 dark:hover:text-white px-2 py-1"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {/* Tasks Table List */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/80 dark:border-dark-border bg-white dark:bg-dark-card shadow-subtle">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200/80 dark:border-dark-border bg-slate-50/70 dark:bg-dark-surface/60 text-slate-500 dark:text-dark-text-secondary">
                <th className="py-3 px-4 w-10">
                  <input
                    type="checkbox"
                    checked={isAllSelected}
                    onChange={handleSelectAll}
                    className="w-4 h-4 rounded text-brand-500 border-slate-300 focus:ring-brand-500 cursor-pointer"
                  />
                </th>
                <th className="py-3 px-4 font-semibold uppercase tracking-wider">Objective</th>
                <th className="py-3 px-4 font-semibold uppercase tracking-wider">Category</th>
                <th className="py-3 px-4 font-semibold uppercase tracking-wider">Priority</th>
                <th className="py-3 px-4 font-semibold uppercase tracking-wider">Status</th>
                <th className="py-3 px-4 font-semibold uppercase tracking-wider">Due Date</th>
                <th className="py-3 px-4 font-semibold uppercase tracking-wider">Subtasks</th>
                <th className="py-3 px-4 text-right font-semibold uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-dark-border/40">
              {tasks.map((task) => {
                const isSelected = selectedIds.includes(task.id)
                const isOverdue = isTaskOverdue(task)
                const priorityProps = getPriorityBadgeProps(task.priority)
                const statusProps = getStatusBadgeProps(task.status)
                const categoryClasses = getCategoryColor(task.category)
                const completedSubs = (task.subtasks || []).filter((s) => s.completed).length
                const totalSubs = (task.subtasks || []).length

                return (
                  <tr
                    key={task.id}
                    className={`transition-colors ${
                      isSelected
                        ? 'bg-brand-500/5 dark:bg-brand-500/10'
                        : 'hover:bg-slate-50/60 dark:hover:bg-dark-surface/40'
                    }`}
                  >
                    {/* Checkbox */}
                    <td className="py-3.5 px-4">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => handleToggleSelect(task.id)}
                        className="w-4 h-4 rounded text-brand-500 border-slate-300 focus:ring-brand-500 cursor-pointer"
                      />
                    </td>

                    {/* Task Title & Completion toggle */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => onToggleComplete?.(task.id)}
                          className={`w-4 h-4 rounded-md flex items-center justify-center border transition-colors shrink-0 ${
                            task.status === 'Completed'
                              ? 'bg-emerald-500 border-emerald-500 text-white'
                              : 'border-slate-300 dark:border-dark-border hover:border-brand-500'
                          }`}
                        >
                          {task.status === 'Completed' && <CheckCircle2 className="w-3.5 h-3.5" />}
                        </button>

                        <div className="min-w-0">
                          <Link
                            to={`/tasks/${task.id}`}
                            className={`font-semibold hover:text-brand-500 transition-colors block truncate max-w-sm ${
                              task.status === 'Completed'
                                ? 'line-through text-slate-400 dark:text-dark-text-muted'
                                : 'text-slate-900 dark:text-dark-text-primary'
                            }`}
                          >
                            {task.title}
                          </Link>
                          {task.description && (
                            <p className="text-[10px] text-slate-400 truncate max-w-xs mt-0.5">
                              {task.description}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* Category */}
                    <td className="py-3.5 px-4">
                      <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-md border ${categoryClasses}`}>
                        {task.category}
                      </span>
                    </td>

                    {/* Priority */}
                    <td className="py-3.5 px-4">
                      <Badge size="sm" {...priorityProps}>
                        {task.priority}
                      </Badge>
                    </td>

                    {/* Status */}
                    <td className="py-3.5 px-4">
                      <Badge size="sm" {...statusProps}>
                        {task.status}
                      </Badge>
                    </td>

                    {/* Due Date */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-1.5 font-mono text-[11px]">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        <span className={isOverdue ? 'text-rose-500 font-bold' : 'text-slate-600 dark:text-dark-text-secondary'}>
                          {task.dueDate}
                        </span>
                      </div>
                    </td>

                    {/* Subtasks */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {totalSubs > 0 ? (
                        <div className="flex items-center gap-1.5 font-mono text-[11px] text-slate-500">
                          <ListTodo className="w-3.5 h-3.5 text-brand-500" />
                          <span>
                            {completedSubs}/{totalSubs}
                          </span>
                        </div>
                      ) : (
                        <span className="text-slate-300 dark:text-dark-border">—</span>
                      )}
                    </td>

                    {/* Actions Menu */}
                    <td className="py-3.5 px-4 text-right">
                      <Dropdown
                        align="right"
                        width="w-44"
                        trigger={
                          <button
                            type="button"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-dark-surface transition-colors"
                          >
                            <MoreVertical className="w-4 h-4" />
                          </button>
                        }
                      >
                        <div className="p-1 space-y-0.5 text-xs text-left">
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
                        </div>
                      </Dropdown>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
