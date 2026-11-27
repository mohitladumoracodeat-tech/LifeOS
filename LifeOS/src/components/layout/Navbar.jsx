import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Menu,
  Search,
  Plus,
  Bell,
  Sparkles,
  User,
  Settings,
  LogOut,
  CheckCircle2,
  Clock,
  Shield,
} from 'lucide-react'
import Breadcrumb from '../navigation/Breadcrumb'
import ThemeSwitcher from './ThemeSwitcher'
import CommandPaletteModal from './CommandPaletteModal'
import QuickAddModal from './QuickAddModal'
import Dropdown, { DropdownItem, DropdownDivider } from '../ui/Dropdown'
import Button from '../ui/Button'
import { useAuth } from '../../hooks/useAuth'
import { alertConfirm, alertSuccess } from '../../utils/alert'

export default function Navbar({ onMobileMenuClick }) {
  const [isSearchOpen, setIsSearchOpen] = useState(false)
  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false)
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = async () => {
    const res = await alertConfirm({
      title: 'Sign Out of LifeOS?',
      text: 'Your current telemetry and session state will be safely archived.',
      confirmText: 'Sign Out',
    })
    if (res.isConfirmed) {
      logout()
      alertSuccess({ title: 'Logged out successfully' })
      navigate('/login')
    }
  }

  const sampleNotifications = [
    {
      id: 1,
      title: 'Deep Focus Routine Completed',
      time: '12m ago',
      unread: true,
      icon: CheckCircle2,
      color: 'text-emerald-500',
    },
    {
      id: 2,
      title: 'Hydration Target: 500ml remaining',
      time: '45m ago',
      unread: true,
      icon: Clock,
      color: 'text-cyan-500',
    },
    {
      id: 3,
      title: 'AI Insight: Productivity peaked at 11:30 AM',
      time: '2h ago',
      unread: false,
      icon: Sparkles,
      color: 'text-electric-purple',
    },
  ]

  return (
    <>
      <header className="sticky top-0 z-20 w-full glass-navbar transition-all duration-200">
        <div className="flex items-center justify-between h-16 px-4 md:px-6 gap-3">
          {/* Left section: Mobile menu & Breadcrumbs */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onMobileMenuClick}
              className="md:hidden flex items-center justify-center w-9 h-9 rounded-xl border border-slate-200 dark:border-white/10 text-slate-600 dark:text-dark-text-secondary hover:text-slate-900 dark:hover:text-white"
              aria-label="Open navigation drawer"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="hidden sm:block">
              <Breadcrumb />
            </div>
          </div>

          {/* Right section: Search bar, Quick Add, Notifications, Theme, Profile */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Global Search Button */}
            <button
              type="button"
              onClick={() => setIsSearchOpen(true)}
              className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-slate-200/80 dark:border-white/10 bg-white/60 dark:bg-dark-surface/60 text-slate-400 dark:text-dark-text-muted hover:border-brand-500/40 hover:text-slate-700 dark:hover:text-dark-text-secondary transition-all text-xs w-36 sm:w-56"
            >
              <Search className="w-3.5 h-3.5 text-brand-500 shrink-0" />
              <span className="truncate">Search system...</span>
              <kbd className="hidden sm:inline-flex ml-auto text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 dark:bg-dark-card border border-slate-200 dark:border-dark-border text-slate-400">
                ⌘K
              </kbd>
            </button>

            {/* Quick Add Button */}
            <Button
              onClick={() => setIsQuickAddOpen(true)}
              size="sm"
              icon={Plus}
              className="hidden sm:inline-flex shadow-glow-sm"
              aria-label="Open Quick Add"
            >
              Quick Add
            </Button>
            <button
              type="button"
              onClick={() => setIsQuickAddOpen(true)}
              className="sm:hidden flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-r from-brand-600 to-electric-purple text-white shadow-glow-sm focus-visible:ring-2 focus-visible:ring-brand-500/50"
              title="Quick Add"
              aria-label="Open Quick Add"
            >
              <Plus className="w-4 h-4" />
            </button>

            {/* Notification Bell Dropdown */}
            <Dropdown
              align="right"
              width="w-80"
              trigger={
                <button
                  type="button"
                  className="relative flex items-center justify-center w-9 h-9 rounded-xl border border-slate-200/80 dark:border-white/10 bg-white/60 dark:bg-dark-surface/60 text-slate-600 dark:text-dark-text-secondary hover:text-brand-500 dark:hover:text-brand-400 hover:border-brand-500/40 transition-all"
                  aria-label="View notifications"
                >
                  <Bell className="w-4 h-4" />
                  <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-rose-500 shadow-sm animate-pulse" />
                </button>
              }
            >
              <div className="p-3 border-b border-slate-100 dark:border-dark-border/60 flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold text-slate-900 dark:text-dark-text-primary">
                    System Telemetry
                  </h4>
                  <p className="text-[10px] text-slate-400">2 unread notifications</p>
                </div>
                <Link
                  to="/notifications"
                  className="text-[11px] font-semibold text-brand-500 hover:underline"
                >
                  View All
                </Link>
              </div>

              <div className="p-1 space-y-0.5 max-h-64 overflow-y-auto custom-scroll">
                {sampleNotifications.map((n) => {
                  const Icon = n.icon
                  return (
                    <div
                      key={n.id}
                      className="flex items-start gap-3 p-2.5 rounded-xl hover:bg-slate-50 dark:hover:bg-dark-surface/50 transition-colors cursor-pointer"
                    >
                      <div className={`p-1.5 rounded-lg bg-slate-100 dark:bg-dark-surface ${n.color}`}>
                        <Icon className="w-3.5 h-3.5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-slate-800 dark:text-dark-text-primary line-clamp-1">
                          {n.title}
                        </p>
                        <p className="text-[10px] text-slate-400 mt-0.5">{n.time}</p>
                      </div>
                      {n.unread && (
                        <span className="w-1.5 h-1.5 rounded-full bg-brand-500 mt-1 shrink-0" />
                      )}
                    </div>
                  )
                })}
              </div>
            </Dropdown>

            {/* Theme Switcher */}
            <ThemeSwitcher />

            {/* Profile Dropdown */}
            <Dropdown
              align="right"
              width="w-60"
              trigger={
                <div className="flex items-center gap-2 p-1 rounded-xl hover:bg-slate-100 dark:hover:bg-dark-surface cursor-pointer transition-colors">
                  <div className="relative">
                    <img
                      src={user?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=256'}
                      alt="User profile"
                      className="w-8 h-8 rounded-xl object-cover ring-2 ring-brand-500/30"
                    />
                    <span className="absolute bottom-0 right-0 w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-dark-card" />
                  </div>
                </div>
              }
            >
              <div className="p-3 border-b border-slate-100 dark:border-dark-border/60">
                <p className="text-xs font-bold text-slate-900 dark:text-dark-text-primary truncate">
                  {user?.name || 'Mohit'}
                </p>
                <p className="text-[11px] text-slate-400 truncate">{user?.email || 'mohit@lifeos.internal'}</p>
                <span className="inline-block mt-1.5 text-[9px] font-mono font-semibold px-2 py-0.5 rounded-md bg-brand-500/10 text-brand-600 dark:text-brand-300 border border-brand-500/20">
                  {user?.plan || 'LifeOS Pro Matrix'}
                </span>
              </div>

              <div className="p-1 space-y-0.5">
                <DropdownItem icon={User} onClick={() => navigate('/profile')}>
                  My Profile
                </DropdownItem>
                <DropdownItem icon={Settings} onClick={() => navigate('/settings')}>
                  System Settings
                </DropdownItem>
                <DropdownItem
                  icon={Shield}
                  onClick={() => navigate('/rewards')}
                  badge={<span className="text-[10px] font-mono text-brand-500">2,450 XP</span>}
                >
                  Matrix Level 8
                </DropdownItem>
                <DropdownDivider />
                <DropdownItem icon={LogOut} danger onClick={handleLogout}>
                  Sign Out
                </DropdownItem>
              </div>
            </Dropdown>
          </div>
        </div>
      </header>

      {/* Global Command Search Modal */}
      <CommandPaletteModal isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} />

      {/* Quick Add Modal */}
      <QuickAddModal isOpen={isQuickAddOpen} onClose={() => setIsQuickAddOpen(false)} />
    </>
  )
}
