import { useState, useEffect } from 'react'
import {
  Bell,
  Plus,
  CheckCircle2,
  Circle,
  Clock,
  Trash2,
  Calendar,
} from 'lucide-react'
import { reminderService } from '../../services/reminderService'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Badge } from '../../components/ui/Badge'
import { Modal } from '../../components/ui/Modal'
import { Input } from '../../components/ui/Input'
import { alertConfirm, alertSuccess, alertError } from '../../utils/alert'

export default function RemindersPage() {
  const [reminders, setReminders] = useState([])
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [newReminder, setNewReminder] = useState({
    title: '',
    dueTime: '12:00 PM',
    dueDate: 'Today',
    priority: 'medium',
  })

  const loadReminders = async () => {
    const data = await reminderService.getReminders()
    setReminders(data)
  }

  useEffect(() => {
    loadReminders()
    const handleChanged = () => loadReminders()
    window.addEventListener('lifeos-reminders-changed', handleChanged)
    return () => window.removeEventListener('lifeos-reminders-changed', handleChanged)
  }, [])

  const handleCreate = async (e) => {
    e.preventDefault()
    if (!newReminder.title.trim()) return
    try {
      await reminderService.createReminder(newReminder)
      setIsModalOpen(false)
      setNewReminder({ title: '', dueTime: '12:00 PM', dueDate: 'Today', priority: 'medium' })
      alertSuccess('Reminder Set', 'Time-sensitive trigger scheduled.')
      loadReminders()
    } catch (err) {
      alertError('Failed to set reminder.')
    }
  }

  const handleToggle = async (id) => {
    await reminderService.toggleReminder(id)
    loadReminders()
  }

  const handleDelete = async (id, title) => {
    const confirmed = await alertConfirm('Delete Reminder?', `Remove "${title}"?`)
    if (confirmed) {
      await reminderService.deleteReminder(id)
      alertSuccess('Removed', 'Reminder cleared.')
      loadReminders()
    }
  }

  return (
    <div className="space-y-8 animate-fade-in max-w-4xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border/40 pb-6">
        <div>
          <div className="flex items-center gap-2 text-primary font-mono text-xs uppercase tracking-wider mb-1">
            <Bell className="w-4 h-4" />
            <span>Time-Sensitive Prompts & Triggers</span>
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-foreground">
            Reminders & Alarms
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Time-sensitive neural prompts, recurring alarms, and context alerts.
          </p>
        </div>
        <Button onClick={() => setIsModalOpen(true)} className="bg-primary text-primary-foreground">
          <Plus className="w-4 h-4 mr-1.5" />
          <span>Set Reminder</span>
        </Button>
      </div>

      <div className="space-y-3">
        {reminders.map((r) => (
          <Card
            key={r.id}
            className={`p-4 bg-card/70 backdrop-blur-sm border-border/60 transition-all group flex items-center justify-between ${
              r.completed ? 'opacity-60' : 'hover:border-primary/40'
            }`}
          >
            <div className="flex items-center gap-3 cursor-pointer" onClick={() => handleToggle(r.id)}>
              {r.completed ? (
                <CheckCircle2 className="w-5 h-5 text-primary shrink-0" />
              ) : (
                <Circle className="w-5 h-5 text-muted-foreground shrink-0 group-hover:text-primary transition-colors" />
              )}
              <div>
                <h4 className={`text-sm font-bold ${r.completed ? 'line-through text-muted-foreground' : 'text-foreground'}`}>
                  {r.title}
                </h4>
                <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5 font-mono">
                  <Clock className="w-3.5 h-3.5" />
                  <span>{r.dueTime}</span>
                  <span>•</span>
                  <span>{r.dueDate}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Badge
                variant="outline"
                className={`text-[10px] uppercase font-mono ${
                  r.priority === 'high' ? 'text-rose-500 border-rose-500/30' : 'text-muted-foreground'
                }`}
              >
                {r.priority}
              </Badge>
              <button
                onClick={() => handleDelete(r.id, r.title)}
                className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive transition-all p-1"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </Card>
        ))}

        {reminders.length === 0 && (
          <div className="text-center py-12 text-xs text-muted-foreground border border-dashed border-border/60 rounded-xl">
            No active reminders queued.
          </div>
        )}
      </div>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Set Neural Reminder">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="text-xs font-medium text-foreground block mb-1">Prompt / Description</label>
            <Input
              required
              value={newReminder.title}
              onChange={(e) => setNewReminder({ ...newReminder, title: e.target.value })}
              placeholder="e.g. Rehydrate and stretch spine"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium text-foreground block mb-1">Due Time</label>
              <Input
                value={newReminder.dueTime}
                onChange={(e) => setNewReminder({ ...newReminder, dueTime: e.target.value })}
                placeholder="03:00 PM"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-foreground block mb-1">Priority</label>
              <select
                className="w-full bg-background border border-border/60 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                value={newReminder.priority}
                onChange={(e) => setNewReminder({ ...newReminder, priority: e.target.value })}
              >
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" className="bg-primary text-primary-foreground">
              Queue Reminder
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
