import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Search,
  CheckSquare,
  Repeat,
  Flame,
  Calendar,
  Sparkles,
  Wallet,
  Activity,
  FileText,
  Target,
  ArrowRight,
  Command,
} from 'lucide-react'
import Modal from '../ui/Modal'

export default function CommandPaletteModal({ isOpen, onClose, initialQuery = '' }) {
  const [query, setQuery] = useState(initialQuery)
  const navigate = useNavigate()

  useEffect(() => {
    if (isOpen) {
      setQuery(initialQuery)
    }
  }, [isOpen, initialQuery])

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        if (isOpen) {
          onClose()
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  const commands = [
    { name: 'Dashboard Matrix', path: '/dashboard', category: 'Overview', icon: Command },
    { name: 'Tasks & Queue', path: '/tasks', category: 'Productivity', icon: CheckSquare },
    { name: 'Kanban Tasks Board', path: '/tasks/board', category: 'Productivity', icon: CheckSquare },
    { name: 'Create New Task', path: '/tasks/create', category: 'Productivity', icon: CheckSquare },
    { name: 'Daily Habits & Streaks', path: '/habits', category: 'Productivity', icon: Flame },
    { name: 'Routines & Protocols', path: '/routines', category: 'Productivity', icon: Repeat },
    { name: 'Calendar Schedule', path: '/calendar', category: 'Productivity', icon: Calendar },
    { name: 'Reminders & Alerts', path: '/reminders', category: 'Productivity', icon: Command },
    { name: 'Goals & Strategic OKRs', path: '/goals', category: 'Productivity', icon: Target },
    { name: 'Notes & Workspace', path: '/notes', category: 'Personal', icon: FileText },
    { name: 'Daily Reflection Journal', path: '/journal', category: 'Personal', icon: FileText },
    { name: 'Shopping & Inventory', path: '/shopping', category: 'Personal', icon: Command },
    { name: 'Health Telemetry', path: '/health', category: 'Wellness', icon: Activity },
    { name: 'Focus Matrix & Pomodoro', path: '/focus', category: 'Wellness', icon: Command },
    { name: 'Finance Core & Ledgers', path: '/finance', category: 'Lifestyle', icon: Wallet },
    { name: 'Neural AI Assistant', path: '/assistant', category: 'Intelligence', icon: Sparkles },
    { name: 'Analytics & Insights', path: '/analytics', category: 'Intelligence', icon: Command },
    { name: 'Rewards & Achievements', path: '/rewards', category: 'Intelligence', icon: Command },
    { name: 'User Profile & Identity', path: '/profile', category: 'System', icon: Command },
    { name: 'System Settings', path: '/settings', category: 'System', icon: Command },
  ]

  const filtered = commands.filter(
    (c) =>
      c.name.toLowerCase().includes(query.toLowerCase()) ||
      c.category.toLowerCase().includes(query.toLowerCase())
  )

  const handleSelect = (path) => {
    navigate(path)
    onClose()
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} maxWidth="max-w-xl" showClose={false}>
      <div className="-mx-6 -mt-5 -mb-5">
        <div className="flex items-center gap-3 px-5 py-4 border-b border-slate-200/80 dark:border-white/10">
          <Search className="w-5 h-5 text-brand-500 shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type a command, page or search life telemetry..."
            className="w-full bg-transparent text-slate-900 dark:text-dark-text-primary placeholder-slate-400 dark:placeholder-dark-text-muted text-sm outline-none"
            autoFocus
          />
          <kbd className="hidden sm:inline-flex items-center gap-0.5 px-2 py-0.5 text-[10px] font-mono text-slate-400 dark:text-dark-text-muted bg-slate-100 dark:bg-dark-surface rounded border border-slate-200 dark:border-dark-border">
            ESC
          </kbd>
        </div>

        <div className="max-h-80 overflow-y-auto p-2 space-y-1 custom-scroll">
          {filtered.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-400 dark:text-dark-text-muted">
              No matching commands or routes found for "{query}"
            </div>
          ) : (
            filtered.map((item) => {
              const Icon = item.icon
              return (
                <button
                  key={item.path + item.name}
                  onClick={() => handleSelect(item.path)}
                  className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-left hover:bg-slate-100 dark:hover:bg-dark-surface transition-colors group"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-7 h-7 rounded-lg bg-brand-500/10 text-brand-500 flex items-center justify-center border border-brand-500/20 group-hover:scale-110 transition-transform">
                      <Icon className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-slate-900 dark:text-dark-text-primary">
                        {item.name}
                      </p>
                      <p className="text-[10px] text-slate-400 dark:text-dark-text-muted">
                        {item.category}
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-300 dark:text-dark-border group-hover:text-brand-500 group-hover:translate-x-1 transition-all" />
                </button>
              )
            })
          )}
        </div>

        <div className="px-5 py-2.5 border-t border-slate-200/80 dark:border-white/10 bg-slate-50/60 dark:bg-dark-surface/40 flex items-center justify-between text-[11px] text-slate-400 dark:text-dark-text-muted">
          <span>Navigate with mouse or arrow keys</span>
          <span>LifeOS Universal Search</span>
        </div>
      </div>
    </Modal>
  )
}
