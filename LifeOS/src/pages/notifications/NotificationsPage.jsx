import { Bell, CheckCircle2, ShieldAlert, Cpu, Sparkles } from 'lucide-react'
import { Card } from '../../components/ui/Card'
import { Badge } from '../../components/ui/Badge'

export default function NotificationsPage() {
  const notifications = [
    {
      id: 'ntf-1',
      title: 'Cloud Firestore Native Sync Operational',
      description: 'Zero data discrepancies detected across multi-region databases in asia-south1.',
      time: '10m ago',
      type: 'system',
      icon: Cpu,
    },
    {
      id: 'ntf-2',
      title: 'Goal Vector Milestone Achieved',
      description: 'Milestone "Integrate offline-first dual caching" marked complete.',
      time: '1h ago',
      type: 'goal',
      icon: Sparkles,
    },
    {
      id: 'ntf-3',
      title: 'Circadian Routine Synchronization Complete',
      description: 'Morning Priming Protocol executed with 100% adherence score.',
      time: '4h ago',
      type: 'routine',
      icon: CheckCircle2,
    },
  ]

  return (
    <div className="space-y-8 animate-fade-in max-w-4xl mx-auto">
      <div className="border-b border-border/40 pb-6">
        <div className="flex items-center gap-2 text-primary font-mono text-xs uppercase tracking-wider mb-1">
          <Bell className="w-4 h-4" />
          <span>System Telemetry & Alerts</span>
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight text-foreground">
          System Telemetry & Notifications
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Comprehensive feed of all system alerts, milestones, database syncs, and telemetry.
        </p>
      </div>

      <div className="space-y-3">
        {notifications.map((n) => {
          const Icon = n.icon
          return (
            <Card key={n.id} className="p-4 bg-card/70 backdrop-blur-sm border-border/60 flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0 mt-0.5">
                <Icon className="w-4 h-4" />
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-foreground">{n.title}</h4>
                  <span className="text-xs font-mono text-muted-foreground">{n.time}</span>
                </div>
                <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{n.description}</p>
              </div>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
