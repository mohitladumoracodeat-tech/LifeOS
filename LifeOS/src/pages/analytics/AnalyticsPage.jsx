import {
  Activity,
  TrendingUp,
  BarChart3,
  Flame,
  CheckCircle2,
  Clock,
  Sparkles,
} from 'lucide-react'
import { Card } from '../../components/ui/Card'
import { ProgressBar } from '../../components/ui/ProgressBar'

export default function AnalyticsPage() {
  const metrics = [
    { label: 'Weekly Execution Velocity', value: '94.2%', change: '+6.1%', positive: true },
    { label: 'Circadian Routine Adherence', value: '88.5%', change: '+3.4%', positive: true },
    { label: 'Deep Focus Concentration', value: '18.4 hrs', change: '+2.5 hrs', positive: true },
    { label: 'Operational Burn Ratio', value: '28.4%', change: '-4.2%', positive: true },
  ]

  const weeklyActivity = [
    { day: 'Mon', tasks: 12, focusMins: 150 },
    { day: 'Tue', tasks: 15, focusMins: 180 },
    { day: 'Wed', tasks: 9, focusMins: 120 },
    { day: 'Thu', tasks: 14, focusMins: 175 },
    { day: 'Fri', tasks: 11, focusMins: 140 },
    { day: 'Sat', tasks: 6, focusMins: 60 },
    { day: 'Sun', tasks: 8, focusMins: 90 },
  ]

  return (
    <div className="space-y-8 animate-fade-in max-w-5xl mx-auto">
      {/* Header */}
      <div className="border-b border-border/40 pb-6">
        <div className="flex items-center gap-2 text-primary font-mono text-xs uppercase tracking-wider mb-1">
          <Activity className="w-4 h-4" />
          <span>Aggregated System Telemetry</span>
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight text-foreground">
          Analytics & Performance Velocity
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Productivity correlation models, habit streaks, focus time heatmaps, and velocity tracking.
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {metrics.map((m) => (
          <Card key={m.label} className="p-5 bg-card/70 backdrop-blur-sm border-border/60">
            <span className="text-xs text-muted-foreground">{m.label}</span>
            <div className="text-2xl font-black font-mono text-foreground mt-2">{m.value}</div>
            <span className="text-xs font-semibold text-emerald-500 mt-1 block font-mono">
              {m.change} vs prior cycle
            </span>
          </Card>
        ))}
      </div>

      {/* Velocity Breakdown Chart Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="p-6 bg-card/70 backdrop-blur-sm border-border/60">
          <h3 className="text-base font-bold text-foreground mb-4 flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-primary" />
            <span>Weekly Task Completion Output</span>
          </h3>
          <div className="flex items-end justify-between h-44 pt-6 gap-2">
            {weeklyActivity.map((w) => {
              const heightPct = Math.round((w.tasks / 16) * 100)
              return (
                <div key={w.day} className="flex-1 flex flex-col items-center gap-2">
                  <div
                    className="w-full bg-primary/20 hover:bg-primary transition-all rounded-t-lg relative group"
                    style={{ height: `${heightPct}%` }}
                  >
                    <span className="absolute -top-7 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 text-[10px] bg-foreground text-background font-mono px-1.5 py-0.5 rounded transition-all">
                      {w.tasks}
                    </span>
                  </div>
                  <span className="text-xs font-mono text-muted-foreground">{w.day}</span>
                </div>
              )
            })}
          </div>
        </Card>

        <Card className="p-6 bg-card/70 backdrop-blur-sm border-border/60">
          <h3 className="text-base font-bold text-foreground mb-4 flex items-center gap-2">
            <Clock className="w-4 h-4 text-emerald-500" />
            <span>Deep Work Minutes per Cycle</span>
          </h3>
          <div className="flex items-end justify-between h-44 pt-6 gap-2">
            {weeklyActivity.map((w) => {
              const heightPct = Math.round((w.focusMins / 200) * 100)
              return (
                <div key={w.day} className="flex-1 flex flex-col items-center gap-2">
                  <div
                    className="w-full bg-emerald-500/20 hover:bg-emerald-500 transition-all rounded-t-lg relative group"
                    style={{ height: `${heightPct}%` }}
                  >
                    <span className="absolute -top-7 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 text-[10px] bg-foreground text-background font-mono px-1.5 py-0.5 rounded transition-all">
                      {w.focusMins}m
                    </span>
                  </div>
                  <span className="text-xs font-mono text-muted-foreground">{w.day}</span>
                </div>
              )
            })}
          </div>
        </Card>
      </div>
    </div>
  )
}
