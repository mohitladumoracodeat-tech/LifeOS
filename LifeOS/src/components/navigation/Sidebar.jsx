import { useState, useEffect, useMemo } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  CheckSquare,
  Repeat,
  Flame,
  Calendar,
  BellRing,
  Target,
  FileText,
  BookOpen,
  ShoppingBag,
  Activity,
  Compass,
  Wallet,
  Sparkles,
  TrendingUp,
  Award,
  Settings,
  LifeBuoy,
  User,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  ChevronDown,
  X,
  Zap,
  ShieldCheck,
} from 'lucide-react'
import Tooltip from '../ui/Tooltip'
import { alertInfo, alertConfirm, alertSuccess } from '../../utils/alert'
import { useAuth } from '../../hooks/useAuth'

const STORAGE_KEY = 'lifeos_sidebar_collapsed'

export default function Sidebar({ isMobileOpen, setIsMobileOpen }) {
  const location = useLocation()
  const navigate = useNavigate()
  const { user, logout } = useAuth()

  // Desktop Collapsed State with LocalStorage Persistence
  const [isCollapsed, setIsCollapsed] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) === 'true'
    } catch {
      return false
    }
  })

  // Set of expanded submenus (keyed by parent route path)
  const [expandedSubmenus, setExpandedSubmenus] = useState(() => {
    const initial = new Set()
    if (location.pathname.startsWith('/tasks')) initial.add('/tasks')
    if (location.pathname.startsWith('/finance')) initial.add('/finance')
    if (location.pathname.startsWith('/health')) initial.add('/health')
    return initial
  })

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, String(isCollapsed))
    } catch {
      // ignore restricted storage
    }
  }, [isCollapsed])

  // Automatically expand parent submenu when active route changes
  useEffect(() => {
    setExpandedSubmenus((prev) => {
      const next = new Set(prev)
      if (location.pathname.startsWith('/tasks')) next.add('/tasks')
      if (location.pathname.startsWith('/finance')) next.add('/finance')
      if (location.pathname.startsWith('/health')) next.add('/health')
      return next
    })
  }, [location.pathname])

  // Close mobile drawer on route transition
  useEffect(() => {
    setIsMobileOpen?.(false)
  }, [location.pathname, setIsMobileOpen])

  // Prevent background scrolling while mobile drawer is open
  useEffect(() => {
    if (isMobileOpen) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => {
      document.body.style.overflow = ''
    }
  }, [isMobileOpen])

  // Close mobile drawer on Escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isMobileOpen) {
        setIsMobileOpen?.(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isMobileOpen, setIsMobileOpen])

  const toggleSubmenu = (path, e) => {
    e.preventDefault()
    e.stopPropagation()
    setExpandedSubmenus((prev) => {
      const next = new Set(prev)
      if (next.has(path)) {
        next.delete(path)
      } else {
        next.add(path)
      }
      return next
    })
  }

  const handleSignOut = async () => {
    const res = await alertConfirm({
      title: 'Sign Out of LifeOS?',
      text: 'Your current telemetry and workspace state will remain safely encrypted.',
      confirmText: 'Sign Out',
    })
    if (res?.isConfirmed) {
      await logout()
      alertSuccess({ title: 'Signed out successfully' })
      navigate('/login')
    }
  }

  // 7 Structured Navigation Groups
  const navigationGroups = useMemo(
    () => [
      {
        id: 'overview',
        label: 'Overview',
        items: [
          {
            name: 'Dashboard',
            path: '/dashboard',
            icon: LayoutDashboard,
            badge: 'Live',
            badgeVariant: 'sage',
          },
        ],
      },
      {
        id: 'productivity',
        label: 'Productivity',
        items: [
          {
            name: 'Tasks',
            path: '/tasks',
            icon: CheckSquare,
            badge: '8',
            subItems: [
              { name: 'All Tasks', path: '/tasks' },
              { name: 'Kanban Board', path: '/tasks/board' },
            ],
          },
          {
            name: 'Routines',
            path: '/routines',
            icon: Repeat,
          },
          {
            name: 'Habits',
            path: '/habits',
            icon: Flame,
            badge: '94%',
            badgeVariant: 'terracotta',
          },
          {
            name: 'Calendar',
            path: '/calendar',
            icon: Calendar,
          },
          {
            name: 'Reminders',
            path: '/reminders',
            icon: BellRing,
          },
          {
            name: 'Goals & OKRs',
            path: '/goals',
            icon: Target,
          },
        ],
      },
      {
        id: 'personal',
        label: 'Personal Management',
        items: [
          {
            name: 'Notes',
            path: '/notes',
            icon: FileText,
          },
          {
            name: 'Journal',
            path: '/journal',
            icon: BookOpen,
          },
          {
            name: 'Shopping',
            path: '/shopping',
            icon: ShoppingBag,
          },
        ],
      },
      {
        id: 'wellness',
        label: 'Wellness',
        items: [
          {
            name: 'Health',
            path: '/health',
            icon: Activity,
            badge: 'Optimal',
            badgeVariant: 'sage',
            subItems: [
              { name: 'Telemetry Overview', path: '/health' },
              { name: 'Hydration Intake', path: '/health/water' },
              { name: 'Sleep Architecture', path: '/health/sleep' },
              { name: 'Workout Training', path: '/health/exercise' },
            ],
          },
          {
            name: 'Focus Mode',
            path: '/focus',
            icon: Compass,
          },
        ],
      },
      {
        id: 'finance',
        label: 'Finance',
        items: [
          {
            name: 'Finance',
            path: '/finance',
            icon: Wallet,
            subItems: [
              { name: 'Overview', path: '/finance' },
              { name: 'Income Streams', path: '/finance/income' },
              { name: 'Expenses', path: '/finance/expenses' },
              { name: 'Envelope Budgets', path: '/finance/budget' },
              { name: 'Savings Vaults', path: '/finance/savings' },
            ],
          },
        ],
      },
      {
        id: 'insights',
        label: 'Insights',
        items: [
          {
            name: 'AI Assistant',
            path: '/assistant',
            icon: Sparkles,
            badge: 'AI',
            badgeVariant: 'terracotta',
            glow: true,
          },
          {
            name: 'Analytics',
            path: '/analytics',
            icon: TrendingUp,
          },
          {
            name: 'Rewards',
            path: '/rewards',
            icon: Award,
            badge: 'XP',
            badgeVariant: 'slate',
          },
        ],
      },
      {
        id: 'system',
        label: 'System',
        items: [
          {
            name: 'Settings',
            path: '/settings',
            icon: Settings,
          },
          {
            name: 'Profile',
            path: '/profile',
            icon: User,
          },
          {
            name: 'Help & Support',
            icon: LifeBuoy,
            action: () => {
              alertInfo({
                title: 'LifeOS Neural Telemetry & Support',
                text: 'LifeOS Platform v1.0.0 • Keyboard Shortcut: Ctrl+K / ⌘K opens the global command palette. Support pipeline active 24/7.',
              })
            },
          },
        ],
      },
    ],
    []
  )

  const isRouteActive = (itemPath) => {
    if (!itemPath) return false
    if (itemPath === '/dashboard') return location.pathname === '/dashboard'
    return location.pathname === itemPath || location.pathname.startsWith(itemPath + '/')
  }

  const renderBadge = (badge, variant) => {
    if (!badge) return null
    const colorClasses = {
      sage: 'bg-brand-500/15 text-brand-700 dark:text-brand-300 border-brand-500/25',
      emerald: 'bg-brand-500/15 text-brand-700 dark:text-brand-300 border-brand-500/25',
      terracotta: 'bg-terracotta-500/15 text-terracotta-700 dark:text-terracotta-300 border-terracotta-500/25',
      amber: 'bg-terracotta-500/15 text-terracotta-700 dark:text-terracotta-300 border-terracotta-500/25',
      slate: 'bg-slate-blue-500/15 text-slate-blue-700 dark:text-slate-blue-300 border-slate-blue-500/25',
      indigo: 'bg-brand-500/15 text-brand-700 dark:text-brand-300 border-brand-500/25',
      purple: 'bg-terracotta-500/15 text-terracotta-700 dark:text-terracotta-300 border-terracotta-500/25',
    }
    const applied = colorClasses[variant] || 'bg-ivory-200/80 dark:bg-white/[0.06] text-slate-700 dark:text-ivory-200 border-transparent'

    return (
      <span
        className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-md border shrink-0 transition-colors ${applied}`}
      >
        {badge}
      </span>
    )
  }

  const sidebarContent = (
    <div className="flex flex-col h-full select-none text-forest-500 dark:text-ivory-200">
      {/* 1. Header & Brand Section */}
      <div className="flex items-center justify-between px-3.5 py-3.5 border-b border-forest-500/10 dark:border-white/[0.08] shrink-0">
        <NavLink
          to="/dashboard"
          className="flex items-center gap-3 group min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 rounded-xl p-1"
          title="LifeOS Dashboard"
        >
          {/* Logo Icon Mark (Alterra Deep Forest to Sage to Terracotta Gradient) */}
          <div className="relative flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-tr from-forest-500 via-brand-500 to-terracotta-500 text-white shadow-md shadow-brand-500/20 group-hover:shadow-brand-500/40 transition-all duration-300 shrink-0">
            <Zap className="w-4 h-4 text-white fill-white/20 transition-transform duration-300 group-hover:scale-110" />
            <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-brand-500 border-2 border-white dark:border-[#16221F] rounded-full" />
          </div>

          {!isCollapsed && (
            <div className="min-w-0 transition-opacity duration-200">
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold tracking-wide text-sm font-mono text-forest-500 dark:text-ivory-200">
                  LifeOS
                </span>
                <span className="text-[10px] font-mono font-bold px-1.5 py-0.2 rounded-full bg-brand-500/10 text-brand-700 dark:text-brand-300 border border-brand-500/25">
                  PRO
                </span>
              </div>
              <p className="text-[10.5px] font-medium text-muted-foreground dark:text-ivory-400 truncate">
                Personal Life System
              </p>
            </div>
          )}
        </NavLink>

        {/* Desktop Collapse / Expand Toggle Button */}
        <button
          type="button"
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="hidden md:flex items-center justify-center w-7 h-7 rounded-lg text-muted-foreground hover:text-forest-500 dark:text-ivory-400 dark:hover:text-ivory-200 hover:bg-ivory-200/50 dark:hover:bg-white/[0.06] transition-colors focus-visible:ring-2 focus-visible:ring-brand-500/50"
          title={isCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
          aria-label={isCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
        >
          {isCollapsed ? (
            <PanelLeftOpen className="w-4 h-4" />
          ) : (
            <PanelLeftClose className="w-4 h-4" />
          )}
        </button>

        {/* Mobile Close Button */}
        <button
          type="button"
          onClick={() => setIsMobileOpen?.(false)}
          className="md:hidden flex items-center justify-center w-8 h-8 rounded-lg text-muted-foreground hover:text-forest-500 dark:text-ivory-400 dark:hover:text-ivory-200 hover:bg-ivory-200/50 dark:hover:bg-white/[0.06] transition-colors"
          aria-label="Close navigation drawer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* 2. Navigation List */}
      <div className="flex-1 overflow-y-auto px-2.5 py-3 space-y-5 custom-scroll">
        {navigationGroups.map((group) => (
          <div key={group.id} className="space-y-1">
            {/* Group Label */}
            {!isCollapsed ? (
              <h4 className="px-3 text-[10px] font-bold tracking-wider text-muted-foreground dark:text-ivory-400 uppercase font-mono">
                {group.label}
              </h4>
            ) : (
              <div className="h-px mx-2 my-2 bg-slate-200/70 dark:bg-white/[0.06]" />
            )}

            {/* Menu Items */}
            {group.items.map((item) => {
              const Icon = item.icon
              const hasSubItems = Array.isArray(item.subItems) && item.subItems.length > 0
              const isActive = isRouteActive(item.path)
              const isSubmenuOpen = expandedSubmenus.has(item.path)

              // Interactive node for items with subItems vs regular links
              if (item.action) {
                const actionButton = (
                  <button
                    type="button"
                    onClick={item.action}
                    className={`w-full group relative flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-ivory-300 hover:text-forest-500 dark:hover:text-white hover:bg-ivory-100/80 dark:hover:bg-white/[0.05] transition-all duration-150 ${
                      isCollapsed ? 'justify-center px-0' : ''
                    }`}
                  >
                    <Icon className="w-4 h-4 text-muted-foreground dark:text-ivory-400 group-hover:text-forest-500 dark:group-hover:text-ivory-200 transition-colors shrink-0" />
                    {!isCollapsed && <span className="truncate">{item.name}</span>}
                  </button>
                )

                return isCollapsed ? (
                  <Tooltip key={item.name} content={item.name} position="right">
                    {actionButton}
                  </Tooltip>
                ) : (
                  <div key={item.name}>{actionButton}</div>
                )
              }

              const itemNode = (
                <div key={item.path} className="space-y-1">
                  <div className="relative flex items-center">
                    <NavLink
                      to={item.path}
                      className={`w-full group relative flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold transition-all duration-150 ${
                        isActive
                          ? 'bg-brand-50/90 dark:bg-brand-500/[0.14] text-brand-900 dark:text-brand-300 font-bold border border-brand-200/80 dark:border-brand-500/25'
                          : 'text-slate-700 dark:text-ivory-300 hover:text-forest-500 dark:hover:text-white hover:bg-ivory-100/80 dark:hover:bg-white/[0.05] border border-transparent'
                      } ${isCollapsed ? 'justify-center px-0' : ''}`}
                    >
                      {/* Active indicator bar */}
                      {isActive && (
                        <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-gradient-to-b from-brand-600 to-terracotta-500" />
                      )}

                      {/* Icon */}
                      <div
                        className={`relative flex items-center justify-center shrink-0 transition-transform duration-150 group-hover:scale-105 ${
                          isActive
                            ? 'text-brand-700 dark:text-brand-400'
                            : item.glow
                            ? 'text-terracotta-500 dark:text-terracotta-400'
                            : 'text-muted-foreground dark:text-ivory-400 group-hover:text-forest-500 dark:group-hover:text-ivory-200'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                        {item.glow && (
                          <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-terracotta-500 animate-ping opacity-75" />
                        )}
                      </div>

                      {/* Name & Badge */}
                      {!isCollapsed && (
                        <>
                          <span className="truncate flex-1 tracking-tight">{item.name}</span>
                          {renderBadge(item.badge, item.badgeVariant)}
                        </>
                      )}
                    </NavLink>

                    {/* Submenu Expand Chevron */}
                    {!isCollapsed && hasSubItems && (
                      <button
                        type="button"
                        onClick={(e) => toggleSubmenu(item.path, e)}
                        className="absolute right-2 p-1 text-muted-foreground hover:text-forest-500 dark:text-ivory-400 dark:hover:text-ivory-200 hover:bg-ivory-200/50 dark:hover:bg-white/[0.08] rounded-md transition-colors"
                        title={isSubmenuOpen ? 'Collapse Submenu' : 'Expand Submenu'}
                        aria-label="Toggle Submenu"
                      >
                        <ChevronDown
                          className={`w-3.5 h-3.5 transition-transform duration-200 ${
                            isSubmenuOpen ? 'rotate-180 text-brand-600 dark:text-brand-400' : ''
                          }`}
                        />
                      </button>
                    )}
                  </div>

                  {/* Nested Sub-navigation list */}
                  {!isCollapsed && hasSubItems && isSubmenuOpen && (
                    <div className="ml-5 pl-3.5 border-l border-border dark:border-white/[0.08] space-y-1 py-1 animate-in fade-in slide-in-from-top-1 duration-150">
                      {item.subItems.map((sub) => {
                        const isSubActive = location.pathname === sub.path
                        return (
                          <NavLink
                            key={sub.path}
                            to={sub.path}
                            className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[11px] font-medium transition-all ${
                              isSubActive
                                ? 'text-brand-800 dark:text-brand-300 bg-brand-50/70 dark:bg-brand-500/10 font-bold'
                                : 'text-muted-foreground dark:text-ivory-400 hover:text-forest-500 dark:hover:text-ivory-100 hover:bg-ivory-100/50 dark:hover:bg-white/[0.03]'
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full transition-colors ${
                                isSubActive ? 'bg-brand-500' : 'bg-slate-300 dark:bg-slate-600'
                              }`}
                            />
                            <span className="truncate">{sub.name}</span>
                          </NavLink>
                        )
                      })}
                    </div>
                  )}
                </div>
              )

              if (isCollapsed) {
                const tooltipText = hasSubItems ? `${item.name} (${item.subItems.length} views)` : item.name
                return (
                  <Tooltip key={item.path} content={tooltipText} position="right">
                    {itemNode}
                  </Tooltip>
                )
              }

              return itemNode
            })}
          </div>
        ))}
      </div>

      {/* 3. Floating System Status Pill */}
      {!isCollapsed && (
        <div className="mx-2.5 mb-2 px-3 py-2 rounded-xl bg-ivory-100/70 dark:bg-white/[0.03] border border-border dark:border-white/[0.06] flex items-center justify-between text-[11px]">
          <div className="flex items-center gap-2">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-brand-500" />
            </span>
            <span className="font-mono text-slate-700 dark:text-ivory-400">System Core</span>
          </div>
          <span className="font-mono text-brand-700 dark:text-brand-300 font-semibold flex items-center gap-1 text-[10px]">
            <ShieldCheck className="w-3 h-3" /> Online
          </span>
        </div>
      )}

      {/* 4. Bottom User Profile Section */}
      <div className="p-2.5 border-t border-border dark:border-white/[0.08] shrink-0">
        {!isCollapsed ? (
          <div className="p-2 rounded-xl bg-ivory-50/80 dark:bg-white/[0.02] border border-border dark:border-white/[0.06] flex items-center justify-between gap-2">
            <NavLink
              to="/profile"
              className="flex items-center gap-2.5 min-w-0 group flex-1"
              title="View Profile"
            >
              <div className="relative w-8 h-8 rounded-full overflow-hidden shrink-0 border border-border">
                {user?.avatar ? (
                  <img
                    src={user.avatar}
                    alt={user.displayName || 'User Avatar'}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                  />
                ) : (
                  <div className="w-full h-full bg-brand-500/10 text-brand-700 dark:text-brand-300 flex items-center justify-center font-bold text-xs font-mono">
                    {user?.displayName ? user.displayName.charAt(0).toUpperCase() : 'U'}
                  </div>
                )}
                <span className="absolute bottom-0 right-0 w-2 h-2 rounded-full bg-brand-500 border border-white dark:border-[#16221F]" />
              </div>

              <div className="min-w-0 flex-1">
                <h5 className="text-xs font-bold text-foreground dark:text-ivory-200 truncate group-hover:text-brand-700 dark:group-hover:text-brand-400 transition-colors">
                  {user?.displayName || user?.name || 'LifeOS Operator'}
                </h5>
                <p className="text-[10px] text-muted-foreground dark:text-ivory-400 truncate font-mono">
                  {user?.email || 'operator@lifeos.internal'}
                </p>
              </div>
            </NavLink>

            <button
              type="button"
              onClick={handleSignOut}
              className="p-1.5 text-muted-foreground hover:text-terracotta-600 dark:text-ivory-400 dark:hover:text-terracotta-400 hover:bg-terracotta-50 dark:hover:bg-terracotta-500/10 rounded-lg transition-colors shrink-0"
              title="Sign Out"
              aria-label="Sign Out"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2">
            <Tooltip content={user?.displayName || 'User Profile'} position="right">
              <NavLink
                to="/profile"
                className="relative block w-8 h-8 rounded-full overflow-hidden border border-border hover:ring-2 hover:ring-brand-500 transition-all"
              >
                {user?.avatar ? (
                  <img
                    src={user.avatar}
                    alt={user.displayName || 'Avatar'}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-brand-500/10 text-brand-700 dark:text-brand-300 flex items-center justify-center font-bold text-xs font-mono">
                    {user?.displayName ? user.displayName.charAt(0).toUpperCase() : 'U'}
                  </div>
                )}
                <span className="absolute bottom-0 right-0 w-2 h-2 rounded-full bg-brand-500 border border-white dark:border-[#16221F]" />
              </NavLink>
            </Tooltip>

            <Tooltip content="Sign Out" position="right">
              <button
                type="button"
                onClick={handleSignOut}
                className="p-2 text-muted-foreground hover:text-terracotta-600 dark:text-ivory-400 dark:hover:text-terracotta-400 hover:bg-terracotta-50 dark:hover:bg-terracotta-500/10 rounded-lg transition-colors"
                aria-label="Sign Out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </Tooltip>
          </div>
        )}
      </div>
    </div>
  )

  return (
    <>
      {/* Desktop Floating Sidebar Panel (Coordinated Light Warm Ivory / Dark Forest Card) */}
      <aside
        className={`hidden md:flex flex-col sticky top-4 h-[calc(100vh-2rem)] my-4 ml-4 rounded-2xl bg-ivory-100/90 dark:bg-dark-card/90 backdrop-blur-xl border border-forest-500/15 dark:border-white/[0.08] shadow-[0_8px_32px_rgba(27,42,38,0.06)] dark:shadow-[0_12px_40px_rgba(10,18,15,0.85)] transition-all duration-300 ease-in-out z-30 shrink-0 ${
          isCollapsed ? 'w-[76px]' : 'w-64'
        }`}
      >
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Overlay Backdrop */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 bg-forest-900/50 dark:bg-black/75 backdrop-blur-sm z-40 md:hidden animate-in fade-in duration-200"
          onClick={() => setIsMobileOpen?.(false)}
          aria-hidden="true"
        />
      )}

      {/* Mobile Drawer Slide-in Panel */}
      <aside
        className={`fixed inset-y-0 left-0 w-72 sm:w-80 bg-ivory-100/95 dark:bg-dark-card/95 backdrop-blur-2xl border-r border-forest-500/15 dark:border-white/[0.08] shadow-2xl z-50 md:hidden transform transition-transform duration-300 ease-out ${
          isMobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        aria-label="Mobile Navigation"
      >
        {sidebarContent}
      </aside>
    </>
  )
}
