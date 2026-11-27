import { useState, useMemo } from 'react'
import { useForm } from 'react-hook-form'
import {
  Plus,
  Trash2,
  Calendar,
  Clock,
  Tag,
  CheckCircle2,
  Bell,
  Repeat,
  X,
} from 'lucide-react'
import Input from '../../../components/ui/Input'
import Select from '../../../components/ui/Select'
import Textarea from '../../../components/ui/Textarea'
import Button from '../../../components/ui/Button'
import Badge from '../../../components/ui/Badge'
import {
  taskPriorityEnum,
  taskStatusEnum,
  taskCategoryEnum,
  taskRecurrenceEnum,
  taskReminderEnum,
  taskSchema,
} from '../taskSchema'
import { getLocalDateString } from '../taskUtils'
import { alertError } from '../../../utils/alert'

export default function TaskForm({
  initialData = null,
  onSubmit,
  onCancel,
  isSubmitting = false,
  submitLabel = 'Save Task',
}) {
  const [tags, setTags] = useState(initialData?.tags || [])
  const [tagInput, setTagInput] = useState('')
  const [subtasks, setSubtasks] = useState(initialData?.subtasks || [])
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('')
  const [formErrors, setFormErrors] = useState({})

  const defaultDates = useMemo(() => {
    const today = new Date()
    const inTwoDays = new Date(today)
    inTwoDays.setDate(inTwoDays.getDate() + 2)
    return {
      startDate: getLocalDateString(today),
      dueDate: getLocalDateString(inTwoDays),
    }
  }, [])

  const {
    register,
    handleSubmit,
  } = useForm({
    defaultValues: {
      title: initialData?.title || '',
      description: initialData?.description || '',
      priority: initialData?.priority || 'Medium',
      status: initialData?.status || 'Pending',
      category: initialData?.category || 'Work',
      startDate: initialData?.startDate || defaultDates.startDate,
      dueDate: initialData?.dueDate || defaultDates.dueDate,
      startTime: initialData?.startTime || '09:00',
      endTime: initialData?.endTime || '10:00',
      recurrence: initialData?.recurrence || 'None',
      reminder: initialData?.reminder || '1h Before',
      notes: initialData?.notes || '',
    },
  })

  // Tag management
  const handleAddTag = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault()
      const trimmed = tagInput.trim().replace(/^#/, '')
      if (trimmed && !tags.includes(trimmed)) {
        setTags([...tags, trimmed])
      }
      setTagInput('')
    }
  }

  const handleRemoveTag = (tagToRemove) => {
    setTags(tags.filter((t) => t !== tagToRemove))
  }

  // Subtask management
  const handleAddSubtask = (e) => {
    e.preventDefault()
    if (!newSubtaskTitle.trim()) return
    const newSub = {
      id: `sub-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`,
      title: newSubtaskTitle.trim(),
      completed: false,
    }
    setSubtasks([...subtasks, newSub])
    setNewSubtaskTitle('')
  }

  const handleRemoveSubtask = (id) => {
    setSubtasks(subtasks.filter((s) => s.id !== id))
  }

  const handleToggleSubtask = (id) => {
    setSubtasks(
      subtasks.map((s) => (s.id === id ? { ...s, completed: !s.completed } : s))
    )
  }

  const handleFormSubmit = (data) => {
    const fullPayload = {
      ...data,
      tags,
      subtasks,
      isArchived: initialData?.isArchived || false,
    }

    try {
      const validated = taskSchema.parse(fullPayload)
      setFormErrors({})
      onSubmit(validated)
    } catch (err) {
      if (err.errors) {
        const errorMap = {}
        err.errors.forEach((e) => {
          errorMap[e.path[0]] = e.message
        })
        setFormErrors(errorMap)
        alertError({
          title: 'Validation Failed',
          text: err.errors[0]?.message || 'Please correct the highlighted fields.',
        })
      }
    }
  }

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-6">
      {/* Title & Description */}
      <div className="space-y-4">
        <Input
          label="Task Objective / Title *"
          placeholder="e.g. Calibrate telemetry ingestion pipeline"
          error={formErrors.title}
          {...register('title')}
          autoFocus
        />

        <Textarea
          label="Objective Description"
          rows={2}
          placeholder="Summarize high-level deliverables, context, or success criteria..."
          error={formErrors.description}
          {...register('description')}
        />
      </div>

      {/* Grid: Priority, Status, Category */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Select
          label="Priority Vector"
          options={taskPriorityEnum.map((p) => ({ label: `${p} Priority`, value: p }))}
          error={formErrors.priority}
          {...register('priority')}
        />

        <Select
          label="Workflow Status"
          options={taskStatusEnum.map((s) => ({ label: s, value: s }))}
          error={formErrors.status}
          {...register('status')}
        />

        <Select
          label="Life Category"
          options={taskCategoryEnum.map((c) => ({ label: c, value: c }))}
          error={formErrors.category}
          {...register('category')}
        />
      </div>

      {/* Grid: Dates & Times */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Input
          label="Start Date"
          type="date"
          icon={Calendar}
          error={formErrors.startDate}
          {...register('startDate')}
        />

        <Input
          label="Due Date *"
          type="date"
          icon={Calendar}
          error={formErrors.dueDate}
          {...register('dueDate')}
        />

        <Input
          label="Start Time"
          type="time"
          icon={Clock}
          error={formErrors.startTime}
          {...register('startTime')}
        />

        <Input
          label="End Time"
          type="time"
          icon={Clock}
          error={formErrors.endTime}
          {...register('endTime')}
        />
      </div>

      {/* Recurrence & Reminder Preference */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Select
          label="Cadence / Recurrence"
          icon={Repeat}
          options={taskRecurrenceEnum.map((r) => ({ label: r === 'None' ? 'Non-Recurring (Once)' : `Repeats ${r}`, value: r }))}
          error={formErrors.recurrence}
          {...register('recurrence')}
        />

        <Select
          label="Neural Reminder Notification"
          icon={Bell}
          options={taskReminderEnum.map((rem) => ({ label: rem === 'None' ? 'No Reminder' : `Remind ${rem}`, value: rem }))}
          error={formErrors.reminder}
          {...register('reminder')}
        />
      </div>

      {/* Subtasks Checklist Builder */}
      <div className="space-y-3 p-4 rounded-2xl bg-slate-50/70 dark:bg-dark-surface/60 border border-slate-200/80 dark:border-dark-border">
        <div className="flex items-center justify-between">
          <label className="text-xs font-semibold text-slate-700 dark:text-dark-text-secondary flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-brand-500" />
            <span>Subtask Milestones ({subtasks.length})</span>
          </label>
          {subtasks.length > 0 && (
            <span className="text-[11px] font-mono text-slate-400">
              {subtasks.filter((s) => s.completed).length} of {subtasks.length} Completed
            </span>
          )}
        </div>

        {/* Existing Subtask list */}
        {subtasks.length > 0 && (
          <div className="space-y-2 max-h-48 overflow-y-auto custom-scroll pr-1">
            {subtasks.map((st) => (
              <div
                key={st.id}
                className="flex items-center justify-between gap-3 p-2 rounded-xl bg-white dark:bg-dark-card border border-slate-200/60 dark:border-dark-border/60 group"
              >
                <label className="flex items-center gap-2.5 flex-1 min-w-0 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={st.completed}
                    onChange={() => handleToggleSubtask(st.id)}
                    className="w-4 h-4 rounded text-brand-500 border-slate-300 focus:ring-brand-500"
                  />
                  <span
                    className={`text-xs truncate ${
                      st.completed
                        ? 'line-through text-slate-400 dark:text-dark-text-muted'
                        : 'text-slate-800 dark:text-dark-text-primary'
                    }`}
                  >
                    {st.title}
                  </span>
                </label>
                <button
                  type="button"
                  onClick={() => handleRemoveSubtask(st.id)}
                  className="text-slate-400 hover:text-rose-500 transition-colors p-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Add new subtask input */}
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={newSubtaskTitle}
            onChange={(e) => setNewSubtaskTitle(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                handleAddSubtask(e)
              }
            }}
            placeholder="Add subtask checkpoint and press Enter..."
            className="flex-1 bg-white dark:bg-dark-card text-xs text-slate-900 dark:text-dark-text-primary px-3 py-2 rounded-xl border border-slate-200 dark:border-dark-border outline-none focus:border-brand-500"
          />
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={handleAddSubtask}
            icon={Plus}
          >
            Add
          </Button>
        </div>
      </div>

      {/* Tags Input */}
      <div className="space-y-2">
        <label className="block text-xs font-semibold text-slate-700 dark:text-dark-text-secondary flex items-center gap-1.5">
          <Tag className="w-3.5 h-3.5 text-brand-500" />
          <span>Tags & Labels (Press Enter or comma)</span>
        </label>
        <div className="flex flex-wrap items-center gap-1.5 p-2 rounded-xl bg-white dark:bg-dark-surface/90 border border-slate-200 dark:border-dark-border min-h-[42px]">
          {tags.map((tag) => (
            <Badge key={tag} variant="primary" size="sm" className="gap-1">
              <span>#{tag}</span>
              <button
                type="button"
                onClick={() => handleRemoveTag(tag)}
                className="hover:text-rose-400 transition-colors"
              >
                <X className="w-3 h-3" />
              </button>
            </Badge>
          ))}
          <input
            type="text"
            value={tagInput}
            onChange={(e) => setTagInput(e.target.value)}
            onKeyDown={handleAddTag}
            placeholder={tags.length === 0 ? 'Type tag name (e.g. Focus, Backend)...' : ''}
            className="flex-1 min-w-[120px] bg-transparent text-xs text-slate-900 dark:text-dark-text-primary outline-none py-1"
          />
        </div>
      </div>

      {/* Notes & Documentation */}
      <Textarea
        label="Task Execution Notes & Protocols"
        rows={3}
        placeholder="Paste references, code snippets, checklist documentation or instructions..."
        error={formErrors.notes}
        {...register('notes')}
      />

      {/* Form Action Controls */}
      <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200/60 dark:border-white/10">
        {onCancel && (
          <Button type="button" variant="ghost" size="md" onClick={onCancel} disabled={isSubmitting}>
            Cancel
          </Button>
        )}
        <Button type="submit" size="md" isLoading={isSubmitting} icon={CheckCircle2}>
          {submitLabel}
        </Button>
      </div>
    </form>
  )
}
