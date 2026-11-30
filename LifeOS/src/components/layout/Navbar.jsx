import { useState, useEffect, useRef } from 'react'
import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom'
import {
  Search,
  Plus,
  Bell,
  Sparkles,
  User,
  Settings,
  LogOut,
  LayoutDashboard,
  CheckSquare,
  Repeat,
  Flame,
  Calendar,
  Target,
  FileText,
  BookOpen,
  ShoppingBag,
  Activity,
  Compass,
  Wallet,
  BellRing,
  TrendingUp,
  Award,
  ChevronLeft,
  ChevronRight,
  Zap,
} from 'lucide-react'
import ThemeSwitcher from './ThemeSwitcher'
import CommandPaletteModal from './CommandPaletteModal'
import QuickAddModal from './QuickAddModal'
import Dropdown, { DropdownItem, DropdownDivider } from '../ui/Dropdown'
import { useAuth } from '../../hooks/useAuth'
import { alertConfirm, alertSuccess } from '../../utils/alert'

export default function Navbar() {
  const [isSearchOpen, setIsSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false)
  const [showLeftArrow, setShowLeftArrow] = useState(false)
  const [showRightArrow, setShowRightArrow] = useState(true)
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)

  const navScrollRef = useRef(null)
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  // 18 Core Navigation Modules mapped directly to real application routes
  const navModules = [
    { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { name: 'Tasks', path: '/tasks', icon: CheckSquare },
    { name: 'Routines', path: '/routines', icon: Repeat },
    { name: 'Habits', path: '/habits', icon: Flame },
    { name: 'Calendar', path: '/calendar', icon: Calendar },
    { name: 'Goals', path: '/goals', icon: Target },
    { name: 'Notes', path: '/notes', icon: FileText },
    { name: 'Journal', path: '/journal', icon: BookOpen },
    { name: 'Shopping', path: '/shopping', icon: ShoppingBag },
    { name: 'Health', path: '/health', icon: Activity },
    { name: 'Focus', path: '/focus', icon: Compass },
    { name: 'Finance', path: '/finance', icon: Wallet },
    { name: 'Reminders', path: '/reminders', icon: BellRing },
    { name: 'AI Assistant', path: '/assistant', icon: Sparkles },
    { name: 'Analytics', path: '/analytics', icon: TrendingUp },
    { name: 'Rewards', path: '/rewards', icon: Award },
    { name: 'Settings', path: '/settings', icon: Settings },
    { name: 'Profile', path: '/profile', icon: User },
  ]

  // Load real notifications from localStorage or fallback to clean empty state
  useEffect(() => {
    try {
      const stored = localStorage.getItem('lifeos_notifications')
      if (stored) {
        const parsed = JSON.parse(stored)
        if (Array.isArray(parsed) && parsed.length > 0) {
          setNotifications(parsed)
          setUnreadCount(parsed.filter((n) => n.unread).length)
          return
        }
      }
    } catch {
      // ignore parsing errors
    }
    // Clean default state: no mock/fake notifications
    setNotifications([])
    setUnreadCount(0)
  }, [location.pathname])

  // Global keyboard shortcut for Command/Search palette (Cmd+K / Ctrl+K)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && (e.key === 'k' || e.key === 'K')) {
        e.preventDefault()
        setIsSearchOpen((prev) => !prev)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  // Check scroll positions for left/right gradient chevron indicators
  const checkScrollState = () => {
    const el = navScrollRef.current
    if (!el) return
    const { scrollLeft, scrollWidth, clientWidth } = el
    setShowLeftArrow(scrollLeft > 12)
    setShowRightArrow(scrollLeft < scrollWidth - clientWidth - 12)
  }

  useEffect(() => {
    const el = navScrollRef.current
    if (!el) return

    checkScrollState()
    el.addEventListener('scroll', checkScrollState, { passive: true })
    window.addEventListener('resize', checkScrollState)

    // Smooth horizontal mouse wheel scrolling
    const handleWheel = (e) => {
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return // native horizontal trackpad
      if (e.deltaY !== 0) {
        e.preventDefault()
        el.scrollLeft += e.deltaY * 0.95
        checkScrollState()
      }
    }
    el.addEventListener('wheel', handleWheel, { passive: false })

    return () => {
      el.removeEventListener('scroll', checkScrollState)
      el.removeEventListener('wheel', handleWheel)
      window.removeEventListener('resize', checkScrollState)
    }
  }, [])

  // Route active helper supporting nested routes
  const isRouteActive = (itemPath) => {
    if (!itemPath) return false
    if (itemPath === '/dashboard') return location.pathname === '/dashboard' || location.pathname === '/'
    return location.pathname === itemPath || location.pathname.startsWith(itemPath + '/')
  }

  // Auto-scroll active item into visible center whenever location changes
  useEffect(() => {
    const el = navScrollRef.current
    if (!el) return
    const activeItem = el.querySelector('[data-active="true"]')
    if (activeItem) {
      activeItem.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' })
    }
    setTimeout(checkScrollState, 350)
  }, [location.pathname])

  const scrollNav = (direction) => {
    const el = navScrollRef.current
    if (!el) return
    const amount = direction === 'left' ? -260 : 260
    el.scrollBy({ left: amount, behavior: 'smooth' })
    setTimeout(checkScrollState, 300)
  }

  const handleLogout = async () => {
    const res = await alertConfirm({
      title: 'Sign Out of LifeOS?',
      text: 'Your current telemetry and session state will be safely preserved.',
      confirmText: 'Sign Out',
    })
    if (res?.isConfirmed) {
      logout()
      alertSuccess({ title: 'Logged out successfully' })
      navigate('/login')
    }
  }

  const handleSearchSubmit = (e) => {
    e.preventDefault()
    setIsSearchOpen(true)
  }

  const userName = user?.displayName || user?.name || user?.email?.split('@')[0] || 'Explorer'

  return (
    <>
      <header className="sticky top-0 z-40 w-full glass-header transition-colors duration-250 select-none">
        {/* =========================================================================
            ROW 1: MAIN COMPACT HEADER (Logo, Global Search, Quick Actions, Profile)
        ========================================================================= */}
        <div className="flex items-center justify-between h-14 sm:h-16 px-3 sm:px-6 gap-2 sm:gap-4 max-w-[1720px] mx-auto w-full">
          {/* Left: LifeOS Brand & Logo */}
          <Link
            to="/dashboard"
            className="flex items-center gap-2.5 shrink-0 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40 rounded-2xl p-1"
            aria-label="LifeOS Dashboard Home"
          >
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-br from-forest-900 via-brand-600 to-terracotta-500 p-px shadow-sm flex items-center justify-center text-white ring-1 ring-white/20 group-hover:scale-105 group-hover:shadow-glow-sm transition-all duration-200">
              <Zap className="w-4 h-4 sm:w-4.5 sm:h-4.5 text-ivory-100 transition-transform duration-300 group-hover:rotate-12" />
            </div>
            <div className="flex flex-col">
              <div className="flex items-center gap-1.5">
                <span className="font-mono font-black text-base sm:text-lg tracking-tight gradient-text">
                  LIFEOS
                </span>
                {user?.role && (
                  <span className="hidden lg:inline-flex text-[9px] font-mono font-bold px-2 py-0.5 rounded-full bg-brand-500/10 dark:bg-brand-500/20 text-brand-700 dark:text-brand-300 border border-brand-500/20 uppercase tracking-wider">
                    {user.role}
                  </span>
                )}
              </div>
              <span className="hidden xl:inline-block text-[10px] text-forest-500/70 dark:text-dark-text-muted font-medium -mt-0.5">
                Your Life. Your Goals. Your System.
              </span>
            </div>
          </Link>

          {/* Center: Global Search Input / Command Palette Trigger */}
          <div className="flex-1 max-w-xl mx-2 sm:mx-6">
            <form onSubmit={handleSearchSubmit} className="relative w-full">
              <div
                onClick={() => setIsSearchOpen(true)}
                className="w-full flex items-center gap-2 sm:gap-2.5 px-3 sm:px-4 py-1.5 sm:py-2 rounded-full border border-forest-500/15 dark:border-white/10 bg-white/70 dark:bg-dark-surface/70 text-forest-500 dark:text-dark-text-primary hover:border-brand-500/50 hover:bg-white dark:hover:bg-dark-surface cursor-pointer transition-all duration-200 shadow-subtle group"
                role="search"
                aria-label="Search LifeOS modules, tasks, and telemetry"
              >
                <Search className="w-4 h-4 text-brand-600 dark:text-brand-400 shrink-0 group-hover:scale-110 transition-transform duration-200" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onFocus={() => setIsSearchOpen(true)}
                  placeholder="Search modules, tasks, telemetry..."
                  className="w-full bg-transparent text-xs sm:text-sm text-forest-900 dark:text-dark-text-primary placeholder:text-forest-500/50 dark:placeholder:text-dark-text-muted outline-none cursor-pointer"
                  readOnly
                />
                <kbd className="hidden sm:inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-ivory-100 dark:bg-dark-card border border-forest-500/15 dark:border-dark-border text-[10px] font-mono text-forest-700 dark:text-dark-text-muted shadow-xs shrink-0 tracking-wider">
                  ⌘K
                </kbd>
              </div>
            </form>
          </div>

          {/* Right: Quick Add, Notifications, Theme, Profile */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {/* Quick Add Button */}
            <button
              type="button"
              onClick={() => setIsQuickAddOpen(true)}
              className="hidden md:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-gradient-to-r from-forest-900 via-brand-700 to-brand-600 text-ivory-100 dark:from-brand-600 dark:to-terracotta-600 shadow-sm hover:shadow-glow-sm hover:brightness-105 active:scale-95 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/50"
              aria-label="Open Quick Add Modal"
            >
              <Plus className="w-3.5 h-3.5 text-ivory-100" />
              <span>Quick Add</span>
            </button>
            <button
              type="button"
              onClick={() => setIsQuickAddOpen(true)}
              className="md:hidden flex items-center justify-center w-8 h-8 rounded-full bg-gradient-to-r from-forest-900 via-brand-700 to-brand-600 text-ivory-100 dark:from-brand-600 dark:to-terracotta-600 shadow-sm active:scale-95 transition-transform duration-150 focus-visible:ring-2 focus-visible:ring-brand-500/50"
              title="Quick Add"
              aria-label="Open Quick Add Modal"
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
                  className="relative flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-full border border-forest-500/15 dark:border-white/10 bg-white/70 dark:bg-dark-surface/70 text-forest-700 dark:text-dark-text-secondary hover:text-brand-600 dark:hover:text-brand-400 hover:border-brand-500/40 transition-all duration-200 active:scale-95"
                  aria-label="View system notifications"
                >
                  <Bell className="w-4 h-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 flex items-center justify-center min-w-[16px] h-4 px-1 rounded-full bg-terracotta-500 text-white text-[9px] font-mono font-bold shadow-sm animate-pulse">
                      {unreadCount}
                    </span>
                  )}
                </button>
              }
            >
              <div className="p-3 border-b border-forest-500/10 dark:border-dark-border/60 flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold text-forest-900 dark:text-dark-text-primary">
                    System Telemetry
                  </h4>
                  <p className="text-[10px] text-forest-500/70 dark:text-dark-text-muted">
                    {unreadCount > 0 ? `${unreadCount} unread system alert${unreadCount > 1 ? 's' : ''}` : 'No unread alerts'}
                  </p>
                </div>
                <Link
                  to="/reminders"
                  className="text-[11px] font-semibold text-brand-600 dark:text-brand-400 hover:underline"
                >
                  View All
                </Link>
              </div>

              <div className="p-1 space-y-0.5 max-h-64 overflow-y-auto no-scrollbar">
                {notifications.length === 0 ? (
                  <div className="p-6 text-center text-xs text-forest-500/70 dark:text-dark-text-muted">
                    <Bell className="w-5 h-5 mx-auto mb-1.5 opacity-40 text-brand-500" />
                    <p className="font-semibold text-forest-900 dark:text-dark-text-secondary">No unread notifications</p>
                    <p className="text-[10px] opacity-75 mt-0.5">All operating telemetry is nominal.</p>
                  </div>
                ) : (
                  notifications.map((n) => (
                    <div
                      key={n.id}
                      className="flex items-start gap-2.5 p-2 rounded-xl hover:bg-ivory-100/70 dark:hover:bg-dark-surface/50 transition-colors cursor-pointer"
                    >
                      <div className="p-1.5 rounded-lg bg-brand-500/10 text-brand-600 dark:text-brand-400 shrink-0">
                        <Bell className="w-3.5 h-3.5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-forest-900 dark:text-dark-text-primary line-clamp-1">
                          {n.title}
                        </p>
                        <p className="text-[10px] text-forest-500/60 dark:text-dark-text-muted mt-0.5">
                          {n.time || 'Recent'}
                        </p>
                      </div>
                      {n.unread && (
                        <span className="w-1.5 h-1.5 rounded-full bg-terracotta-500 mt-1 shrink-0" />
                      )}
                    </div>
                  ))
                )}
              </div>
            </Dropdown>

            {/* Theme Switcher (Light / Dark / System) */}
            <ThemeSwitcher />

            {/* User Profile Avatar & Dropdown */}
            <Dropdown
              align="right"
              width="w-60"
              trigger={
                <div
                  className="flex items-center gap-1.5 p-0.5 rounded-full hover:ring-2 hover:ring-brand-500/30 cursor-pointer transition-all duration-200"
                  aria-label="User navigation profile menu"
                >
                  <div className="relative">
                    <img
                      src={user?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=256'}
                      alt="User avatar"
                      className="w-8 h-8 rounded-full object-cover ring-2 ring-brand-500/40 shadow-xs"
                    />
                  </div>
                </div>
              }
            >
              <div className="p-3 border-b border-forest-500/10 dark:border-dark-border/60">
                <p className="text-xs font-bold text-forest-900 dark:text-dark-text-primary truncate">
                  {userName}
                </p>
                <p className="text-[11px] text-forest-500/70 dark:text-dark-text-muted truncate">
                  {user?.email || 'user@lifeos.internal'}
                </p>
                {user?.plan && (
                  <span className="inline-block mt-1.5 text-[9px] font-mono font-semibold px-2 py-0.5 rounded-full bg-brand-500/10 text-brand-700 dark:text-brand-300 border border-brand-500/20">
                    {user.plan}
                  </span>
                )}
              </div>

              <div className="p-1 space-y-0.5">
                <DropdownItem icon={User} onClick={() => navigate('/profile')}>
                  My Profile
                </DropdownItem>
                <DropdownItem icon={Settings} onClick={() => navigate('/settings')}>
                  System Settings
                </DropdownItem>
                <DropdownItem icon={Award} onClick={() => navigate('/rewards')}>
                  Rewards & Achievements
                </DropdownItem>
                <DropdownDivider />
                <DropdownItem icon={LogOut} danger onClick={handleLogout}>
                  Sign Out
                </DropdownItem>
              </div>
            </Dropdown>
          </div>
        </div>

        {/* =========================================================================
            ROW 2: HORIZONTAL MODULE NAVIGATION SLIDER
            All 18 Modules with Organic Natural Pills, Forest Green Active State,
            Left/Right Gradient Chevrons, Touch/Wheel Scroll & Auto-Centering
        ========================================================================= */}
        <div className="relative w-full glass-nav-slider">
          {/* Left Scroll Chevron (Desktop & Tablet) */}
          {showLeftArrow && (
            <div className="hidden md:flex absolute left-0 top-0 bottom-0 z-10 items-center pl-2 pr-6 bg-gradient-to-r from-ivory-100 via-ivory-100/90 to-transparent dark:from-dark-bg dark:via-dark-bg/90 pointer-events-none">
              <button
                type="button"
                onClick={() => scrollNav('left')}
                className="pointer-events-auto w-7 h-7 rounded-full bg-white/90 dark:bg-dark-card/90 border border-forest-500/15 dark:border-white/10 flex items-center justify-center text-forest-800 dark:text-dark-text-primary shadow-subtle hover:bg-brand-500/15 hover:border-brand-500/50 hover:scale-105 active:scale-95 transition-all duration-150"
                aria-label="Scroll modules left"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Horizontal Scroll Navigation Container */}
          <nav
            ref={navScrollRef}
            className="flex items-center gap-1.5 sm:gap-2 px-3 sm:px-6 h-11 sm:h-12 overflow-x-auto whitespace-nowrap no-scrollbar scroll-smooth max-w-[1720px] mx-auto select-none"
            aria-label="Horizontal Module Navigation"
          >
            {navModules.map((item) => {
              const Icon = item.icon
              const active = isRouteActive(item.path)

              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={item.path === '/dashboard'}
                  data-active={active}
                  aria-current={active ? 'page' : undefined}
                  className={`group relative flex items-center gap-1.5 sm:gap-2 px-3 sm:px-3.5 py-1.5 rounded-full text-xs font-semibold tracking-wide transition-all duration-200 shrink-0 select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/50 ${
                    active
                      ? 'bg-forest-900 text-ivory-200 shadow-sm dark:bg-[#243631] dark:text-ivory-100 dark:border dark:border-brand-500/40 dark:shadow-glow-sm'
                      : 'text-forest-900/70 dark:text-ivory-200/70 hover:text-forest-900 dark:hover:text-ivory-100 hover:bg-forest-900/6 dark:hover:bg-white/8'
                  }`}
                >
                  <Icon
                    className={`w-3.5 h-3.5 shrink-0 transition-transform duration-200 group-hover:scale-110 ${
                      active
                        ? 'text-brand-400 dark:text-brand-300'
                        : 'text-forest-500/60 dark:text-dark-text-muted group-hover:text-forest-900 dark:group-hover:text-ivory-100'
                    }`}
                  />
                  <span>{item.name}</span>

                  {/* Active Indicator Pulse */}
                  {active && (
                    <span className="w-1.5 h-1.5 rounded-full bg-brand-400 dark:bg-brand-300 animate-pulse ml-0.5" />
                  )}
                </NavLink>
              )
            })}
          </nav>

          {/* Right Scroll Chevron (Desktop & Tablet) */}
          {showRightArrow && (
            <div className="hidden md:flex absolute right-0 top-0 bottom-0 z-10 items-center pr-2 pl-6 bg-gradient-to-l from-ivory-100 via-ivory-100/90 to-transparent dark:from-dark-bg dark:via-dark-bg/90 pointer-events-none">
              <button
                type="button"
                onClick={() => scrollNav('right')}
                className="pointer-events-auto w-7 h-7 rounded-full bg-white/90 dark:bg-dark-card/90 border border-forest-500/15 dark:border-white/10 flex items-center justify-center text-forest-800 dark:text-dark-text-primary shadow-subtle hover:bg-brand-500/15 hover:border-brand-500/50 hover:scale-105 active:scale-95 transition-all duration-150"
                aria-label="Scroll modules right"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Global Command Search Modal */}
      <CommandPaletteModal
        isOpen={isSearchOpen}
        onClose={() => {
          setIsSearchOpen(false)
          setSearchQuery('')
        }}
        initialQuery={searchQuery}
      />

      {/* Quick Add Modal */}
      <QuickAddModal isOpen={isQuickAddOpen} onClose={() => setIsQuickAddOpen(false)} />
    </>
  )
}
