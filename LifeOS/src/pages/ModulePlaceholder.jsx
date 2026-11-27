import { useLocation, Link, useParams } from 'react-router-dom'
import {
  Layers,
  ArrowRight,
  Sparkles,
  Zap,
  Activity,
  Plus,
  Compass,
} from 'lucide-react'
import Card from '../components/ui/Card'
import Badge from '../components/ui/Badge'
import Button from '../components/ui/Button'
import { alertInfo } from '../utils/alert'

export default function ModulePlaceholder({ title, group = 'Productivity', description }) {
  const location = useLocation()
  const params = useParams()

  const displayTitle = params.id
    ? `${title || 'Item'} #${params.id}`
    : title || location.pathname.split('/').pop().toUpperCase()

  const handleAction = () => {
    alertInfo({
      title: `${displayTitle} Action`,
      text: `Telemetry interface for ${displayTitle} is operational. Modular business logic will be integrated in Phase 2.`,
    })
  }

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-3xl bg-gradient-to-r from-brand-950/40 via-dark-card to-dark-surface border border-brand-500/20 shadow-glow-sm">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Badge variant="neon" size="sm" dot>
              {group}
            </Badge>
            <span className="text-xs font-mono text-slate-400">
              Route: <code className="text-brand-400">{location.pathname}</code>
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-dark-text-primary">
            {displayTitle}
          </h1>
          <p className="text-xs text-slate-500 dark:text-dark-text-muted max-w-xl">
            {description ||
              `Manage your ${displayTitle.toLowerCase()} workflows, historical logs, and predictive metrics seamlessly in LifeOS.`}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button size="sm" variant="outline" onClick={handleAction} icon={Activity}>
            Run Diagnostic
          </Button>
          <Button size="sm" onClick={handleAction} icon={Plus}>
            New Entry
          </Button>
        </div>
      </div>

      {/* Grid of Telemetry Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card variant="glass" className="space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Module Health</span>
            <Zap className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl font-extrabold font-mono text-slate-900 dark:text-dark-text-primary">
            100%
          </p>
          <p className="text-[11px] text-emerald-500 font-medium">Optimal System State</p>
        </Card>

        <Card variant="glass" className="space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Logged Records</span>
            <Layers className="w-4 h-4 text-brand-400" />
          </div>
          <p className="text-2xl font-extrabold font-mono text-slate-900 dark:text-dark-text-primary">
            24 Items
          </p>
          <p className="text-[11px] text-brand-400 font-medium">Synced with Local Cache</p>
        </Card>

        <Card variant="glass" className="space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>System Pipeline</span>
            <Sparkles className="w-4 h-4 text-electric-purple" />
          </div>
          <p className="text-2xl font-extrabold font-mono text-slate-900 dark:text-dark-text-primary">
            Phase 1
          </p>
          <p className="text-[11px] text-electric-purple font-medium">Foundation Online</p>
        </Card>

        <Card variant="glass" className="space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Sync Latency</span>
            <Compass className="w-4 h-4 text-cyan-400" />
          </div>
          <p className="text-2xl font-extrabold font-mono text-slate-900 dark:text-dark-text-primary">
            4ms
          </p>
          <p className="text-[11px] text-cyan-400 font-medium">Sub-millisecond Pipeline</p>
        </Card>
      </div>

      {/* Main Container Card */}
      <Card
        title={`${displayTitle} Telemetry Console`}
        subtitle="Operational view and record inspection hub"
        action={
          <Badge variant="primary" size="sm">
            Phase 1 Foundation
          </Badge>
        }
      >
        <div className="p-8 text-center space-y-4">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-brand-500/10 border border-brand-500/30 flex items-center justify-center text-brand-500 shadow-glow-sm">
            <Layers className="w-7 h-7" />
          </div>
          <div className="max-w-md mx-auto space-y-1.5">
            <h3 className="text-base font-bold text-slate-900 dark:text-dark-text-primary">
              {displayTitle} Navigation & Interface Active
            </h3>
            <p className="text-xs text-slate-500 dark:text-dark-text-muted leading-relaxed">
              This module's routes, design system tokens, responsive layout, and theme compliance are fully calibrated. Specialized business logic and persistent state managers will be activated in upcoming modules.
            </p>
          </div>
          <div className="pt-2 flex justify-center gap-3">
            <Link to="/dashboard">
              <Button variant="outline" size="sm">
                Return to Dashboard
              </Button>
            </Link>
            <Button size="sm" onClick={handleAction} icon={ArrowRight} iconPosition="right">
              Trigger Mock Event
            </Button>
          </div>
        </div>
      </Card>
    </div>
  )
}
