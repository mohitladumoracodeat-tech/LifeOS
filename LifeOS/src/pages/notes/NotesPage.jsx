import { useState, useEffect } from 'react'
import {
  BookOpen,
  Plus,
  Pin,
  Trash2,
  Tag,
  Search,
  FileText,
  Clock,
  Sparkles,
} from 'lucide-react'
import { noteService } from '../../services/noteService'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Badge } from '../../components/ui/Badge'
import { Modal } from '../../components/ui/Modal'
import { Input } from '../../components/ui/Input'
import { alertConfirm, alertSuccess, alertError } from '../../utils/alert'

export default function NotesPage() {
  const [notes, setNotes] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('All')
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [activeNote, setActiveNote] = useState(null)
  const [newNote, setNewNote] = useState({
    title: '',
    content: '',
    category: 'Engineering',
    tags: 'Mindset, Systems',
    isPinned: false,
  })

  const loadNotes = async () => {
    try {
      setLoading(true)
      const data = await noteService.getNotes()
      setNotes(data)
      if (data.length > 0 && !activeNote) {
        setActiveNote(data[0])
      }
    } catch {
      alertError('Failed to load notes.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadNotes()
    const handleChanged = () => loadNotes()
    window.addEventListener('lifeos-notes-changed', handleChanged)
    return () => window.removeEventListener('lifeos-notes-changed', handleChanged)
  }, [])

  const handleCreate = async (e) => {
    e.preventDefault()
    if (!newNote.title.trim()) return
    try {
      const tagsArray = newNote.tags.split(',').map((t) => t.trim()).filter(Boolean)
      const created = await noteService.createNote({ ...newNote, tags: tagsArray })
      setIsModalOpen(false)
      setActiveNote(created)
      setNewNote({
        title: '',
        content: '',
        category: 'Engineering',
        tags: 'Mindset, Systems',
        isPinned: false,
      })
      alertSuccess('Note Created', 'Added to Second Brain knowledge vault.')
      loadNotes()
    } catch (err) {
      alertError('Failed to save note', err.message)
    }
  }

  const handleTogglePin = async (note) => {
    const updated = await noteService.updateNote(note.id, { isPinned: !note.isPinned })
    if (activeNote?.id === note.id) setActiveNote(updated)
    loadNotes()
  }

  const handleDelete = async (id, title) => {
    const confirmed = await alertConfirm('Delete Note?', `Are you sure you want to delete "${title}"?`)
    if (confirmed) {
      await noteService.deleteNote(id)
      alertSuccess('Note Removed', 'Second brain vault updated.')
      if (activeNote?.id === id) setActiveNote(null)
      loadNotes()
    }
  }

  const filtered = notes.filter((n) => {
    const matchesSearch =
      n.title.toLowerCase().includes(search.toLowerCase()) ||
      n.content.toLowerCase().includes(search.toLowerCase())
    const matchesCategory = categoryFilter === 'All' || n.category === categoryFilter
    return matchesSearch && matchesCategory
  })

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border/40 pb-6">
        <div>
          <div className="flex items-center gap-2 text-primary font-mono text-xs uppercase tracking-wider mb-1">
            <BookOpen className="w-4 h-4" />
            <span>Second Brain & Cognitive Architecture</span>
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-foreground">
            Second Brain Notes
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Linked knowledge vault, mental models, systems architecture, and working memory.
          </p>
        </div>
        <Button
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-2 bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg shadow-primary/20"
        >
          <Plus className="w-4 h-4" />
          <span>New Note</span>
        </Button>
      </div>

      {/* Main Dual-Pane Knowledge Explorer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-[550px]">
        {/* Left Notes List */}
        <div className="lg:col-span-5 space-y-4">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search knowledge repository..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-background border border-border/60 rounded-xl pl-9 pr-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
            />
          </div>

          <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1">
            {filtered.map((note) => {
              const isSelected = activeNote?.id === note.id
              return (
                <div
                  key={note.id}
                  onClick={() => setActiveNote(note)}
                  className={`p-4 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-primary/10 border-primary shadow-sm'
                      : 'bg-card/70 border-border/60 hover:border-primary/40'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="text-sm font-bold text-foreground line-clamp-1">{note.title}</h4>
                    {note.isPinned && <Pin className="w-3.5 h-3.5 text-primary shrink-0 fill-primary" />}
                  </div>
                  <p className="text-xs text-muted-foreground line-clamp-2 mt-1.5">{note.content}</p>
                  <div className="flex items-center gap-2 mt-3">
                    <Badge variant="outline" className="text-[10px] bg-card border-border/50">
                      {note.category}
                    </Badge>
                    <span className="text-[10px] text-muted-foreground font-mono ml-auto">
                      {note.updatedAt?.split('T')[0] || 'Recent'}
                    </span>
                  </div>
                </div>
              )
            })}

            {filtered.length === 0 && (
              <div className="text-center py-12 text-muted-foreground text-xs border border-dashed border-border/60 rounded-xl">
                No notes found matching query.
              </div>
            )}
          </div>
        </div>

        {/* Right Note Viewer & Editor */}
        <div className="lg:col-span-7">
          {activeNote ? (
            <Card className="p-6 bg-card/70 backdrop-blur-sm border-border/60 h-full flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between border-b border-border/40 pb-4 mb-4">
                  <div className="flex items-center gap-2">
                    <Badge className="bg-primary/10 text-primary border-primary/20">
                      {activeNote.category}
                    </Badge>
                    <span className="text-xs font-mono text-muted-foreground">
                      Updated: {activeNote.updatedAt?.split('T')[0]}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleTogglePin(activeNote)}
                      className={activeNote.isPinned ? 'text-primary' : 'text-muted-foreground'}
                    >
                      <Pin className={`w-3.5 h-3.5 mr-1 ${activeNote.isPinned ? 'fill-primary' : ''}`} />
                      {activeNote.isPinned ? 'Pinned' : 'Pin'}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDelete(activeNote.id, activeNote.title)}
                      className="text-destructive hover:bg-destructive/10 border-destructive/20"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>

                <h2 className="text-2xl font-extrabold text-foreground mb-4">{activeNote.title}</h2>
                <div className="text-sm text-foreground/90 whitespace-pre-line leading-relaxed bg-background/50 p-4 rounded-xl border border-border/40 min-h-[220px]">
                  {activeNote.content}
                </div>
              </div>

              {activeNote.tags && activeNote.tags.length > 0 && (
                <div className="flex items-center gap-2 mt-6 pt-4 border-t border-border/40 flex-wrap">
                  <Tag className="w-3.5 h-3.5 text-muted-foreground" />
                  {activeNote.tags.map((tag) => (
                    <span
                      key={tag}
                      className="text-xs bg-muted text-muted-foreground px-2 py-0.5 rounded-md font-mono"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}
            </Card>
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-center p-12 border border-dashed border-border/60 rounded-2xl bg-card/20">
              <FileText className="w-12 h-12 text-muted-foreground opacity-40 mb-3" />
              <h3 className="text-base font-semibold text-foreground">Select a Note</h3>
              <p className="text-xs text-muted-foreground mt-1">
                Choose a note from the left repository or create a new entry.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* New Note Modal */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Create Knowledge Entry">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="text-xs font-medium text-foreground block mb-1">Title</label>
            <Input
              required
              value={newNote.title}
              onChange={(e) => setNewNote({ ...newNote, title: e.target.value })}
              placeholder="e.g. Distributed Database Consistency Models"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium text-foreground block mb-1">Category</label>
              <select
                className="w-full bg-background border border-border/60 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                value={newNote.category}
                onChange={(e) => setNewNote({ ...newNote, category: e.target.value })}
              >
                <option value="Engineering">Engineering</option>
                <option value="Philosophy">Philosophy</option>
                <option value="Health">Health</option>
                <option value="Strategy">Strategy</option>
                <option value="Personal">Personal</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-foreground block mb-1">Tags (comma separated)</label>
              <Input
                value={newNote.tags}
                onChange={(e) => setNewNote({ ...newNote, tags: e.target.value })}
                placeholder="Systems, Mindset"
              />
            </div>
          </div>
          <div>
            <label className="text-xs font-medium text-foreground block mb-1">Content (Markdown supported)</label>
            <textarea
              rows="6"
              required
              value={newNote.content}
              onChange={(e) => setNewNote({ ...newNote, content: e.target.value })}
              placeholder="Synthesize insights, mental models, code snippets, and key takeaways..."
              className="w-full bg-background border border-border/60 rounded-xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" className="bg-primary text-primary-foreground">
              Save Entry
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
