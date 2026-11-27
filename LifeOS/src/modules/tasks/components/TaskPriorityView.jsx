import { Plus } from 'lucide-react'
import TaskCard from './TaskCard'

const PRIORITY_LANES = [
  { id: 'Urgent', label: 'Urgent Vectors', color: 'border-rose-500/30 text-rose-500 bg-rose-500/10' },
  { id: 'High', label: 'High Priority', color: 'border-amber-500/30 text-amber-500 bg-amber-500/10' },
  { id: 'Medium', label: 'Medium Priority', color: 'border-brand-500/30 text-brand-500 bg-brand-500/10' },
  { id: 'Low', label: 'Low / Background', color: 'border-slate-500/30 text-slate-400 bg-slate-500/10' },
]

export default function TaskPriorityView({
  tasks = [],
  onToggleComplete,
  onEdit,
  onDuplicate,
  onArchive,
  onDelete,
  onCreateWithPriority,
}) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-start">
      {PRIORITY_LANES.map((lane) => {
        const laneTasks = tasks.filter((t) => t.priority === lane.id)

        return (
          <div
            key={lane.id}
            className="flex flex-col rounded-3xl p-3.5 bg-slate-100/50 dark:bg-dark-card/50 border border-slate-200/70 dark:border-dark-border min-h-[500px]"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-2 py-1 mb-3">
              <div className="flex items-center gap-2">
                <span className={`w-2.5 h-2.5 rounded-full border ${lane.color}`} />
                <h4 className="text-xs font-bold text-slate-800 dark:text-dark-text-primary tracking-tight">
                  {lane.label}
                </h4>
                <span className="text-[10px] font-mono font-bold px-1.5 py-0.2 rounded-full bg-white dark:bg-dark-surface border border-slate-200 dark:border-dark-border text-slate-600 dark:text-dark-text-secondary">
                  {laneTasks.length}
                </span>
              </div>

              <button
                type="button"
                onClick={() => onCreateWithPriority?.(lane.id)}
                className="p-1 rounded-lg text-slate-400 hover:text-brand-500 hover:bg-white dark:hover:bg-dark-surface transition-colors"
                title={`Add ${lane.label} task`}
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            {/* Lane Tasks Stack */}
            <div className="flex-1 space-y-3 overflow-y-auto custom-scroll pr-1">
              {laneTasks.length === 0 ? (
                <div className="h-32 border border-dashed border-slate-200 dark:border-dark-border rounded-2xl flex flex-col items-center justify-center p-4 text-center">
                  <p className="text-[11px] text-slate-400">No {lane.id.toLowerCase()} priority tasks</p>
                </div>
              ) : (
                laneTasks.map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    onToggleComplete={onToggleComplete}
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
