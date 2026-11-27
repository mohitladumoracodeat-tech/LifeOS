import { Link, useLocation } from 'react-router-dom'
import { ChevronRight, Home } from 'lucide-react'

const routeNameMap = {
  dashboard: 'Dashboard',
  tasks: 'Tasks',
  create: 'Create',
  board: 'Board',
  routines: 'Routines',
  habits: 'Habits',
  calendar: 'Calendar',
  reminders: 'Reminders',
  notifications: 'Notifications',
  goals: 'Goals',
  notes: 'Notes',
  journal: 'Journal',
  focus: 'Focus Matrix',
  shopping: 'Shopping Lists',
  finance: 'Finance Core',
  income: 'Income Streams',
  expenses: 'Expense Tracking',
  budget: 'Budget Allocations',
  savings: 'Vault & Savings',
  health: 'Health Telemetry',
  water: 'Hydration',
  sleep: 'Sleep Telemetry',
  exercise: 'Workouts',
  analytics: 'Analytics & Insights',
  rewards: 'Rewards & XP',
  assistant: 'AI Neural Assistant',
  profile: 'User Profile',
  settings: 'System Settings',
}

export default function Breadcrumb() {
  const location = useLocation()
  const pathnames = location.pathname.split('/').filter((x) => x)

  if (pathnames.length === 0 || (pathnames.length === 1 && pathnames[0] === 'dashboard')) {
    return (
      <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-dark-text-muted">
        <Home className="w-3.5 h-3.5 text-brand-500" />
        <span>Command Center</span>
        <ChevronRight className="w-3.5 h-3.5 opacity-40" />
        <span className="text-slate-900 dark:text-dark-text-primary font-semibold">
          Dashboard
        </span>
      </div>
    )
  }

  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs font-medium">
      <Link
        to="/dashboard"
        className="flex items-center gap-1 text-slate-400 hover:text-brand-500 dark:text-dark-text-muted dark:hover:text-brand-400 transition-colors"
      >
        <Home className="w-3.5 h-3.5" />
      </Link>
      {pathnames.map((value, index) => {
        const to = `/${pathnames.slice(0, index + 1).join('/')}`
        const isLast = index === pathnames.length - 1
        const title = routeNameMap[value.toLowerCase()] || value.charAt(0).toUpperCase() + value.slice(1)

        return (
          <div key={to} className="flex items-center gap-1.5">
            <ChevronRight className="w-3.5 h-3.5 text-slate-300 dark:text-dark-border" />
            {isLast ? (
              <span className="font-semibold text-slate-900 dark:text-dark-text-primary capitalize truncate max-w-[150px]">
                {title}
              </span>
            ) : (
              <Link
                to={to}
                className="text-slate-500 dark:text-dark-text-secondary hover:text-brand-500 dark:hover:text-brand-400 transition-colors capitalize truncate max-w-[120px]"
              >
                {title}
              </Link>
            )}
          </div>
        )
      })}
    </nav>
  )
}
