import { useState } from 'react'
import { Plus } from 'lucide-react'
import TaskCard from './TaskCard'

const KANBAN_COLUMNS = [
  { id: 'Pending', label: 'To Do', color: 'border-slate-500/30 text-slate-600 dark:text-slate-300 bg-slate-500/10' },
  { id: 'In Progress', label: 'In Progress', color: 'border-terracotta-500/30 text-terracotta-600 dark:text-terracotta-400 bg-terracotta-500/10' },
  { id: 'Completed', label: 'Completed', color: 'border-sage-500/30 text-sage-600 dark:text-sage-400 bg-sage-500/10' },
  { id: 'Cancelled', label: 'Cancelled', color: 'border-stone-500/30 text-stone-500 bg-stone-500/10' },
]

export default function TaskKanbanView({
  tasks = [],
  onStatusChange,
  onToggleComplete,
  onEdit,
  onDuplicate,
  onArchive,
  onDelete,
  onCreateWithStatus,
}) {
  const [draggedTaskId, setDraggedTaskId] = useState(null)
  const [dragOverColumn, setDragOverColumn] = useState(null)

  const handleDragStart = (e, task) => {
    e.dataTransfer.setData('text/plain', task.id)
    setDraggedTaskId(task.id)
  }

  const handleDragOver = (e, columnId) => {
    e.preventDefault()
    if (dragOverColumn !== columnId) {
      setDragOverColumn(columnId)
    }
  }

  const handleDragLeave = (e) => {
    e.preventDefault()
  }

  const handleDrop = (e, targetStatus) => {
    e.preventDefault()
    const taskId = e.dataTransfer.getData('text/plain') || draggedTaskId
    setDragOverColumn(null)
    setDraggedTaskId(null)

    if (taskId && targetStatus) {
      onStatusChange?.(taskId, targetStatus)
    }
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-start">
      {KANBAN_COLUMNS.map((col) => {
        const columnTasks = tasks.filter((t) => t.status === col.id)
        const isHovered = dragOverColumn === col.id

        return (
          <div
            key={col.id}
            onDragOver={(e) => handleDragOver(e, col.id)}
            onDragLeave={handleDragLeave}
            onDrop={(e) => handleDrop(e, col.id)}
            className={`
              flex flex-col rounded-3xl p-3.5 transition-all duration-200 min-h-[500px]
              bg-slate-100/50 dark:bg-dark-card/50 border
              ${
                isHovered
                  ? 'border-brand-500/60 bg-brand-500/5 shadow-glow-sm scale-[1.01]'
                  : 'border-slate-200/70 dark:border-dark-border'
              }
            `}
          >
            {/* Column Header */}
            <div className="flex items-center justify-between px-2 py-1 mb-3">
              <div className="flex items-center gap-2">
                <span className={`w-2.5 h-2.5 rounded-full border ${col.color}`} />
                <h4 className="text-xs font-bold text-slate-800 dark:text-dark-text-primary tracking-tight">
                  {col.label}
                </h4>
                <span className="text-[10px] font-mono font-bold px-1.5 py-0.2 rounded-full bg-white dark:bg-dark-surface border border-slate-200 dark:border-dark-border text-slate-600 dark:text-dark-text-secondary">
                  {columnTasks.length}
                </span>
              </div>

              <button
                type="button"
                onClick={() => onCreateWithStatus?.(col.id)}
                className="p-1 rounded-lg text-slate-400 hover:text-brand-500 hover:bg-white dark:hover:bg-dark-surface transition-colors"
                title={`Add task to ${col.label}`}
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            {/* Column Task Cards Stack */}
            <div className="flex-1 space-y-3 overflow-y-auto custom-scroll pr-1">
              {columnTasks.length === 0 ? (
                <div className="h-32 border border-dashed border-slate-200 dark:border-dark-border rounded-2xl flex flex-col items-center justify-center p-4 text-center">
                  <p className="text-[11px] text-slate-400">Drag tasks here or click +</p>
                </div>
              ) : (
                columnTasks.map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    isDraggable
                    onDragStart={handleDragStart}
                    onToggleComplete={onToggleComplete}
                    onStatusChange={onStatusChange}
                    onEdit={onEdit}
                    onDuplicate={onDuplicate}
                    onArchive={onArchive}
                    onDelete={onDelete}
                  />
                ))
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}
