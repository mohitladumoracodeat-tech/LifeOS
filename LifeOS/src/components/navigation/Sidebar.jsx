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
            badgeVariant: 'emerald',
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
            badgeVariant: 'amber',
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
            badgeVariant: 'emerald',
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
            badgeVariant: 'purple',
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
            badgeVariant: 'indigo',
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
      emerald: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
      amber: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
      purple: 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20',
      indigo: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20',
    }
    const applied = colorClasses[variant] || 'bg-slate-200/80 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-transparent'

    return (
      <span
        className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-md border shrink-0 transition-colors ${applied}`}
      >
        {badge}
      </span>
    )
  }

  const sidebarContent = (
    <div className="flex flex-col h-full select-none text-slate-700 dark:text-slate-200">
      {/* 1. Header & Brand Section */}
      <div className="flex items-center justify-between px-3.5 py-3.5 border-b border-slate-200/80 dark:border-white/[0.08] shrink-0">
        <NavLink
          to="/dashboard"
          className="flex items-center gap-3 group min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded-xl p-1"
          title="LifeOS Dashboard"
        >
          {/* Logo Icon Mark */}
          <div className="relative flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-purple-600 text-white shadow-md shadow-indigo-500/20 group-hover:shadow-indigo-500/40 transition-all duration-300 shrink-0">
            <Zap className="w-4 h-4 text-white fill-white/20 transition-transform duration-300 group-hover:scale-110" />
            <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-emerald-500 border-2 border-white dark:border-[#0F111B] rounded-full" />
          </div>

          {!isCollapsed && (
            <div className="min-w-0 transition-opacity duration-200">
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold tracking-wide text-sm font-mono text-slate-900 dark:text-white">
                  LifeOS
                </span>
                <span className="text-[10px] font-mono font-bold px-1.5 py-0.2 rounded-full bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20">
                  PRO
                </span>
              </div>
              <p className="text-[10.5px] font-medium text-slate-400 dark:text-slate-500 truncate">
                Personal Life System
              </p>
            </div>
          )}
        </NavLink>

        {/* Desktop Collapse / Expand Toggle Button */}
        <button
          type="button"
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="hidden md:flex items-center justify-center w-7 h-7 rounded-lg text-slate-400 hover:text-slate-700 dark:text-slate-500 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors focus-visible:ring-2 focus-visible:ring-indigo-500/50"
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
          className="md:hidden flex items-center justify-center w-8 h-8 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors"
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
              <h4 className="px-3 text-[10px] font-bold tracking-wider text-slate-400 dark:text-slate-500 uppercase font-mono">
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
                    className={`w-full group relative flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/70 dark:hover:bg-white/[0.05] transition-all duration-150 ${
                      isCollapsed ? 'justify-center px-0' : ''
                    }`}
                  >
                    <Icon className="w-4 h-4 text-slate-400 dark:text-slate-500 group-hover:text-slate-700 dark:group-hover:text-slate-300 transition-colors shrink-0" />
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
                          ? 'bg-indigo-50/80 dark:bg-indigo-500/[0.12] text-indigo-600 dark:text-indigo-400 font-bold border border-indigo-200/60 dark:border-indigo-500/20'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/70 dark:hover:bg-white/[0.05] border border-transparent'
                      } ${isCollapsed ? 'justify-center px-0' : ''}`}
                    >
                      {/* Active indicator bar */}
                      {isActive && (
                        <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-gradient-to-b from-indigo-500 to-purple-600" />
                      )}

                      {/* Icon */}
                      <div
                        className={`relative flex items-center justify-center shrink-0 transition-transform duration-150 group-hover:scale-105 ${
                          isActive
                            ? 'text-indigo-600 dark:text-indigo-400'
                            : item.glow
                            ? 'text-purple-500 dark:text-purple-400'
                            : 'text-slate-400 dark:text-slate-500 group-hover:text-slate-700 dark:group-hover:text-slate-300'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                        {item.glow && (
                          <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-purple-500 animate-ping opacity-75" />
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
                        className="absolute right-2 p-1 text-slate-400 hover:text-slate-700 dark:text-slate-500 dark:hover:text-slate-200 hover:bg-slate-200/50 dark:hover:bg-white/[0.08] rounded-md transition-colors"
                        title={isSubmenuOpen ? 'Collapse Submenu' : 'Expand Submenu'}
                        aria-label="Toggle Submenu"
                      >
                        <ChevronDown
                          className={`w-3.5 h-3.5 transition-transform duration-200 ${
                            isSubmenuOpen ? 'rotate-180 text-indigo-500' : ''
                          }`}
                        />
                      </button>
                    )}
                  </div>

                  {/* Nested Sub-navigation list */}
                  {!isCollapsed && hasSubItems && isSubmenuOpen && (
                    <div className="ml-5 pl-3.5 border-l border-slate-200/80 dark:border-white/[0.08] space-y-1 py-1 animate-in fade-in slide-in-from-top-1 duration-150">
                      {item.subItems.map((sub) => {
                        const isSubActive = location.pathname === sub.path
                        return (
                          <NavLink
                            key={sub.path}
                            to={sub.path}
                            className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[11px] font-medium transition-all ${
                              isSubActive
                                ? 'text-indigo-600 dark:text-indigo-400 bg-indigo-50/60 dark:bg-indigo-500/10 font-bold'
                                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100/50 dark:hover:bg-white/[0.03]'
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full transition-colors ${
                                isSubActive ? 'bg-indigo-500' : 'bg-slate-300 dark:bg-slate-600'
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
        <div className="mx-2.5 mb-2 px-3 py-2 rounded-xl bg-slate-100/70 dark:bg-white/[0.03] border border-slate-200/70 dark:border-white/[0.06] flex items-center justify-between text-[11px]">
          <div className="flex items-center gap-2">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
            </span>
            <span className="font-mono text-slate-600 dark:text-slate-400">System Core</span>
          </div>
          <span className="font-mono text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1 text-[10px]">
            <ShieldCheck className="w-3 h-3" /> Online
          </span>
        </div>
      )}

      {/* 4. Bottom User Profile Section */}
      <div className="p-2.5 border-t border-slate-200/80 dark:border-white/[0.08] shrink-0">
        {!isCollapsed ? (
          <div className="p-2 rounded-xl bg-slate-50/80 dark:bg-white/[0.02] border border-slate-200/60 dark:border-white/[0.06] flex items-center justify-between gap-2">
            <NavLink
              to="/profile"
              className="flex items-center gap-2.5 min-w-0 group flex-1"
              title="View Profile"
            >
              <div className="relative w-8 h-8 rounded-full overflow-hidden shrink-0 border border-slate-200 dark:border-white/10">
                {user?.avatar ? (
                  <img
                    src={user.avatar}
                    alt={user.displayName || 'User Avatar'}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                  />
                ) : (
                  <div className="w-full h-full bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold text-xs font-mono">
                    {user?.displayName ? user.displayName.charAt(0).toUpperCase() : 'U'}
                  </div>
                )}
                <span className="absolute bottom-0 right-0 w-2 h-2 rounded-full bg-emerald-500 border border-white dark:border-[#0F111B]" />
              </div>

              <div className="min-w-0 flex-1">
                <h5 className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                  {user?.displayName || user?.name || 'LifeOS Operator'}
                </h5>
                <p className="text-[10px] text-slate-400 dark:text-slate-500 truncate font-mono">
                  {user?.email || 'operator@lifeos.internal'}
                </p>
              </div>
            </NavLink>

            <button
              type="button"
              onClick={handleSignOut}
              className="p-1.5 text-slate-400 hover:text-rose-600 dark:text-slate-500 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 rounded-lg transition-colors shrink-0"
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
                className="relative block w-8 h-8 rounded-full overflow-hidden border border-slate-200 dark:border-white/10 hover:ring-2 hover:ring-indigo-500 transition-all"
              >
                {user?.avatar ? (
                  <img
                    src={user.avatar}
                    alt={user.displayName || 'Avatar'}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold text-xs font-mono">
                    {user?.displayName ? user.displayName.charAt(0).toUpperCase() : 'U'}
                  </div>
                )}
                <span className="absolute bottom-0 right-0 w-2 h-2 rounded-full bg-emerald-500 border border-white dark:border-[#0F111B]" />
              </NavLink>
            </Tooltip>

            <Tooltip content="Sign Out" position="right">
              <button
                type="button"
                onClick={handleSignOut}
                className="p-2 text-slate-400 hover:text-rose-600 dark:text-slate-500 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 rounded-lg transition-colors"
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
      {/* Desktop Floating Sidebar Panel */}
      <aside
        className={`hidden md:flex flex-col sticky top-4 h-[calc(100vh-2rem)] my-4 ml-4 rounded-2xl bg-white/80 dark:bg-[#0F111B]/85 backdrop-blur-xl border border-slate-200/80 dark:border-white/[0.08] shadow-[0_8px_32px_rgba(0,0,0,0.06)] dark:shadow-[0_12px_40px_rgba(0,0,0,0.5)] transition-all duration-300 ease-in-out z-30 shrink-0 ${
          isCollapsed ? 'w-[76px]' : 'w-64'
        }`}
      >
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Overlay Backdrop */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 bg-slate-900/50 dark:bg-black/70 backdrop-blur-sm z-40 md:hidden animate-in fade-in duration-200"
          onClick={() => setIsMobileOpen?.(false)}
          aria-hidden="true"
        />
      )}

      {/* Mobile Drawer Slide-in Panel */}
      <aside
        className={`fixed inset-y-0 left-0 w-72 sm:w-80 bg-white/95 dark:bg-[#0F111B]/95 backdrop-blur-2xl border-r border-slate-200/80 dark:border-white/[0.08] shadow-2xl z-50 md:hidden transform transition-transform duration-300 ease-out ${
          isMobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        aria-label="Mobile Navigation"
      >
        {sidebarContent}
      </aside>
    </>
  )
}
