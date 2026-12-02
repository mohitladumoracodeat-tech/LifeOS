import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { ArrowLeft, Cpu } from 'lucide-react'
import Card from '../../components/ui/Card'
import TaskForm from '../../modules/tasks/components/TaskForm'
import { taskService } from '../../services/taskService'
import { alertSuccess, alertError } from '../../utils/alert'

export default function TaskCreatePage() {
  const navigate = useNavigate()
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (taskData) => {
    try {
      setIsSubmitting(true)
      const created = await taskService.createTask(taskData)
      alertSuccess({
        title: 'Task Created Successfully',
        text: `"${created.title}" is now tracked in your task matrix.`,
      })
      navigate('/tasks')
    } catch (err) {
      alertError({
        title: 'Error Creating Task',
        text: err.message || 'Failed to persist task data.',
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Top Breadcrumb & Action Header */}
      <div className="flex items-center justify-between">
        <Link
          to="/tasks"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-brand-500 dark:text-dark-text-muted dark:hover:text-brand-400 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Tasks Matrix
        </Link>
      </div>

      <Card
        title="Create Task Protocol"
        subtitle="Provision a comprehensive task with subtasks, schedules, and notifications"
        icon={Cpu}
        glow
      >
        <TaskForm
          onSubmit={handleSubmit}
          onCancel={() => navigate('/tasks')}
          isSubmitting={isSubmitting}
          submitLabel="Initialize Task Node"
        />
      </Card>
    </div>
  )
}
