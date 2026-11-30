import { useState, useEffect, useCallback } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import {
  ArrowLeft,
  Calendar,
  Clock,
  CheckCircle2,
  ListTodo,
  Edit2,
  Copy,
  Archive,
  Trash2,
  Repeat,
  Bell,
  Plus,
  Tag,
  Shield,
  Activity,
  History,
  FileText,
} from 'lucide-react'
import Card from '../../components/ui/Card'
import Badge from '../../components/ui/Badge'
import Button from '../../components/ui/Button'
import ProgressBar from '../../components/ui/ProgressBar'
import { LoadingState } from '../../components/ui/LoadingState'
import ErrorState from '../../components/ui/ErrorState'
import TaskFormModal from '../../modules/tasks/components/TaskFormModal'
import { taskService } from '../../services/taskService'
import {
  getPriorityBadgeProps,
  getStatusBadgeProps,
  getCategoryColor,
  isTaskOverdue,
} from '../../modules/tasks/taskUtils'
import { alertConfirm, alertSuccess, alertError } from '../../utils/alert'

export default function TaskDetailsPage() {
  const { id } = useParams()
  const navigate = useNavigate()

  const [task, setTask] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [isEditOpen, setIsEditOpen] = useState(false)
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('')

  const loadTask = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const data = await taskService.getTaskById(id)
      setTask(data)
    } catch (err) {
      setError(err.message || 'Task could not be located in local storage.')
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    loadTask()
  }, [loadTask])

  const handleToggleComplete = async () => {
    try {
      const updated = await taskService.toggleTaskCompletion(task.id)
      setTask(updated)
      alertSuccess({
        title: `Task Marked as ${updated.status}`,
        timer: 1500,
      })
    } catch (err) {
      alertError({ text: err.message })
    }
  }

  const handleToggleSubtask = async (subtaskId) => {
    try {
      const updated = await taskService.toggleSubtask(task.id, subtaskId)
      setTask(updated)
    } catch (err) {
      alertError({ text: err.message })
    }
  }

  const handleAddSubtask = async (e) => {
    e.preventDefault()
    if (!newSubtaskTitle.trim()) return

    const newSub = {
      id: `sub-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`,
      title: newSubtaskTitle.trim(),
      completed: false,
    }

    const updatedSubtasks = [...(task.subtasks || []), newSub]
    try {
      const updated = await taskService.updateTask(task.id, { subtasks: updatedSubtasks })
      setTask(updated)
      setNewSubtaskTitle('')
    } catch (err) {
      alertError({ text: err.message })
    }
  }

  const handleEditSubmit = async (formData) => {
    try {
      const updated = await taskService.updateTask(task.id, formData)
      setTask(updated)
      setIsEditOpen(false)
      alertSuccess({ title: 'Task Parameters Updated' })
    } catch (err) {
      alertError({ text: err.message })
    }
  }

  const handleDuplicate = async () => {
    try {
      const duplicated = await taskService.duplicateTask(task.id)
      alertSuccess({
        title: 'Task Cloned',
        text: `Created duplicate "${duplicated.title}".`,
      })
      navigate(`/tasks/${duplicated.id}`)
    } catch (err) {
      alertError({ text: err.message })
    }
  }

  const handleArchiveToggle = async () => {
    try {
      if (task.isArchived) {
        const restored = await taskService.restoreTask(task.id)
        setTask(restored)
        alertSuccess({ title: 'Task Restored from Archive' })
      } else {
        const archived = await taskService.archiveTask(task.id)
        setTask(archived)
        alertSuccess({ title: 'Task Transferred to Archive' })
      }
    } catch (err) {
      alertError({ text: err.message })
    }
  }

  const handleDelete = async () => {
    const res = await alertConfirm({
      title: 'Delete Task Permanently?',
      text: `Are you sure you want to erase "${task.title}" and all its activity history?`,
      confirmText: 'Yes, Delete',
    })
    if (res.isConfirmed) {
      try {
        await taskService.deleteTask(task.id)
        alertSuccess({ title: 'Task Removed from LifeOS' })
        navigate('/tasks')
      } catch (err) {
        alertError({ text: err.message })
      }
    }
  }

  if (loading) {
    return <LoadingState message="Decoupling Task Telemetry..." subtext="Accessing Local LifeOS Cache" />
  }

  if (error || !task) {
    return (
      <div className="max-w-2xl mx-auto py-12">
        <ErrorState
          title="Task Record Not Found"
          message={error || 'This task does not exist or may have been deleted.'}
          onRetry={loadTask}
        />
        <div className="mt-4 text-center">
          <Link to="/tasks">
            <Button variant="outline" size="sm" icon={ArrowLeft}>
              Return to Tasks Matrix
            </Button>
          </Link>
        </div>
      </div>
    )
  }

  const priorityProps = getPriorityBadgeProps(task.priority)
  const statusProps = getStatusBadgeProps(task.status)
  const categoryClasses = getCategoryColor(task.category)
  const isOverdue = isTaskOverdue(task)

  const completedSubtasks = (task.subtasks || []).filter((s) => s.completed).length
  const totalSubtasks = (task.subtasks || []).length
  const subtaskProgress = totalSubtasks > 0 ? Math.round((completedSubtasks / totalSubtasks) * 100) : 0

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Top Navigation & Action Controls Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-3xl bg-white/70 dark:bg-dark-card/70 border border-slate-200/80 dark:border-dark-border shadow-subtle backdrop-blur-md">
        <Link
          to="/tasks"
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-brand-500 dark:text-dark-text-muted dark:hover:text-brand-400 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Tasks Matrix
        </Link>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant={task.status === 'Completed' ? 'secondary' : 'primary'}
            onClick={handleToggleComplete}
            icon={CheckCircle2}
          >
            {task.status === 'Completed' ? 'Mark In Progress' : 'Mark Completed'}
          </Button>

          <Button size="sm" variant="outline" onClick={() => setIsEditOpen(true)} icon={Edit2}>
            Edit
          </Button>

          <Button size="sm" variant="ghost" onClick={handleDuplicate} icon={Copy} title="Duplicate Task">
            Copy
          </Button>

          <Button
            size="sm"
            variant="ghost"
            onClick={handleArchiveToggle}
            icon={Archive}
            title={task.isArchived ? 'Restore' : 'Archive'}
          >
            {task.isArchived ? 'Restore' : 'Archive'}
          </Button>

          <Button size="sm" variant="danger" onClick={handleDelete} icon={Trash2} title="Delete Task">
            Delete
          </Button>
        </div>
      </div>

      {/* Main Task Header Card */}
      <div className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-dark-card border border-slate-200/80 dark:border-dark-border shadow-subtle relative overflow-hidden">
        <div className="relative z-10 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`text-[10px] font-semibold px-2.5 py-0.5 rounded-md border ${categoryClasses}`}>
              {task.category}
            </span>
            <Badge size="sm" {...priorityProps}>
              {task.priority} Priority
            </Badge>
            <Badge size="sm" {...statusProps}>
              {task.status}
            </Badge>
            {isOverdue && (
              <Badge size="sm" variant="danger" dot>
                Overdue
              </Badge>
            )}
            {task.isArchived && (
              <Badge size="sm" variant="default">
                Archived
              </Badge>
            )}
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-dark-text-primary">
            {task.title}
          </h1>

          {task.description && (
            <p className="text-xs sm:text-sm text-slate-600 dark:text-dark-text-secondary max-w-3xl leading-relaxed">
              {task.description}
            </p>
          )}

          {/* Quick Dates Ribbon */}
          <div className="flex flex-wrap items-center gap-4 pt-2 text-xs font-mono text-slate-400">
            <div className="flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-sage-600 dark:text-sage-400" />
              <span>Due: <strong className={isOverdue ? 'text-rose-500' : 'text-slate-800 dark:text-dark-text-primary'}>{task.dueDate}</strong></span>
            </div>
            {task.startTime && (
              <div className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-slate-400" />
                <span>Window: {task.startTime} – {task.endTime || 'End of Day'}</span>
              </div>
            )}
            {task.recurrence && task.recurrence !== 'None' && (
              <div className="flex items-center gap-1.5 text-terracotta-600 dark:text-terracotta-400">
                <Repeat className="w-3.5 h-3.5" />
                <span>Repeats {task.recurrence}</span>
              </div>
            )}
            {task.reminder && task.reminder !== 'None' && (
              <div className="flex items-center gap-1.5 text-terracotta-600 dark:text-terracotta-400">
                <Bell className="w-3.5 h-3.5" />
                <span>Reminder: {task.reminder}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Grid: Details, Subtasks, Activity Timeline */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column (2 Cols): Subtasks & Notes */}
        <div className="lg:col-span-2 space-y-6">
          {/* Subtasks Checklist */}
          <Card
            title={`Subtask Checkpoints (${completedSubtasks}/${totalSubtasks})`}
            subtitle="Granular execution steps toward objective completion"
            icon={ListTodo}
            action={
              <span className="text-xs font-mono font-bold text-brand-500">
                {subtaskProgress}%
              </span>
            }
          >
            <div className="space-y-4">
              <ProgressBar value={subtaskProgress} max={100} color="brand" size="sm" />

              {/* Subtask items */}
              {totalSubtasks === 0 ? (
                <p className="text-xs text-slate-400 text-center py-4">
                  No subtasks defined for this task.
                </p>
              ) : (
                <div className="space-y-2">
                  {task.subtasks.map((st) => (
                    <div
                      key={st.id}
                      onClick={() => handleToggleSubtask(st.id)}
                      className={`flex items-center gap-3 p-3 rounded-xl border transition-all cursor-pointer ${
                        st.completed
                          ? 'bg-slate-50/50 dark:bg-dark-surface/40 border-slate-100 dark:border-dark-border/40'
                          : 'bg-white dark:bg-dark-surface/80 border-slate-200/80 dark:border-dark-border hover:border-brand-500/40'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={st.completed}
                        onChange={() => {}}
                        className="w-4 h-4 rounded text-brand-500 border-slate-300 focus:ring-brand-500 cursor-pointer"
                      />
                      <span
                        className={`text-xs font-medium flex-1 ${
                          st.completed
                            ? 'line-through text-slate-400 dark:text-dark-text-muted'
                            : 'text-slate-800 dark:text-dark-text-primary'
                        }`}
                      >
                        {st.title}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {/* Quick Add Subtask Input */}
              <form onSubmit={handleAddSubtask} className="flex items-center gap-2 pt-2">
                <input
                  type="text"
                  value={newSubtaskTitle}
                  onChange={(e) => setNewSubtaskTitle(e.target.value)}
                  placeholder="Add another checkpoint milestone..."
                  className="flex-1 bg-slate-50 dark:bg-dark-surface text-xs text-slate-900 dark:text-dark-text-primary px-3 py-2.5 rounded-xl border border-slate-200 dark:border-dark-border outline-none focus:border-brand-500"
                />
                <Button type="submit" size="sm" icon={Plus}>
                  Add
                </Button>
              </form>
            </div>
          </Card>

          {/* Notes & Execution Protocols */}
          <Card
            title="Execution Notes & Documentation"
            subtitle="Reference material, decisions, and instructions"
            icon={FileText}
          >
            {task.notes ? (
              <div className="p-4 rounded-xl bg-slate-50/70 dark:bg-dark-surface/50 border border-slate-100 dark:border-dark-border/60 text-xs text-slate-700 dark:text-dark-text-secondary leading-relaxed whitespace-pre-wrap font-sans">
                {task.notes}
              </div>
            ) : (
              <p className="text-xs text-slate-400 italic">No notes logged for this task.</p>
            )}
          </Card>
        </div>

        {/* Right Column (1 Col): Activity Timeline & System Telemetry */}
        <div className="space-y-6">
          {/* Activity Timeline */}
          <Card
            title="Activity & Audit Trail"
            subtitle="Chronological execution log"
            icon={History}
          >
            <div className="space-y-4 relative before:absolute before:inset-0 before:left-3.5 before:w-0.5 before:bg-slate-200 dark:before:bg-dark-border">
              {(task.activities || []).map((act) => {
                const date = new Date(act.timestamp)
                const formattedTime = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                const formattedDate = date.toLocaleDateString([], { month: 'short', day: 'numeric' })

                return (
                  <div key={act.id} className="relative flex items-start gap-3 pl-1">
                    <div className="w-5 h-5 rounded-full bg-brand-500 text-white flex items-center justify-center ring-4 ring-white dark:ring-dark-card z-10 shrink-0">
                      <Activity className="w-2.5 h-2.5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium text-slate-800 dark:text-dark-text-primary">
                        {act.description}
                      </p>
                      <p className="text-[10px] text-slate-400 font-mono mt-0.5">
                        {formattedDate} at {formattedTime}
                      </p>
                    </div>
                  </div>
                )
              })}
            </div>
          </Card>

          {/* Metadata Card */}
          <Card title="Task Metadata" icon={Shield}>
            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-dark-border/50">
                <span className="text-slate-400">Node Identifier</span>
                <span className="font-mono text-[11px] font-semibold text-brand-500">{task.id}</span>
              </div>
              <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-dark-border/50">
                <span className="text-slate-400">Created At</span>
                <span className="font-mono text-[11px] text-slate-700 dark:text-dark-text-secondary">
                  {new Date(task.createdAt).toLocaleDateString()}
                </span>
              </div>
              <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-dark-border/50">
                <span className="text-slate-400">Last Modified</span>
                <span className="font-mono text-[11px] text-slate-700 dark:text-dark-text-secondary">
                  {new Date(task.updatedAt).toLocaleDateString()}
                </span>
              </div>
              <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-dark-border/50">
                <span className="text-slate-400">Data Persistence</span>
                <Badge size="sm" variant="neon">Local Matrix DB</Badge>
              </div>

              {/* Tags */}
              {task.tags && task.tags.length > 0 && (
                <div className="pt-2">
                  <span className="text-[11px] text-slate-400 block mb-1.5 flex items-center gap-1">
                    <Tag className="w-3 h-3" /> Associated Tags:
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {task.tags.map((t) => (
                      <span
                        key={t}
                        className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-brand-500/10 text-brand-500 border border-brand-500/20"
                      >
                        #{t}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </Card>
        </div>
      </div>

      {/* Task Edit Modal */}
      <TaskFormModal
        isOpen={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        initialData={task}
        onSubmit={handleEditSubmit}
      />
    </div>
  )
}
