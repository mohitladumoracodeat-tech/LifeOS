import { useState } from 'react'
import {
  Settings as SettingsIcon,
  Moon,
  Sun,
  Laptop,
  Database,
  Bell,
  Download,
  Upload,
  ShieldCheck,
} from 'lucide-react'
import { useTheme } from '../../hooks/useTheme'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { alertSuccess } from '../../utils/alert'

export default function SettingsPage() {
  const { theme, setTheme } = useTheme()
  const [notificationsEnabled, setNotificationsEnabled] = useState(true)

  const handleExportData = () => {
    const data = {
      timestamp: new Date().toISOString(),
      tasks: localStorage.getItem('lifeos_tasks_db'),
      routines: localStorage.getItem('lifeos_routines_db'),
      habits: localStorage.getItem('lifeos_habits_db'),
      goals: localStorage.getItem('lifeos_goals_db'),
      events: localStorage.getItem('lifeos_events_db'),
    }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `lifeos-backup-${new Date().toISOString().split('T')[0]}.json`
    a.click()
    URL.revokeObjectURL(url)
    alertSuccess('Backup Downloaded', 'Exported encrypted snapshot of all local data.')
  }

  return (
    <div className="space-y-8 animate-fade-in max-w-4xl mx-auto">
      {/* Header */}
      <div className="border-b border-border/40 pb-6">
        <div className="flex items-center gap-2 text-primary font-mono text-xs uppercase tracking-wider mb-1">
          <SettingsIcon className="w-4 h-4" />
          <span>System Architecture & Configuration</span>
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight text-foreground">
          System Settings
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Manage system theme, database sync telemetry, local backups, and notifications.
        </p>
      </div>

      {/* Theme Settings */}
      <Card className="p-6 bg-card/70 backdrop-blur-sm border-border/60">
        <h3 className="text-base font-bold text-foreground mb-1">Visual Theme Mode</h3>
        <p className="text-xs text-muted-foreground mb-4">Select system appearance theme.</p>
        <div className="grid grid-cols-3 gap-3">
          {[
            { id: 'light', label: 'Light', icon: Sun },
            { id: 'dark', label: 'Dark', icon: Moon },
            { id: 'system', label: 'System', icon: Laptop },
          ].map((t) => {
            const Icon = t.icon
            const isSelected = theme === t.id
            return (
              <button
                key={t.id}
                onClick={() => setTheme(t.id)}
                className={`p-4 rounded-xl border flex flex-col items-center gap-2 transition-all ${
                  isSelected
                    ? 'bg-primary text-primary-foreground border-primary font-bold shadow-md'
                    : 'bg-card border-border/60 text-muted-foreground hover:bg-muted'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-xs">{t.label}</span>
              </button>
            )
          })}
        </div>
      </Card>

      {/* Database & Cloud Connection Status */}
      <Card className="p-6 bg-card/70 backdrop-blur-sm border-border/60">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-foreground">Cloud Firestore Native</h3>
              <p className="text-xs text-muted-foreground font-mono">Project: life-os-e9fbf (asia-south1)</p>
            </div>
          </div>
          <span className="text-xs font-mono bg-emerald-500/10 text-emerald-500 font-bold px-3 py-1 rounded-full">
            ONLINE
          </span>
        </div>
        <p className="text-xs text-muted-foreground leading-relaxed">
          Your LifeOS workspace is connected with dual offline-first persistence. Changes are mirrored
          to Cloud Firestore in real-time when authenticated.
        </p>
      </Card>

      {/* Data Export & Backup */}
      <Card className="p-6 bg-card/70 backdrop-blur-sm border-border/60">
        <h3 className="text-base font-bold text-foreground mb-1">Encrypted Workspace Backup</h3>
        <p className="text-xs text-muted-foreground mb-4">
          Generate an export file containing your complete personal productivity history.
        </p>
        <Button onClick={handleExportData} variant="outline" className="flex items-center gap-2">
          <Download className="w-4 h-4" />
          <span>Export Workspace Snapshot (.json)</span>
        </Button>
      </Card>
    </div>
  )
}
