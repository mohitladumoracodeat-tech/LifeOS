import { useState, useEffect } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import {
  Target,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Circle,
  Plus,
  Trash2,
  TrendingUp,
  Sparkles,
} from 'lucide-react'
import { goalService } from '../../services/goalService'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Badge } from '../../components/ui/Badge'
import { ProgressBar } from '../../components/ui/ProgressBar'
import { alertSuccess, alertError, alertConfirm } from '../../utils/alert'

export default function GoalDetailsPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [goal, setGoal] = useState(null)
  const [loading, setLoading] = useState(true)
  const [newMilestoneTitle, setNewMilestoneTitle] = useState('')

  const loadGoal = async () => {
    try {
      setLoading(true)
      const data = await goalService.getGoalById(id)
      if (!data) {
        navigate('/goals')
        return
      }
      setGoal(data)
    } catch {
      alertError('Failed to fetch goal telemetry.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadGoal()
  }, [id])

  const handleToggleMilestone = async (mId) => {
    if (!goal) return
    const updatedMilestones = (goal.milestones || []).map((m) =>
      m.id === mId ? { ...m, completed: !m.completed } : m
    )
    const completedCount = updatedMilestones.filter((m) => m.completed).length
    const computedProgress =
      updatedMilestones.length > 0
        ? Math.round((completedCount / updatedMilestones.length) * 100)
        : goal.progress

    const updated = await goalService.updateGoal(goal.id, {
      milestones: updatedMilestones,
      progress: computedProgress,
    })
    setGoal(updated)
  }

  const handleAddMilestone = async (e) => {
    e.preventDefault()
    if (!newMilestoneTitle.trim() || !goal) return
    const newM = {
      id: `m-${Date.now().toString(36)}`,
      title: newMilestoneTitle.trim(),
      completed: false,
    }
    const updatedMilestones = [...(goal.milestones || []), newM]
    const completedCount = updatedMilestones.filter((m) => m.completed).length
    const computedProgress = Math.round((completedCount / updatedMilestones.length) * 100)

    const updated = await goalService.updateGoal(goal.id, {
      milestones: updatedMilestones,
      progress: computedProgress,
    })
    setGoal(updated)
    setNewMilestoneTitle('')
    alertSuccess('Milestone Added', 'New tactical step mapped.')
  }

  const handleUpdateProgress = async (newVal) => {
    const val = Math.min(100, Math.max(0, newVal))
    const updated = await goalService.updateGoal(goal.id, { progress: val })
    setGoal(updated)
  }

  const handleDelete = async () => {
    const confirmed = await alertConfirm('Delete Goal Vector', 'Are you sure you want to delete this goal?')
    if (confirmed) {
      await goalService.deleteGoal(goal.id)
      alertSuccess('Goal Deleted', 'Objective vector removed.')
      navigate('/goals')
    }
  }

  if (loading || !goal) {
    return <div className="text-center py-20 text-muted-foreground font-mono">Synchronizing Goal Horizon...</div>
  }

  return (
    <div className="space-y-8 animate-fade-in max-w-4xl mx-auto">
      {/* Top Navigation */}
      <div className="flex items-center justify-between border-b border-border/40 pb-4">
        <Link
          to="/goals"
          className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Goals Matrix</span>
        </Link>
        <Button
          variant="outline"
          size="sm"
          onClick={handleDelete}
          className="text-destructive hover:bg-destructive/10 border-destructive/20"
        >
          <Trash2 className="w-4 h-4 mr-1.5" />
          Delete
        </Button>
      </div>

      {/* Goal Header Card */}
      <Card className="p-6 bg-card/70 backdrop-blur-sm border-border/60">
        <div className="flex flex-wrap items-center gap-2 mb-3">
          <Badge className="bg-primary/10 text-primary border-primary/20">{goal.category}</Badge>
          <Badge variant="secondary" className="font-mono">{goal.tier}</Badge>
          <span className="text-xs text-muted-foreground flex items-center gap-1 font-mono ml-auto">
            <Calendar className="w-3.5 h-3.5" />
            Target: {goal.targetDate}
          </span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-foreground">{goal.title}</h1>
        {goal.description && (
          <p className="text-sm text-muted-foreground mt-3 leading-relaxed">{goal.description}</p>
        )}

        <div className="mt-8 pt-6 border-t border-border/40">
          <div className="flex items-center justify-between text-sm font-semibold mb-2">
            <span className="text-muted-foreground flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-primary" />
              Horizon Trajectory
            </span>
            <span className="font-mono text-primary text-base font-bold">{goal.progress}%</span>
          </div>
          <ProgressBar value={goal.progress} className="h-3" />

          {/* Quick Increment buttons */}
          <div className="flex items-center gap-2 mt-4">
            <span className="text-xs text-muted-foreground">Quick calibration:</span>
            {[25, 50, 75, 100].map((step) => (
              <button
                key={step}
                onClick={() => handleUpdateProgress(step)}
                className={`px-2.5 py-1 text-xs rounded-lg font-mono border transition-all ${
                  goal.progress === step
                    ? 'bg-primary text-primary-foreground border-primary'
                    : 'border-border/60 hover:bg-muted text-foreground'
                }`}
              >
                {step}%
              </button>
            ))}
          </div>
        </div>
      </Card>

      {/* Milestones Section */}
      <Card className="p-6 bg-card/70 backdrop-blur-sm border-border/60">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-primary" />
            <span>Tactical Milestones</span>
          </h2>
          <span className="text-xs font-mono text-muted-foreground">
            {(goal.milestones || []).filter((m) => m.completed).length} / {(goal.milestones || []).length} completed
          </span>
        </div>

        <div className="space-y-2 mb-6">
          {(goal.milestones || []).map((milestone) => (
            <div
              key={milestone.id}
              onClick={() => handleToggleMilestone(milestone.id)}
              className={`flex items-center justify-between p-3.5 rounded-xl border transition-all cursor-pointer ${
                milestone.completed
                  ? 'bg-primary/5 border-primary/20 text-muted-foreground'
                  : 'bg-card border-border/60 hover:border-primary/40 text-foreground'
              }`}
            >
              <div className="flex items-center gap-3">
                {milestone.completed ? (
                  <CheckCircle2 className="w-5 h-5 text-primary shrink-0" />
                ) : (
                  <Circle className="w-5 h-5 text-muted-foreground shrink-0" />
                )}
                <span className={`text-sm ${milestone.completed ? 'line-through text-muted-foreground' : 'font-medium'}`}>
                  {milestone.title}
                </span>
              </div>
            </div>
          ))}

          {(!goal.milestones || goal.milestones.length === 0) && (
            <p className="text-xs text-muted-foreground py-4 text-center">
              No milestones mapped yet. Add your first actionable milestone below.
            </p>
          )}
        </div>

        {/* Add Milestone Form */}
        <form onSubmit={handleAddMilestone} className="flex gap-2">
          <input
            type="text"
            placeholder="Add concrete milestone step..."
            value={newMilestoneTitle}
            onChange={(e) => setNewMilestoneTitle(e.target.value)}
            className="flex-1 bg-background border border-border/60 rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
          />
          <Button type="submit" size="sm" className="bg-primary text-primary-foreground">
            <Plus className="w-4 h-4 mr-1" />
            Add Step
          </Button>
        </form>
      </Card>
    </div>
  )
}
