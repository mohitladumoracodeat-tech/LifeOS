import { useState, useEffect, useMemo, useRef, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  BookOpen,
  Plus,
  Pin,
  Star,
  Trash2,
  RotateCcw,
  Copy,
  Archive,
  Folder,
  FolderPlus,
  Tag,
  Search,
  FileText,
  Sparkles,
  CheckSquare,
  Target,
  Calendar as CalendarIcon,
  Menu,
  X,
  Edit3,
  Link2,
} from 'lucide-react'
import { noteService } from '../../services/noteService'
import { taskService } from '../../services/taskService'
import { goalService } from '../../services/goalService'
import { eventService } from '../../services/eventService'
import RichTextEditor, { stripHtmlToText } from '../../modules/notes/RichTextEditor'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Badge } from '../../components/ui/Badge'
import EmptyState from '../../components/ui/EmptyState'
import { LoadingState } from '../../components/ui/LoadingState'
import { alertConfirm, alertSuccess, alertError } from '../../utils/alert'

const CATEGORIES = ['Personal', 'Engineering', 'Philosophy', 'Health', 'Work', 'Learning', 'Other']

const NOTE_COLORS = [
  { id: 'default', label: 'Default', className: 'border-border bg-card' },
  { id: 'sage', label: 'Sage', className: 'border-primary/40 bg-primary/5' },
  { id: 'terracotta', label: 'Terracotta', className: 'border-accent/40 bg-accent/5' },
  { id: 'slate', label: 'Slate', className: 'border-info/40 bg-info/5' },
  { id: 'amber', label: 'Amber', className: 'border-warning/40 bg-warning/5' },
]

export default function NotesPage() {
  const navigate = useNavigate()

  const [notes, setNotes] = useState([])
  const [folders, setFolders] = useState([])
  const [tasks, setTasks] = useState([])
  const [goals, setGoals] = useState([])
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)

  // Navigation & Filters
  const [section, setSection] = useState('all') // all | pinned | favorites | folder | tag | archive | trash
  const [selectedFolderId, setSelectedFolderId] = useState(null)
  const [selectedTag, setSelectedTag] = useState(null)
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('All')
  const [sortBy, setSortBy] = useState('updated_desc') // updated_desc | created_desc | title_asc
  const [mobileNavOpen, setMobileNavOpen] = useState(false)

  // Active Note & Editor State
  const [activeNoteId, setActiveNoteId] = useState(null)
  const [draftTitle, setDraftTitle] = useState('')
  const [draftContent, setDraftContent] = useState('')
  const [saveStatus, setSaveStatus] = useState('idle') // idle | saving | saved | error
  const [tagInput, setTagInput] = useState('')

  const saveTimerRef = useRef(null)
  const saveSeqRef = useRef(0)

  const loadAll = useCallback(async (showLoader = false) => {
    try {
      if (showLoader) setLoading(true)
      const [nData, tData, gData, eData] = await Promise.all([
        noteService.getNotes(),
        taskService.getTasks(),
        goalService.getGoals(),
        eventService.getEvents(),
      ])
      setNotes(Array.isArray(nData) ? nData : [])
      setFolders(noteService.getFolders())
      setTasks(Array.isArray(tData) ? tData.filter((t) => !t.isArchived) : [])
      setGoals(Array.isArray(gData) ? gData : [])
      setEvents(Array.isArray(eData) ? eData : [])
    } catch {
      alertError({ title: 'Load Failed', text: 'Unable to load notes.' })
    } finally {
      if (showLoader) setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadAll(true)
    const handleSilentSync = () => loadAll(false)
    window.addEventListener('lifeos-notes-changed', handleSilentSync)
    return () => window.removeEventListener('lifeos-notes-changed', handleSilentSync)
  }, [loadAll])

  const activeNote = useMemo(
    () => notes.find((n) => n.id === activeNoteId) || null,
    [notes, activeNoteId]
  )

  // Sync draft when switching active note
  const selectNote = (note) => {
    clearTimeout(saveTimerRef.current)
    setActiveNoteId(note?.id || null)
    setDraftTitle(note?.title || '')
    setDraftContent(note?.content || '')
    setSaveStatus('idle')
  }

  useEffect(() => {
    if (!activeNoteId && notes.length > 0) {
      const firstActive = notes.find((n) => !n.isDeleted && !n.isArchived) || notes[0]
      if (firstActive) {
        setActiveNoteId(firstActive.id)
        setDraftTitle(firstActive.title || '')
        setDraftContent(firstActive.content || '')
      }
    }
  }, [notes, activeNoteId])

  // Debounced Auto-Save with stale-write guard
  const triggerAutoSave = (noteId, nextTitle, nextContent) => {
    if (!noteId) return
    clearTimeout(saveTimerRef.current)
    setSaveStatus('saving')
    const seq = ++saveSeqRef.current

    saveTimerRef.current = setTimeout(async () => {
      try {
        const updated = await noteService.updateNote(noteId, {
          title: nextTitle.trim() || 'Untitled Note',
          content: nextContent,
        })
        if (seq !== saveSeqRef.current) return // stale save ignored
        setNotes((prev) => prev.map((n) => (n.id === noteId ? updated : n)))
        setSaveStatus('saved')
      } catch {
        if (seq === saveSeqRef.current) setSaveStatus('error')
      }
    }, 650)
  }

  // Counts & Tags
  const counts = useMemo(() => {
    const active = notes.filter((n) => !n.isDeleted && !n.isArchived)
    return {
      all: active.length,
      pinned: active.filter((n) => n.isPinned).length,
      favorites: active.filter((n) => n.isFavorite).length,
      archive: notes.filter((n) => !n.isDeleted && n.isArchived).length,
      trash: notes.filter((n) => n.isDeleted).length,
    }
  }, [notes])

  const allTags = useMemo(() => {
    const set = new Set()
    notes
      .filter((n) => !n.isDeleted)
      .forEach((n) => (n.tags || []).forEach((t) => set.add(t)))
    return [...set].sort()
  }, [notes])

  // Filtered & Sorted Notes
  const visibleNotes = useMemo(() => {
    const list = notes.filter((n) => {
      if (section === 'trash') return Boolean(n.isDeleted)
      if (n.isDeleted) return false
      if (section === 'archive') return Boolean(n.isArchived)
      if (n.isArchived) return false

      if (section === 'pinned' && !n.isPinned) return false
      if (section === 'favorites' && !n.isFavorite) return false
      if (section === 'folder' && n.folderId !== selectedFolderId) return false
      if (section === 'tag' && !(n.tags || []).includes(selectedTag)) return false

      if (categoryFilter !== 'All' && n.category !== categoryFilter) return false

      if (search.trim()) {
        const q = search.toLowerCase()
        const plain = stripHtmlToText(n.content || '').toLowerCase()
        const match =
          (n.title || '').toLowerCase().includes(q) ||
          plain.includes(q) ||
          (n.category || '').toLowerCase().includes(q) ||
          (n.tags || []).some((t) => t.toLowerCase().includes(q))
        if (!match) return false
      }
      return true
    })

    return [...list].sort((a, b) => {
      if (sortBy === 'title_asc') return (a.title || '').localeCompare(b.title || '')
      if (sortBy === 'created_desc') return (b.createdAt || '').localeCompare(a.createdAt || '')
      return (b.updatedAt || '').localeCompare(a.updatedAt || '')
    })
  }, [notes, section, selectedFolderId, selectedTag, categoryFilter, search, sortBy])

  // Note Actions
  const handleCreateNote = async () => {
    try {
      const created = await noteService.createNote({
        title: 'Untitled Note',
        content: '',
        category: categoryFilter !== 'All' ? categoryFilter : 'Personal',
        folderId: section === 'folder' ? selectedFolderId : null,
      })
      setNotes((prev) => [created, ...prev])
      if (section === 'trash' || section === 'archive') setSection('all')
      selectNote(created)
      alertSuccess({ title: 'Note Created', timer: 1100 })
    } catch (err) {
      alertError({ title: 'Create Failed', text: err.message })
    }
  }

  const handleUpdateField = async (patch) => {
    if (!activeNote) return
    const updated = await noteService.updateNote(activeNote.id, patch)
    setNotes((prev) => prev.map((n) => (n.id === activeNote.id ? updated : n)))
  }

  const handleDuplicate = async () => {
    if (!activeNote) return
    const copy = await noteService.duplicateNote(activeNote)
    if (copy) {
      setNotes((prev) => [copy, ...prev])
      selectNote(copy)
      alertSuccess({ title: 'Note Duplicated', timer: 1200 })
    }
  }

  const handleSoftDelete = async (note) => {
    const res = await alertConfirm({
      title: 'Move to Recently Deleted?',
      text: `"${note.title}" will be moved to Recently Deleted and can be restored later.`,
      confirmText: 'Move to Trash',
    })
    if (res?.isConfirmed) {
      await noteService.softDeleteNote(note.id)
      if (activeNoteId === note.id) selectNote(null)
      await loadAll()
      alertSuccess({ title: 'Moved to Recently Deleted', timer: 1200 })
    }
  }

  const handleRestore = async (note) => {
    await noteService.restoreNote(note.id)
    await loadAll()
    alertSuccess({ title: 'Note Restored', timer: 1200 })
  }

  const handlePermanentDelete = async (note) => {
    const res = await alertConfirm({
      title: 'Permanently Delete Note?',
      text: `"${note.title}" will be permanently deleted. This cannot be undone.`,
      confirmText: 'Delete Forever',
    })
    if (res?.isConfirmed) {
      await noteService.deleteNote(note.id)
      if (activeNoteId === note.id) selectNote(null)
      await loadAll()
      alertSuccess({ title: 'Permanently Deleted', timer: 1200 })
    }
  }

  // Folder Actions
  const handleCreateFolder = (parentId = null) => {
    const name = window.prompt(parentId ? 'Subfolder name:' : 'Folder name:')
    if (!name || !name.trim()) return
    noteService.createFolder(name, parentId)
    setFolders(noteService.getFolders())
  }

  const handleRenameFolder = (folder) => {
    const name = window.prompt('Rename folder:', folder.name)
    if (!name || !name.trim()) return
    noteService.renameFolder(folder.id, name)
    setFolders(noteService.getFolders())
  }

  const handleDeleteFolder = async (folder) => {
    const res = await alertConfirm({
      title: `Delete Folder "${folder.name}"?`,
      text: 'Notes inside this folder (and its subfolders) will NOT be deleted — they will be moved safely to All Notes.',
      confirmText: 'Delete Folder',
    })
    if (res?.isConfirmed) {
      const { nextFolders } = noteService.deleteFolder(folder.id)
      setFolders(nextFolders)
      if (selectedFolderId === folder.id) {
        setSection('all')
        setSelectedFolderId(null)
      }
      await loadAll()
    }
  }

  // Tag Actions
  const handleAddTag = (e) => {
    e.preventDefault()
    if (!activeNote || !tagInput.trim()) return
    const nextTags = [...new Set([...(activeNote.tags || []), tagInput.trim()])]
    handleUpdateField({ tags: nextTags })
    setTagInput('')
  }

  const handleRemoveTag = (tagToRemove) => {
    if (!activeNote) return
    handleUpdateField({ tags: (activeNote.tags || []).filter((t) => t !== tagToRemove) })
  }

  // Link LifeOS Item
  const handleLinkItem = (kind, itemId) => {
    if (!activeNote || !itemId) return
    const current = activeNote.linkedItems || { tasks: [], goals: [], events: [] }
    const existing = current[kind] || []
    if (existing.includes(itemId)) return
    handleUpdateField({
      linkedItems: { ...current, [kind]: [...existing, itemId] },
    })
  }

  const wordCount = useMemo(() => {
    const text = stripHtmlToText(draftContent)
    return text ? text.split(/\s+/).filter(Boolean).length : 0
  }, [draftContent])

  const rootFolders = folders.filter((f) => !f.parentId)

  const navContent = (
    <div className="flex flex-col h-full gap-5">
      <div className="shrink-0 space-y-1.5">
        {[
          { id: 'all', label: 'All Notes', icon: FileText, count: counts.all },
          { id: 'pinned', label: 'Pinned Notes', icon: Pin, count: counts.pinned },
          { id: 'favorites', label: 'Favorites', icon: Star, count: counts.favorites },
          { id: 'archive', label: 'Archive', icon: Archive, count: counts.archive },
          { id: 'trash', label: 'Recently Deleted', icon: Trash2, count: counts.trash },
        ].map((item) => {
          const Icon = item.icon
          const active = section === item.id
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setSection(item.id)
                setMobileNavOpen(false)
              }}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                active
                  ? 'bg-primary text-primary-foreground'
                  : 'text-foreground hover:bg-muted'
              }`}
            >
              <span className="flex items-center gap-2">
                <Icon className="w-3.5 h-3.5" />
                {item.label}
              </span>
              <span className="font-mono text-[11px] opacity-80">{item.count}</span>
            </button>
          )
        })}
      </div>

      {/* Folders & Subfolders */}
      <div className="flex-1 min-h-0 flex flex-col pt-4 border-t border-border/60 gap-3">
        <div className="shrink-0 flex items-center justify-between px-1">
          <span className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
            Folders
          </span>
          <button
            type="button"
            onClick={() => handleCreateFolder(null)}
            className="text-primary hover:underline text-xs flex items-center gap-1"
            title="New Folder"
          >
            <FolderPlus className="w-3.5 h-3.5" />
          </button>
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto pr-1">
        {rootFolders.length === 0 ? (
          <p className="text-[11px] text-muted-foreground px-2">No folders yet</p>
        ) : (
          <div className="space-y-1">
            {rootFolders.map((fld) => {
              const subs = folders.filter((s) => s.parentId === fld.id)
              return (
                <div key={fld.id} className="space-y-1">
                  <div className="flex items-center justify-between group">
                    <button
                      type="button"
                      onClick={() => {
                        setSection('folder')
                        setSelectedFolderId(fld.id)
                        setMobileNavOpen(false)
                      }}
                      className={`flex-1 flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs text-left truncate ${
                        section === 'folder' && selectedFolderId === fld.id
                          ? 'bg-primary/15 text-primary font-semibold'
                          : 'text-foreground hover:bg-muted'
                      }`}
                    >
                      <Folder className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{fld.name}</span>
                    </button>
                    <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100">
                      <button type="button" onClick={() => handleCreateFolder(fld.id)} title="Add Subfolder" className="p-1 text-muted-foreground hover:text-primary">
                        <Plus className="w-3 h-3" />
                      </button>
                      <button type="button" onClick={() => handleRenameFolder(fld)} title="Rename" className="p-1 text-muted-foreground hover:text-foreground">
                        <Edit3 className="w-3 h-3" />
                      </button>
                      <button type="button" onClick={() => handleDeleteFolder(fld)} title="Delete Folder" className="p-1 text-muted-foreground hover:text-danger">
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                  {subs.map((sub) => (
                    <div key={sub.id} className="pl-5 flex items-center justify-between group">
                      <button
                        type="button"
                        onClick={() => {
                          setSection('folder')
                          setSelectedFolderId(sub.id)
                          setMobileNavOpen(false)
                        }}
                        className={`flex-1 flex items-center gap-2 px-2 py-1 rounded-lg text-[11px] text-left truncate ${
                          section === 'folder' && selectedFolderId === sub.id
                            ? 'bg-primary/15 text-primary font-semibold'
                            : 'text-muted-foreground hover:bg-muted'
                        }`}
                      >
                        <Folder className="w-3 h-3 shrink-0" />
                        <span className="truncate">{sub.name}</span>
                      </button>
                      <button type="button" onClick={() => handleDeleteFolder(sub)} title="Delete Subfolder" className="p-1 opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-danger">
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )
            })}
          </div>
        )}
        </div>
      </div>

      {/* Tags */}
      <div className="flex-1 min-h-0 flex flex-col pt-4 border-t border-border/60 gap-3">
        <span className="shrink-0 text-[11px] font-mono uppercase tracking-wider text-muted-foreground px-1 block">
          Tags
        </span>
        <div className="flex-1 min-h-0 overflow-y-auto pr-1">
          <div className="flex flex-wrap gap-2 px-1 content-start">
            {allTags.map((t) => {
              const tagCount = notes.filter((n) => !n.isDeleted && !n.isArchived && (n.tags || []).includes(t)).length
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => {
                    setSection('tag')
                    setSelectedTag(t)
                    setMobileNavOpen(false)
                  }}
                  className={`px-2 py-0.5 rounded-md text-[11px] border transition-all ${
                    section === 'tag' && selectedTag === t
                      ? 'bg-primary text-primary-foreground border-primary'
                      : 'bg-muted/50 text-muted-foreground border-border hover:text-foreground'
                  }`}
                >
                  #{t} <span className="opacity-70">({tagCount})</span>
                </button>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 pb-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileNavOpen((v) => !v)}
            className="lg:hidden p-2 rounded-xl border border-border bg-card text-foreground"
            aria-label="Toggle notes navigation"
          >
            {mobileNavOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
          <div>
            <div className="flex items-center gap-2 text-primary font-mono text-xs uppercase tracking-wider">
              <BookOpen className="w-4 h-4" />
              <span>Second Brain</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
              Notes
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" icon={Sparkles} onClick={() => navigate('/assistant')}>
            AI Assistant
          </Button>
          <Button variant="primary" size="sm" icon={Plus} onClick={handleCreateNote}>
            New Note
          </Button>
        </div>
      </div>

      {/* Mobile Collapsible Navigation */}
      {mobileNavOpen && (
        <Card className="p-4 lg:hidden">{navContent}</Card>
      )}

      {loading ? (
        <LoadingState message="Loading Notes..." />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:items-stretch">
          {/* LEFT PANE: Navigation & Folders (Desktop) */}
          <aside className="hidden lg:flex lg:col-span-3">
            <Card className="p-5 w-full h-full" bodyClassName="h-full">{navContent}</Card>
          </aside>

          {/* CENTER PANE: Search, Filters & Notes List */}
          <section className="lg:col-span-4 flex flex-col space-y-4">
            <Card className="p-4 space-y-3">
              <div className="relative">
                <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search title, content, tags..."
                  style={{ backgroundColor: 'var(--bg-surface-elevated)' }}
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-border text-xs sm:text-sm text-foreground placeholder:text-muted-foreground outline-none focus:border-primary"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="px-2.5 py-1.5 rounded-xl border border-border bg-card text-xs text-foreground"
                >
                  <option value="All">All Categories</option>
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="px-2.5 py-1.5 rounded-xl border border-border bg-card text-xs text-foreground"
                >
                  <option value="updated_desc">Last Updated</option>
                  <option value="created_desc">Created Date</option>
                  <option value="title_asc">Title (A-Z)</option>
                </select>
              </div>
            </Card>

            {visibleNotes.length === 0 ? (
              <EmptyState
                icon={FileText}
                title="No matching notes"
                description="Create a new note or adjust your search and filters."
                actionLabel="New Note"
                onAction={handleCreateNote}
              />
            ) : (
              <div className="space-y-3.5 max-h-[640px] overflow-y-auto pr-1">
                {visibleNotes.map((note) => {
                  const isSelected = activeNote?.id === note.id
                  const colorCfg = NOTE_COLORS.find((c) => c.id === note.color) || NOTE_COLORS[0]
                  return (
                    <button
                      key={note.id}
                      type="button"
                      onClick={() => selectNote(note)}
                      className={`w-full text-left p-4 rounded-2xl border transition-all space-y-2 ${colorCfg.className} ${
                        isSelected ? 'ring-2 ring-primary/40 border-primary' : 'hover:border-primary/40'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-bold text-foreground truncate">
                          {note.title || 'Untitled Note'}
                        </h3>
                        <div className="flex items-center gap-1 shrink-0">
                          {note.isPinned && <Pin className="w-3.5 h-3.5 text-primary" />}
                          {note.isFavorite && <Star className="w-3.5 h-3.5 text-warning fill-warning" />}
                        </div>
                      </div>
                      <p className="text-xs text-muted-foreground line-clamp-2 mt-1">
                        {stripHtmlToText(note.content) || 'Empty note...'}
                      </p>
                      <div className="flex items-center justify-between mt-2 text-[10px] font-mono text-muted-foreground">
                        <span>{note.category || 'Personal'}</span>
                        <span>{new Date(note.updatedAt).toLocaleDateString()}</span>
                      </div>
                    </button>
                  )
                })}
              </div>
            )}
          </section>

          {/* RIGHT PANE: Rich Text Note Editor & Integrations */}
          <main className="lg:col-span-5">
            {!activeNote ? (
              <Card className="p-8">
                <EmptyState
                  icon={BookOpen}
                  title="Select or create a note"
                  description="Choose a note from the list or click New Note to start writing."
                  actionLabel="New Note"
                  onAction={handleCreateNote}
                />
              </Card>
            ) : (
              <Card className="p-0" bodyClassName="p-5 sm:p-6">
                <div className="space-y-5">
                {/* Action Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-border/60">
                  <div className="flex items-center gap-2">
                    {!activeNote.isDeleted && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleUpdateField({ isPinned: !activeNote.isPinned })}
                          className={`p-1.5 rounded-lg border text-xs ${
                            activeNote.isPinned ? 'bg-primary/15 text-primary border-primary/30' : 'border-border text-muted-foreground hover:text-foreground'
                          }`}
                          title="Pin Note"
                        >
                          <Pin className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleUpdateField({ isFavorite: !activeNote.isFavorite })}
                          className={`p-1.5 rounded-lg border text-xs ${
                            activeNote.isFavorite ? 'bg-warning/15 text-warning border-warning/30' : 'border-border text-muted-foreground hover:text-foreground'
                          }`}
                          title="Favorite Note"
                        >
                          <Star className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={handleDuplicate}
                          className="p-1.5 rounded-lg border border-border text-muted-foreground hover:text-foreground"
                          title="Duplicate Note"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleUpdateField({ isArchived: !activeNote.isArchived })}
                          className="p-1.5 rounded-lg border border-border text-muted-foreground hover:text-foreground"
                          title={activeNote.isArchived ? 'Unarchive' : 'Archive'}
                        >
                          <Archive className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSoftDelete(activeNote)}
                          className="p-1.5 rounded-lg border border-border text-muted-foreground hover:text-danger"
                          title="Move to Recently Deleted"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                    {activeNote.isDeleted && (
                      <>
                        <Button variant="secondary" size="xs" icon={RotateCcw} onClick={() => handleRestore(activeNote)}>
                          Restore
                        </Button>
                        <Button variant="danger" size="xs" icon={Trash2} onClick={() => handlePermanentDelete(activeNote)}>
                          Delete Forever
                        </Button>
                      </>
                    )}
                  </div>

                  <span className="text-[11px] font-mono text-muted-foreground">
                    {saveStatus === 'saving'
                      ? 'Saving...'
                      : saveStatus === 'saved'
                        ? 'Saved'
                        : saveStatus === 'error'
                          ? 'Save Failed'
                          : `${wordCount} words`}
                  </span>
                </div>

                {/* Title */}
                <input
                  type="text"
                  value={draftTitle}
                  disabled={activeNote.isDeleted}
                  onChange={(e) => {
                    const next = e.target.value
                    setDraftTitle(next)
                    triggerAutoSave(activeNote.id, next, draftContent)
                  }}
                  placeholder="Note Title"
                  className="w-full text-xl font-extrabold bg-transparent text-foreground outline-none border-b border-transparent focus:border-border pb-1"
                />

                {/* Metadata: Category, Folder, Color */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <select
                    value={activeNote.category || 'Personal'}
                    disabled={activeNote.isDeleted}
                    onChange={(e) => handleUpdateField({ category: e.target.value })}
                    className="px-2.5 py-1.5 rounded-xl border border-border bg-card text-foreground"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                  <select
                    value={activeNote.folderId || ''}
                    disabled={activeNote.isDeleted}
                    onChange={(e) => handleUpdateField({ folderId: e.target.value || null })}
                    className="px-2.5 py-1.5 rounded-xl border border-border bg-card text-foreground"
                  >
                    <option value="">No Folder</option>
                    {folders.map((f) => (
                      <option key={f.id} value={f.id}>{f.name}</option>
                    ))}
                  </select>
                  <select
                    value={activeNote.color || 'default'}
                    disabled={activeNote.isDeleted}
                    onChange={(e) => handleUpdateField({ color: e.target.value })}
                    className="px-2.5 py-1.5 rounded-xl border border-border bg-card text-foreground"
                  >
                    {NOTE_COLORS.map((c) => (
                      <option key={c.id} value={c.id}>Color: {c.label}</option>
                    ))}
                  </select>
                </div>

                {/* Rich Text Editor */}
                <RichTextEditor
                  noteId={activeNote.id}
                  value={draftContent}
                  readOnly={activeNote.isDeleted}
                  onChange={(html) => {
                    setDraftContent(html)
                    triggerAutoSave(activeNote.id, draftTitle, html)
                  }}
                />

                {/* Tags */}
                <div className="space-y-2 pt-2 border-t border-border/60">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Tag className="w-3.5 h-3.5 text-muted-foreground" />
                    {(activeNote.tags || []).map((t) => (
                      <Badge key={t} variant="secondary" size="sm" className="gap-1">
                        <span>#{t}</span>
                        {!activeNote.isDeleted && (
                          <button type="button" onClick={() => handleRemoveTag(t)} className="hover:text-danger">
                            ×
                          </button>
                        )}
                      </Badge>
                    ))}
                    {!activeNote.isDeleted && (
                      <form onSubmit={handleAddTag} className="inline-flex">
                        <input
                          type="text"
                          value={tagInput}
                          onChange={(e) => setTagInput(e.target.value)}
                          placeholder="+ Add tag"
                          style={{ backgroundColor: 'var(--bg-surface-elevated)' }}
                          className="px-2.5 py-1 text-xs text-foreground placeholder:text-muted-foreground border border-border rounded-lg outline-none w-28"
                        />
                      </form>
                    )}
                  </div>
                </div>

                {/* LifeOS Integrations */}
                {!activeNote.isDeleted && (
                  <div className="pt-3 border-t border-border/60 space-y-2.5">
                    <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
                      <Link2 className="w-3.5 h-3.5" />
                      <span>Link LifeOS Items</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                      <select
                        value=""
                        onChange={(e) => handleLinkItem('tasks', e.target.value)}
                        className="px-2 py-1.5 rounded-xl border border-border bg-card text-foreground"
                      >
                        <option value="">+ Link Task</option>
                        {tasks.map((t) => (
                          <option key={t.id} value={t.id}>{t.title}</option>
                        ))}
                      </select>
                      <select
                        value=""
                        onChange={(e) => handleLinkItem('goals', e.target.value)}
                        className="px-2 py-1.5 rounded-xl border border-border bg-card text-foreground"
                      >
                        <option value="">+ Link Goal</option>
                        {goals.map((g) => (
                          <option key={g.id} value={g.id}>{g.title}</option>
                        ))}
                      </select>
                      <select
                        value=""
                        onChange={(e) => handleLinkItem('events', e.target.value)}
                        className="px-2 py-1.5 rounded-xl border border-border bg-card text-foreground"
                      >
                        <option value="">+ Link Event</option>
                        {events.map((ev) => (
                          <option key={ev.id} value={ev.id}>{ev.title}</option>
                        ))}
                      </select>
                    </div>

                    {/* Linked Items Display */}
                    <div className="flex flex-wrap gap-1.5">
                      {(activeNote.linkedItems?.tasks || []).map((tid) => {
                        const t = tasks.find((x) => x.id === tid)
                        return t ? (
                          <button key={tid} type="button" onClick={() => navigate('/tasks')} className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-primary/10 text-primary text-[11px]">
                            <CheckSquare className="w-3 h-3" /> {t.title}
                          </button>
                        ) : null
                      })}
                      {(activeNote.linkedItems?.goals || []).map((gid) => {
                        const g = goals.find((x) => x.id === gid)
                        return g ? (
                          <button key={gid} type="button" onClick={() => navigate('/goals')} className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-success/10 text-success text-[11px]">
                            <Target className="w-3 h-3" /> {g.title}
                          </button>
                        ) : null
                      })}
                      {(activeNote.linkedItems?.events || []).map((eid) => {
                        const ev = events.find((x) => x.id === eid)
                        return ev ? (
                          <button key={eid} type="button" onClick={() => navigate('/calendar')} className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-info/10 text-info text-[11px]">
                            <CalendarIcon className="w-3 h-3" /> {ev.title}
                          </button>
                        ) : null
                      })}
                    </div>
                  </div>
                )}

                {/* Footer Timestamps */}
                <div className="pt-3 border-t border-border/60 flex flex-wrap justify-between gap-2 text-[10px] font-mono text-muted-foreground">
                  <span>Created: {new Date(activeNote.createdAt).toLocaleString()}</span>
                  <span>Updated: {new Date(activeNote.updatedAt).toLocaleString()}</span>
                </div>
                </div>
              </Card>
            )}
          </main>
        </div>
      )}
    </div>
  )
}
