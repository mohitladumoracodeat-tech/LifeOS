import { useState, useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import {
  Target,
  Plus,
  TrendingUp,
  Calendar,
  CheckCircle2,
  Clock,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  Trash2,
  Filter,
  Search,
} from 'lucide-react'
import { goalService } from '../../services/goalService'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Badge } from '../../components/ui/Badge'
import { ProgressBar } from '../../components/ui/ProgressBar'
import { Modal } from '../../components/ui/Modal'
import { Input } from '../../components/ui/Input'
import { Select } from '../../components/ui/Select'
import { alertConfirm, alertSuccess, alertError } from '../../utils/alert'

function getGoalPriorityLevel(goal) {
  const raw = String(goal.priority || goal.tier || '').toLowerCase()
  if (raw.includes('high') || raw.includes('p1')) return 'High'
  if (raw.includes('medium') || raw.includes('p2')) return 'Medium'
  if (raw.includes('low') || raw.includes('p3')) return 'Low'
  return 'High'
}

function GoalPrioritySlider({ title, subtitle, items, emptyText, onDelete }) {
  const scrollRef = useRef(null)

  const scrollByAmount = (dir) => {
    if (!scrollRef.current) return
    scrollRef.current.scrollBy({ left: dir * 360, behavior: 'smooth' })
  }

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg sm:text-xl font-bold tracking-tight text-foreground">{title}</h2>
            <Badge variant="secondary" className="text-xs font-mono">
              {items.length}
            </Badge>
          </div>
          {subtitle && <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>}
        </div>

        {items.length > 0 && (
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => scrollByAmount(-1)}
              className="p-2 rounded-xl border border-border bg-card hover:bg-muted text-foreground transition-colors"
              aria-label={`Scroll ${title} left`}
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollByAmount(1)}
              className="p-2 rounded-xl border border-border bg-card hover:bg-muted text-foreground transition-colors"
              aria-label={`Scroll ${title} right`}
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {items.length === 0 ? (
        <div className="text-center py-12 border border-dashed border-border/60 rounded-2xl bg-card/20">
          <Target className="w-10 h-10 text-muted-foreground mx-auto mb-2.5 opacity-40" />
          <h3 className="text-sm font-semibold text-foreground">{emptyText}</h3>
          <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
            Create a goal with this priority or adjust your active filters.
          </p>
        </div>
      ) : (
        <div
          ref={scrollRef}
          className="flex gap-4 overflow-x-auto pb-3 snap-x snap-mandatory scroll-smooth"
        >
          {items.map((goal) => (
            <Card
              key={goal.id}
              className="w-[272px] sm:w-[330px] md:w-[360px] shrink-0 snap-start p-5 bg-card/70 backdrop-blur-sm border-border/60 hover:border-primary/40 transition-all shadow-sm hover:shadow-md flex flex-col justify-between group"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge variant="outline" className="text-xs bg-primary/10 text-primary border-primary/20">
                      {goal.category}
                    </Badge>
                    <Badge variant="secondary" className="text-xs font-mono">
                      {goal.tier || goal.priority || 'P1 High'}
                    </Badge>
                    <span className="text-xs text-muted-foreground flex items-center gap-1 font-mono">
                      <Calendar className="w-3.5 h-3.5" />
                      {goal.targetDate}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDelete(goal.id, goal.title)}
                    className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive transition-all p-1"
                    title="Delete goal"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <Link to={`/goals/${goal.id}`} className="block group-hover:text-primary transition-colors mt-3">
                  <h3 className="text-lg font-bold tracking-tight text-foreground flex items-center gap-2">
                    <span className="truncate">{goal.title}</span>
                    <ChevronRight className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-all -translate-x-1 group-hover:translate-x-0 shrink-0" />
                  </h3>
                </Link>
                {goal.description && (
                  <p className="text-xs text-muted-foreground mt-2 line-clamp-2">
                    {goal.description}
                  </p>
                )}
              </div>

              <div className="mt-6 pt-4 border-t border-border/40">
                <div className="flex items-center justify-between text-xs font-medium mb-2">
                  <span className="text-muted-foreground">Vector Trajectory</span>
                  <span className="font-mono text-primary font-bold">{goal.progress}%</span>
                </div>
                <ProgressBar value={goal.progress} className="h-2" />
              </div>
            </Card>
          ))}
        </div>
      )}
    </section>
  )
}

export default function GoalsPage() {
  const [goals, setGoals] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('All')
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [newGoal, setNewGoal] = useState({
    title: '',
    category: 'Career',
    progress: 0,
    targetDate: '2026-12-31',
    tier: 'P1 High',
    description: '',
  })

  const loadGoals = async () => {
    try {
      setLoading(true)
      const data = await goalService.getGoals()
      setGoals(data)
    } catch {
      alertError('Failed to load goals.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadGoals()
    const handleChanged = () => loadGoals()
    window.addEventListener('lifeos-goals-changed', handleChanged)
    return () => window.removeEventListener('lifeos-goals-changed', handleChanged)
  }, [])

  const handleCreate = async (e) => {
    e.preventDefault()
    if (!newGoal.title.trim()) return
    try {
      await goalService.createGoal(newGoal)
      setIsModalOpen(false)
      setNewGoal({
        title: '',
        category: 'Career',
        progress: 0,
        targetDate: '2026-12-31',
        tier: 'P1 High',
        description: '',
      })
      alertSuccess('Goal Created', 'Your strategic objective vector is now active.')
      loadGoals()
    } catch (err) {
      alertError('Creation Failed', err.message)
    }
  }

  const handleDelete = async (id, title) => {
    const confirmed = await alertConfirm(
      'Archive Goal Vector?',
      `Are you sure you want to delete "${title}"?`
    )
    if (confirmed) {
      await goalService.deleteGoal(id)
      alertSuccess('Goal Deleted', 'Objective vector removed.')
      loadGoals()
    }
  }

  const stats = goalService.calculateStats(goals)

  const filtered = goals.filter((g) => {
    const matchesSearch = g.title.toLowerCase().includes(search.toLowerCase())
    const matchesCategory = categoryFilter === 'All' || g.category === categoryFilter
    return matchesSearch && matchesCategory
  })

  const highGoals = filtered.filter((g) => getGoalPriorityLevel(g) === 'High')
  const mediumGoals = filtered.filter((g) => getGoalPriorityLevel(g) === 'Medium')
  const lowGoals = filtered.filter((g) => getGoalPriorityLevel(g) === 'Low')

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border/40 pb-6">
        <div>
          <div className="flex items-center gap-2 text-primary font-mono text-xs uppercase tracking-wider mb-1">
            <Target className="w-4 h-4" />
            <span>Strategic Horizons & OKRs</span>
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-foreground">
            Goals & Milestones
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Track multi-horizon vision mapping, quarterly milestones, and success trajectory metrics.
          </p>
        </div>
        <Button
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-2 bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg shadow-primary/20"
        >
          <Plus className="w-4 h-4" />
          <span>New Goal Vector</span>
        </Button>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="p-4 bg-card/60 backdrop-blur-sm border-border/50">
          <div className="flex items-center justify-between text-muted-foreground text-xs">
            <span>Total Horizons</span>
            <Target className="w-4 h-4 text-primary" />
          </div>
          <div className="text-2xl font-black mt-2 text-foreground">{stats.total}</div>
        </Card>
        <Card className="p-4 bg-card/60 backdrop-blur-sm border-border/50">
          <div className="flex items-center justify-between text-muted-foreground text-xs">
            <span>Active Pursuits</span>
            <TrendingUp className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-black mt-2 text-foreground">{stats.active}</div>
        </Card>
        <Card className="p-4 bg-card/60 backdrop-blur-sm border-border/50">
          <div className="flex items-center justify-between text-muted-foreground text-xs">
            <span>Completed</span>
            <CheckCircle2 className="w-4 h-4 text-blue-500" />
          </div>
          <div className="text-2xl font-black mt-2 text-foreground">{stats.completed}</div>
        </Card>
        <Card className="p-4 bg-card/60 backdrop-blur-sm border-border/50">
          <div className="flex items-center justify-between text-muted-foreground text-xs">
            <span>Mean Velocity</span>
            <Sparkles className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-black mt-2 text-foreground">{stats.avgProgress}%</div>
        </Card>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search objectives..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-background border border-border/60 rounded-xl pl-9 pr-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
          />
        </div>
        <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto pb-2 sm:pb-0">
          {['All', 'Career', 'Health', 'Learning', 'Wellness'].map((cat) => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                categoryFilter === cat
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'bg-muted/50 text-muted-foreground hover:bg-muted'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Section 1: High Priority Goals */}
      <div className="space-y-8">
        <GoalPrioritySlider
          title="High Priority Goals"
          subtitle="Top-priority strategic objectives"
          items={highGoals}
          emptyText="No High Priority Goals"
          onDelete={handleDelete}
        />

        {/* Section 2: Medium & Low Priority Goals */}
        <GoalPrioritySlider
          title="Medium & Low Priority Goals"
          subtitle="Steady-progress and long-horizon objectives"
          items={[...mediumGoals, ...lowGoals]}
          emptyText="No Medium or Low Priority Goals"
          onDelete={handleDelete}
        />
      </div>

      {/* Create Modal */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Create New Goal Vector">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="text-xs font-medium text-foreground block mb-1">Objective Title</label>
            <Input
              required
              value={newGoal.title}
              onChange={(e) => setNewGoal({ ...newGoal, title: e.target.value })}
              placeholder="e.g. Master Distributed Systems Architecture"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium text-foreground block mb-1">Category</label>
              <select
                className="w-full bg-background border border-border/60 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                value={newGoal.category}
                onChange={(e) => setNewGoal({ ...newGoal, category: e.target.value })}
              >
                <option value="Career">Career</option>
                <option value="Health">Health</option>
                <option value="Learning">Learning</option>
                <option value="Wellness">Wellness</option>
                <option value="Finance">Finance</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-foreground block mb-1">Priority Tier</label>
              <select
                className="w-full bg-background border border-border/60 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                value={newGoal.tier}
                onChange={(e) => setNewGoal({ ...newGoal, tier: e.target.value })}
              >
                <option value="P1 High">P1 High</option>
                <option value="P2 Medium">P2 Medium</option>
                <option value="P3 Low">P3 Low</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium text-foreground block mb-1">Target Date</label>
              <Input
                type="date"
                value={newGoal.targetDate}
                onChange={(e) => setNewGoal({ ...newGoal, targetDate: e.target.value })}
              />
            </div>
            <div>
              <label className="text-xs font-medium text-foreground block mb-1">Initial Progress (%)</label>
              <Input
                type="number"
                min="0"
                max="100"
                value={newGoal.progress}
                onChange={(e) => setNewGoal({ ...newGoal, progress: e.target.value })}
              />
            </div>
          </div>
          <div>
            <label className="text-xs font-medium text-foreground block mb-1">Strategic Description</label>
            <textarea
              rows="3"
              className="w-full bg-background border border-border/60 rounded-xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
              value={newGoal.description}
              onChange={(e) => setNewGoal({ ...newGoal, description: e.target.value })}
              placeholder="Context, milestones, and success criteria..."
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" className="bg-primary text-primary-foreground">
              Initialize Goal
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
