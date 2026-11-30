import { useState, useEffect, useMemo, useCallback } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  Plus,
  Search,
  SlidersHorizontal,
  LayoutList,
  Kanban,
  Calendar as CalendarIcon,
  Flame,
  CheckCircle2,
  Clock,
  AlertTriangle,
  RotateCw,
  Archive,
  X,
  Filter,
} from 'lucide-react'
import Card from '../../components/ui/Card'
import Button from '../../components/ui/Button'
import Badge from '../../components/ui/Badge'
import ProgressBar from '../../components/ui/ProgressBar'
import { LoadingState } from '../../components/ui/LoadingState'
import TaskListView from '../../modules/tasks/components/TaskListView'
import TaskKanbanView from '../../modules/tasks/components/TaskKanbanView'
import TaskCalendarView from '../../modules/tasks/components/TaskCalendarView'
import TaskPriorityView from '../../modules/tasks/components/TaskPriorityView'
import TaskFormModal from '../../modules/tasks/components/TaskFormModal'
import { taskService } from '../../services/taskService'
import {
  calculateTaskStats,
  filterTasks,
  sortTasks,
} from '../../modules/tasks/taskUtils'
import {
  taskPriorityEnum,
  taskStatusEnum,
  taskCategoryEnum,
} from '../../modules/tasks/taskSchema'
import { alertConfirm, alertSuccess, alertError } from '../../utils/alert'

export default function TasksPage({ initialView = 'list' }) {
  const location = useLocation()

  // Infer view from route (e.g. /tasks/board -> kanban)
  const defaultView = location.pathname.includes('/board') ? 'kanban' : initialView

  const [view, setView] = useState(defaultView)
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)

  // Filters State
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [priorityFilter, setPriorityFilter] = useState('All')
  const [categoryFilter, setCategoryFilter] = useState('All')
  const [dateRangeFilter, setDateRangeFilter] = useState('All')
  const [sortBy, setSortBy] = useState('dueDate_asc')
  const [includeArchived, setIncludeArchived] = useState(false)
  const [showFiltersPanel, setShowFiltersPanel] = useState(false)

  // Modal State
  const [isFormModalOpen, setIsFormModalOpen] = useState(false)
  const [editingTask, setEditingTask] = useState(null)
  const [createPreselect, setCreatePreselect] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Load all tasks from service
  const loadTasks = useCallback(async () => {
    try {
      setLoading(true)
      const data = await taskService.getTasks()
      setTasks(data)
    } catch (err) {
      alertError({ text: err.message })
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadTasks()
    window.addEventListener('lifeos-tasks-changed', loadTasks)
    return () => window.removeEventListener('lifeos-tasks-changed', loadTasks)
  }, [loadTasks])

  // Derive live statistics strictly from stored task data
  const stats = useMemo(() => calculateTaskStats(tasks), [tasks])

  // Filter & Sort
  const processedTasks = useMemo(() => {
    const filtered = filterTasks(tasks, {
      search,
      status: statusFilter,
      priority: priorityFilter,
      category: categoryFilter,
      dateRange: dateRangeFilter,
      includeArchived,
    })
    return sortTasks(filtered, sortBy)
  }, [tasks, search, statusFilter, priorityFilter, categoryFilter, dateRangeFilter, sortBy, includeArchived])

  // Handlers
  const handleToggleComplete = async (taskId) => {
    try {
      const updated = await taskService.toggleTaskCompletion(taskId)
      setTasks((prev) => prev.map((t) => (t.id === taskId ? updated : t)))
      alertSuccess({
        title: `Task status: ${updated.status}`,
        timer: 1500,
      })
    } catch (err) {
      alertError({ text: err.message })
    }
  }

  const handleStatusChange = async (taskId, newStatus) => {
    try {
      const updated = await taskService.updateTask(taskId, { status: newStatus })
      setTasks((prev) => prev.map((t) => (t.id === taskId ? updated : t)))
      alertSuccess({
        title: `Moved to ${newStatus}`,
        timer: 1500,
      })
    } catch (err) {
      alertError({ text: err.message })
    }
  }

  const handleEditClick = (task) => {
    setEditingTask(task)
    setIsFormModalOpen(true)
  }

  const handleDuplicateClick = async (taskId) => {
    try {
      const duplicated = await taskService.duplicateTask(taskId)
      setTasks((prev) => [duplicated, ...prev])
      alertSuccess({
        title: 'Task Duplicated',
        text: `Created copy "${duplicated.title}".`,
      })
    } catch (err) {
      alertError({ text: err.message })
    }
  }

  const handleArchiveClick = async (taskId) => {
    try {
      const target = tasks.find((t) => t.id === taskId)
      if (target?.isArchived) {
        const restored = await taskService.restoreTask(taskId)
        setTasks((prev) => prev.map((t) => (t.id === taskId ? restored : t)))
        alertSuccess({ title: 'Task Restored' })
      } else {
        const archived = await taskService.archiveTask(taskId)
        setTasks((prev) => prev.map((t) => (t.id === taskId ? archived : t)))
        alertSuccess({ title: 'Task Archived' })
      }
    } catch (err) {
      alertError({ text: err.message })
    }
  }

  const handleDeleteClick = async (taskId) => {
    const res = await alertConfirm({
      title: 'Erase Task Permanently?',
      text: 'This operation will remove the task node and its subtask activity permanently.',
      confirmText: 'Delete Permanently',
    })
    if (res.isConfirmed) {
      try {
        await taskService.deleteTask(taskId)
        setTasks((prev) => prev.filter((t) => t.id !== taskId))
        alertSuccess({ title: 'Task Deleted' })
      } catch (err) {
        alertError({ text: err.message })
      }
    }
  }

  // Bulk operations
  const handleBulkComplete = async (ids) => {
    try {
      await taskService.bulkUpdateStatus(ids, 'Completed')
      await loadTasks()
      alertSuccess({ title: `${ids.length} Tasks Marked Completed` })
    } catch (err) {
      alertError({ text: err.message })
    }
  }

  const handleBulkArchive = async (ids) => {
    try {
      await taskService.bulkArchive(ids)
      await loadTasks()
      alertSuccess({ title: `${ids.length} Tasks Archived` })
    } catch (err) {
      alertError({ text: err.message })
    }
  }

  const handleBulkDelete = async (ids) => {
    const res = await alertConfirm({
      title: `Delete ${ids.length} Tasks?`,
      text: 'This batch operation cannot be undone.',
      confirmText: 'Delete Selected',
    })
    if (res.isConfirmed) {
      try {
        await taskService.bulkDelete(ids)
        await loadTasks()
        alertSuccess({ title: 'Selected Tasks Deleted' })
      } catch (err) {
        alertError({ text: err.message })
      }
    }
  }

  // Form modal submission
  const handleFormModalSubmit = async (formData) => {
    try {
      setIsSubmitting(true)
      if (editingTask) {
        const updated = await taskService.updateTask(editingTask.id, formData)
        setTasks((prev) => prev.map((t) => (t.id === editingTask.id ? updated : t)))
        alertSuccess({ title: 'Task Parameters Updated' })
      } else {
        const created = await taskService.createTask(formData)
        setTasks((prev) => [created, ...prev])
        alertSuccess({ title: 'Task Node Activated' })
      }
      setIsFormModalOpen(false)
      setEditingTask(null)
      setCreatePreselect(null)
    } catch (err) {
      alertError({ text: err.message })
    } finally {
      setIsSubmitting(false)
    }
  }

  // Pre-filled creation triggers
  const handleCreateWithStatus = (status) => {
    setEditingTask(null)
    setCreatePreselect({ status })
    setIsFormModalOpen(true)
  }

  const handleCreateWithPriority = (priority) => {
    setEditingTask(null)
    setCreatePreselect({ priority })
    setIsFormModalOpen(true)
  }

  const handleCreateForDate = (dateStr) => {
    setEditingTask(null)
    setCreatePreselect({ dueDate: dateStr })
    setIsFormModalOpen(true)
  }

  const handleOpenNewTaskModal = () => {
    setEditingTask(null)
    setCreatePreselect(null)
    setIsFormModalOpen(true)
  }

  const clearAllFilters = () => {
    setSearch('')
    setStatusFilter('All')
    setPriorityFilter('All')
    setCategoryFilter('All')
    setDateRangeFilter('All')
    setIncludeArchived(false)
  }

  const hasActiveFilters =
    search ||
    statusFilter !== 'All' ||
    priorityFilter !== 'All' ||
    categoryFilter !== 'All' ||
    dateRangeFilter !== 'All' ||
    includeArchived

  return (
    <div className="space-y-6">
      {/* Page Heading & Quick Create Button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-3xl bg-white dark:bg-dark-card border border-slate-200/80 dark:border-dark-border shadow-subtle">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-mono uppercase tracking-wider text-sage-600 dark:text-sage-400 font-bold">
              Productivity
            </span>
            <span className="text-slate-300 dark:text-dark-border">•</span>
            <span className="text-xs font-mono text-slate-400">
              Execution System
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-dark-text-primary">
            My Tasks
          </h1>
          <p className="text-xs text-slate-500 dark:text-dark-text-muted max-w-xl">
            Prioritize, track, and execute your high-leverage deliverables across list, kanban, and calendar views.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <Button
            size="md"
            onClick={handleOpenNewTaskModal}
            icon={Plus}
            className="shadow-glow-sm"
          >
            Add Task
          </Button>
          <Link to="/tasks/create">
            <Button size="md" variant="outline" className="hidden sm:inline-flex">
              Full Form
            </Button>
          </Link>
        </div>
      </div>

      {/* Derived Live Statistics Cards (5 Real Stats) */}
      <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        <Card variant="default" className="p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="font-medium">Total Tasks</span>
            <span className="p-1 rounded-lg bg-slate-500/10 text-slate-600 dark:text-slate-300">
              <CheckCircle2 className="w-3.5 h-3.5" />
            </span>
          </div>
          <p className="text-2xl font-bold font-mono text-slate-900 dark:text-dark-text-primary">
            {stats.total}
          </p>
          <p className="text-[10px] text-slate-400">Tracked in system</p>
        </Card>

        <Card variant="default" className="p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="font-medium">Completed</span>
            <span className="p-1 rounded-lg bg-sage-500/10 text-sage-600 dark:text-sage-400">
              <CheckCircle2 className="w-3.5 h-3.5" />
            </span>
          </div>
          <p className="text-2xl font-bold font-mono text-sage-600 dark:text-sage-400">
            {stats.completed}
          </p>
          <p className="text-[10px] text-sage-600/80 dark:text-sage-400/80 font-medium">
            Objectives accomplished
          </p>
        </Card>

        <Card variant="default" className="p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="font-medium">Pending Tasks</span>
            <span className="p-1 rounded-lg bg-slate-500/10 text-slate-500">
              <Clock className="w-3.5 h-3.5" />
            </span>
          </div>
          <p className="text-2xl font-bold font-mono text-slate-700 dark:text-slate-200">
            {stats.pending}
          </p>
          <p className="text-[10px] text-slate-400">
            {stats.inProgress} in execution
          </p>
        </Card>

        <Card variant="default" className="p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="font-medium">Overdue</span>
            <span className="p-1 rounded-lg bg-rose-500/10 text-rose-500">
              <AlertTriangle className="w-3.5 h-3.5" />
            </span>
          </div>
          <p className="text-2xl font-bold font-mono text-rose-500">
            {stats.overdue}
          </p>
          <p className="text-[10px] text-rose-500 font-medium">
            Requires intervention
          </p>
        </Card>

        <Card variant="default" className="col-span-2 sm:col-span-1 p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="font-medium">High Priority</span>
            <span className="p-1 rounded-lg bg-terracotta-500/10 text-terracotta-600 dark:text-terracotta-400">
              <Flame className="w-3.5 h-3.5" />
            </span>
          </div>
          <p className="text-2xl font-bold font-mono text-terracotta-600 dark:text-terracotta-400">
            {stats.highPriority}
          </p>
          <p className="text-[10px] text-terracotta-600/80 dark:text-terracotta-400/80 font-medium">
            Urgent & high leverage
          </p>
        </Card>
      </div>

      {/* Control Bar: Search, View Switcher & Advanced Filter Toggles */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 p-3.5 rounded-2xl bg-white dark:bg-dark-card border border-slate-200/80 dark:border-dark-border shadow-subtle">
        {/* Search Input */}
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tasks by title, tag, or description..."
            className="w-full bg-slate-50 dark:bg-dark-surface text-xs text-slate-900 dark:text-dark-text-primary pl-9 pr-8 py-2 rounded-xl border border-slate-200/80 dark:border-dark-border outline-none focus:border-sage-500"
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* View Switcher Tabs */}
        <div className="flex items-center p-1 rounded-xl bg-slate-100 dark:bg-dark-surface border border-slate-200/80 dark:border-dark-border shrink-0">
          <button
            type="button"
            data-view="list"
            onClick={() => setView('list')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              view === 'list'
                ? 'bg-white dark:bg-dark-card text-sage-600 dark:text-sage-400 shadow-sm border border-slate-200/60 dark:border-white/10'
                : 'text-slate-500 dark:text-dark-text-muted hover:text-slate-800 dark:hover:text-white'
            }`}
          >
            <LayoutList className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">List</span>
          </button>

          <button
            type="button"
            data-view="kanban"
            onClick={() => setView('kanban')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              view === 'kanban'
                ? 'bg-white dark:bg-dark-card text-sage-600 dark:text-sage-400 shadow-sm border border-slate-200/60 dark:border-white/10'
                : 'text-slate-500 dark:text-dark-text-muted hover:text-slate-800 dark:hover:text-white'
            }`}
          >
            <Kanban className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Kanban</span>
          </button>

          <button
            type="button"
            data-view="calendar"
            onClick={() => setView('calendar')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              view === 'calendar'
                ? 'bg-white dark:bg-dark-card text-sage-600 dark:text-sage-400 shadow-sm border border-slate-200/60 dark:border-white/10'
                : 'text-slate-500 dark:text-dark-text-muted hover:text-slate-800 dark:hover:text-white'
            }`}
          >
            <CalendarIcon className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Calendar</span>
          </button>

          <button
            type="button"
            data-view="priority"
            onClick={() => setView('priority')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              view === 'priority'
                ? 'bg-white dark:bg-dark-card text-sage-600 dark:text-sage-400 shadow-sm border border-slate-200/60 dark:border-white/10'
                : 'text-slate-500 dark:text-dark-text-muted hover:text-slate-800 dark:hover:text-white'
            }`}
          >
            <Flame className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Priority</span>
          </button>
        </div>

        {/* Filter Toggle & Refresh Button */}
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant={showFiltersPanel ? 'primary' : 'secondary'}
            onClick={() => setShowFiltersPanel(!showFiltersPanel)}
            icon={SlidersHorizontal}
          >
            Filters {hasActiveFilters && '•'}
          </Button>

          <button
            type="button"
            onClick={loadTasks}
            className="p-2 rounded-xl text-slate-400 hover:text-sage-600 hover:bg-slate-100 dark:hover:bg-dark-surface transition-colors"
            title="Refresh Task Telemetry"
          >
            <RotateCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Quick Filter Pills Row */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
        {[
          { label: 'All Tasks', status: 'All', dateRange: 'All' },
          { label: 'Today', status: 'All', dateRange: 'Today' },
          { label: 'Upcoming', status: 'All', dateRange: 'This Week' },
          { label: 'Overdue', status: 'All', dateRange: 'Overdue' },
          { label: 'Completed', status: 'Completed', dateRange: 'All' },
          { label: 'Pending', status: 'Pending', dateRange: 'All' },
        ].map((pill) => {
          const isActive =
            statusFilter === pill.status && dateRangeFilter === pill.dateRange
          return (
            <button
              key={pill.label}
              type="button"
              onClick={() => {
                setStatusFilter(pill.status)
                setDateRangeFilter(pill.dateRange)
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all border ${
                isActive
                  ? 'bg-sage-600 text-white border-sage-600 shadow-sm'
                  : 'bg-white dark:bg-dark-card text-slate-600 dark:text-dark-text-secondary border-slate-200/80 dark:border-dark-border hover:border-sage-500/50'
              }`}
            >
              {pill.label}
            </button>
          )
        })}
      </div>

      {/* Advanced Collapsible Filter Panel */}
      {showFiltersPanel && (
        <div className="p-4 rounded-2xl bg-white dark:bg-dark-card border border-slate-200/80 dark:border-dark-border shadow-subtle animate-in slide-in-from-top-2 duration-200 space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-dark-border/60">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-dark-text-primary">
              <Filter className="w-3.5 h-3.5 text-brand-500" />
              <span>Telemetry Filter Parameters</span>
            </div>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="text-xs text-brand-500 hover:underline font-semibold"
              >
                Reset All Filters
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 text-xs">
            {/* Status Filter */}
            <div>
              <label className="block text-[10px] font-semibold text-slate-400 mb-1">Status</label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full bg-slate-50 dark:bg-dark-surface p-2 rounded-xl border border-slate-200 dark:border-dark-border outline-none"
              >
                <option value="All">All Statuses</option>
                {taskStatusEnum.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            {/* Priority Filter */}
            <div>
              <label className="block text-[10px] font-semibold text-slate-400 mb-1">Priority</label>
              <select
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
                className="w-full bg-slate-50 dark:bg-dark-surface p-2 rounded-xl border border-slate-200 dark:border-dark-border outline-none"
              >
                <option value="All">All Priorities</option>
                {taskPriorityEnum.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>

            {/* Category Filter */}
            <div>
              <label className="block text-[10px] font-semibold text-slate-400 mb-1">Category</label>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="w-full bg-slate-50 dark:bg-dark-surface p-2 rounded-xl border border-slate-200 dark:border-dark-border outline-none"
              >
                <option value="All">All Categories</option>
                {taskCategoryEnum.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            {/* Date Range Filter */}
            <div>
              <label className="block text-[10px] font-semibold text-slate-400 mb-1">Timeline</label>
              <select
                value={dateRangeFilter}
                onChange={(e) => setDateRangeFilter(e.target.value)}
                className="w-full bg-slate-50 dark:bg-dark-surface p-2 rounded-xl border border-slate-200 dark:border-dark-border outline-none"
              >
                <option value="All">All Dates</option>
                <option value="Today">Due Today</option>
                <option value="This Week">Due This Week</option>
                <option value="Overdue">Overdue Only</option>
              </select>
            </div>

            {/* Sort Order */}
            <div>
              <label className="block text-[10px] font-semibold text-slate-400 mb-1">Sorting Order</label>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="w-full bg-slate-50 dark:bg-dark-surface p-2 rounded-xl border border-slate-200 dark:border-dark-border outline-none"
              >
                <option value="dueDate_asc">Due Date (Earliest First)</option>
                <option value="dueDate_desc">Due Date (Latest First)</option>
                <option value="priority_desc">Priority (Urgent First)</option>
                <option value="priority_asc">Priority (Low First)</option>
                <option value="title_asc">Title (A – Z)</option>
                <option value="createdAt_desc">Recently Created</option>
              </select>
            </div>
          </div>

          {/* Archive Toggle checkbox */}
          <div className="pt-2 flex items-center gap-2">
            <label className="flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-dark-text-secondary cursor-pointer">
              <input
                type="checkbox"
                checked={includeArchived}
                onChange={(e) => setIncludeArchived(e.target.checked)}
                className="w-4 h-4 rounded text-brand-500 border-slate-300 focus:ring-brand-500"
              />
              <Archive className="w-3.5 h-3.5 text-slate-400" />
              <span>Show Archived Tasks Only</span>
            </label>
          </div>
        </div>
      )}

      {/* Main View Area */}
      {loading ? (
        <LoadingState message="Synchronizing Task Matrix..." subtext="Querying Local Storage Engine" />
      ) : (
        <div>
          {view === 'list' && (
            <TaskListView
              tasks={processedTasks}
              onToggleComplete={handleToggleComplete}
              onEdit={handleEditClick}
              onDuplicate={handleDuplicateClick}
              onArchive={handleArchiveClick}
              onDelete={handleDeleteClick}
              onBulkComplete={handleBulkComplete}
              onBulkArchive={handleBulkArchive}
              onBulkDelete={handleBulkDelete}
              onCreateClick={handleOpenNewTaskModal}
            />
          )}

          {view === 'kanban' && (
            <TaskKanbanView
              tasks={processedTasks}
              onStatusChange={handleStatusChange}
              onToggleComplete={handleToggleComplete}
              onEdit={handleEditClick}
              onDuplicate={handleDuplicateClick}
              onArchive={handleArchiveClick}
              onDelete={handleDeleteClick}
              onCreateWithStatus={handleCreateWithStatus}
            />
          )}

          {view === 'calendar' && (
            <TaskCalendarView
              tasks={processedTasks}
              onCreateForDate={handleCreateForDate}
            />
          )}

          {view === 'priority' && (
            <TaskPriorityView
              tasks={processedTasks}
              onToggleComplete={handleToggleComplete}
              onEdit={handleEditClick}
              onDuplicate={handleDuplicateClick}
              onArchive={handleArchiveClick}
              onDelete={handleDeleteClick}
              onCreateWithPriority={handleCreateWithPriority}
            />
          )}
        </div>
      )}

      {/* Reusable Create/Edit Task Modal */}
      <TaskFormModal
        isOpen={isFormModalOpen}
        onClose={() => {
          setIsFormModalOpen(false)
          setEditingTask(null)
          setCreatePreselect(null)
        }}
        initialData={editingTask || createPreselect}
        onSubmit={handleFormModalSubmit}
        isSubmitting={isSubmitting}
      />
    </div>
  )
}
