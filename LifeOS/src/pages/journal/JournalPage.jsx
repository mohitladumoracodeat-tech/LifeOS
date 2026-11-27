import { useState, useEffect } from 'react'
import {
  Feather,
  Plus,
  Smile,
  Zap,
  Heart,
  Lightbulb,
  Sparkles,
  Calendar,
  Trash2,
} from 'lucide-react'
import { journalService } from '../../services/journalService'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Badge } from '../../components/ui/Badge'
import { Modal } from '../../components/ui/Modal'
import { Input } from '../../components/ui/Input'
import { alertConfirm, alertSuccess, alertError } from '../../utils/alert'

export default function JournalPage() {
  const [entries, setEntries] = useState([])
  const [loading, setLoading] = useState(true)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [newEntry, setNewEntry] = useState({
    title: 'Daily Stoic Reflection & Synthesis',
    date: new Date().toISOString().split('T')[0],
    mood: 'Focused',
    energy: 8,
    gratitude: 'Deep clarity, family health, continuous progress',
    highlights: '',
    lessons: '',
    reflection: '',
  })

  const loadJournal = async () => {
    try {
      setLoading(true)
      const data = await journalService.getEntries()
      setEntries(data)
    } catch {
      alertError('Failed to load journal telemetry.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadJournal()
    const handleChanged = () => loadJournal()
    window.addEventListener('lifeos-journal-changed', handleChanged)
    return () => window.removeEventListener('lifeos-journal-changed', handleChanged)
  }, [])

  const handleCreate = async (e) => {
    e.preventDefault()
    try {
      const gratArray = newEntry.gratitude.split(',').map((g) => g.trim()).filter(Boolean)
      await journalService.createEntry({ ...newEntry, gratitude: gratArray })
      setIsModalOpen(false)
      setNewEntry({
        title: 'Daily Stoic Reflection & Synthesis',
        date: new Date().toISOString().split('T')[0],
        mood: 'Focused',
        energy: 8,
        gratitude: 'Deep clarity, family health, continuous progress',
        highlights: '',
        lessons: '',
        reflection: '',
      })
      alertSuccess('Journal Logged', 'Entry recorded into cognitive journal.')
      loadJournal()
    } catch (err) {
      alertError('Failed to record journal', err.message)
    }
  }

  const handleDelete = async (id, title) => {
    const confirmed = await alertConfirm('Delete Journal Entry?', `Are you sure you want to remove "${title}"?`)
    if (confirmed) {
      await journalService.deleteEntry(id)
      alertSuccess('Entry Deleted', 'Journal updated.')
      loadJournal()
    }
  }

  return (
    <div className="space-y-8 animate-fade-in max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border/40 pb-6">
        <div>
          <div className="flex items-center gap-2 text-primary font-mono text-xs uppercase tracking-wider mb-1">
            <Feather className="w-4 h-4" />
            <span>Cognitive Reflection & Stoic Logging</span>
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-foreground">
            Cognitive Journal
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Daily stoic reflections, gratitude prompts, emotional telemetry, and lessons learned.
          </p>
        </div>
        <Button
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-2 bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg shadow-primary/20"
        >
          <Plus className="w-4 h-4" />
          <span>New Daily Entry</span>
        </Button>
      </div>

      {/* Journal Entries Timeline */}
      <div className="space-y-6">
        {entries.map((entry) => (
          <Card
            key={entry.id}
            className="p-6 bg-card/70 backdrop-blur-sm border-border/60 hover:border-primary/40 transition-all group"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/40 pb-3 mb-4">
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono text-primary font-bold flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5" />
                  {entry.date}
                </span>
                <Badge variant="outline" className="text-xs bg-primary/10 text-primary border-primary/20">
                  <Smile className="w-3 h-3 mr-1 inline" />
                  Mood: {entry.mood}
                </Badge>
                <Badge variant="secondary" className="text-xs font-mono">
                  <Zap className="w-3 h-3 mr-1 inline text-amber-500" />
                  Energy: {entry.energy}/10
                </Badge>
              </div>
              <button
                onClick={() => handleDelete(entry.id, entry.title)}
                className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive transition-all p-1"
                title="Delete entry"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>

            <h3 className="text-xl font-bold text-foreground mb-3">{entry.title}</h3>

            {entry.reflection && (
              <div className="mb-4 text-sm text-foreground/90 bg-background/40 p-4 rounded-xl border border-border/40 leading-relaxed">
                {entry.reflection}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4 text-xs">
              {entry.gratitude && entry.gratitude.length > 0 && (
                <div className="bg-primary/5 p-3 rounded-xl border border-primary/10">
                  <span className="font-semibold text-primary flex items-center gap-1.5 mb-1.5">
                    <Heart className="w-3.5 h-3.5" />
                    Gratitude Focus
                  </span>
                  <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                    {entry.gratitude.map((g, i) => (
                      <li key={i}>{g}</li>
                    ))}
                  </ul>
                </div>
              )}

              {entry.lessons && (
                <div className="bg-amber-500/5 p-3 rounded-xl border border-amber-500/10">
                  <span className="font-semibold text-amber-500 flex items-center gap-1.5 mb-1.5">
                    <Lightbulb className="w-3.5 h-3.5" />
                    Key Lessons & Mental Models
                  </span>
                  <p className="text-muted-foreground leading-relaxed">{entry.lessons}</p>
                </div>
              )}
            </div>
          </Card>
        ))}

        {entries.length === 0 && !loading && (
          <div className="text-center py-16 border border-dashed border-border/60 rounded-2xl bg-card/20">
            <Feather className="w-12 h-12 text-muted-foreground mx-auto mb-3 opacity-40" />
            <h3 className="text-base font-semibold text-foreground">No Journal Entries Yet</h3>
            <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
              Start your daily cognitive log to record mental reflections, gratitude, and lessons learned.
            </p>
          </div>
        )}
      </div>

      {/* New Journal Entry Modal */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Record Cognitive Journal Entry">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="text-xs font-medium text-foreground block mb-1">Title</label>
            <Input
              required
              value={newEntry.title}
              onChange={(e) => setNewEntry({ ...newEntry, title: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-medium text-foreground block mb-1">Date</label>
              <Input
                type="date"
                value={newEntry.date}
                onChange={(e) => setNewEntry({ ...newEntry, date: e.target.value })}
              />
            </div>
            <div>
              <label className="text-xs font-medium text-foreground block mb-1">Emotional State</label>
              <select
                className="w-full bg-background border border-border/60 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                value={newEntry.mood}
                onChange={(e) => setNewEntry({ ...newEntry, mood: e.target.value })}
              >
                <option value="Focused">Focused</option>
                <option value="Energized">Energized</option>
                <option value="Calm">Calm</option>
                <option value="Reflective">Reflective</option>
                <option value="Fatigued">Fatigued</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-foreground block mb-1">Energy (1-10)</label>
              <Input
                type="number"
                min="1"
                max="10"
                value={newEntry.energy}
                onChange={(e) => setNewEntry({ ...newEntry, energy: e.target.value })}
              />
            </div>
          </div>
          <div>
            <label className="text-xs font-medium text-foreground block mb-1">Gratitude (comma separated)</label>
            <Input
              value={newEntry.gratitude}
              onChange={(e) => setNewEntry({ ...newEntry, gratitude: e.target.value })}
              placeholder="Health, deep focus time, family"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-foreground block mb-1">Core Reflection</label>
            <textarea
              rows="4"
              value={newEntry.reflection}
              onChange={(e) => setNewEntry({ ...newEntry, reflection: e.target.value })}
              placeholder="What went well today? What challenges arose and how did you respond?"
              className="w-full bg-background border border-border/60 rounded-xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-foreground block mb-1">Key Lessons & Principles Learned</label>
            <textarea
              rows="2"
              value={newEntry.lessons}
              onChange={(e) => setNewEntry({ ...newEntry, lessons: e.target.value })}
              placeholder="Actionable takeaway for future iterations..."
              className="w-full bg-background border border-border/60 rounded-xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" className="bg-primary text-primary-foreground">
              Save Reflection
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
