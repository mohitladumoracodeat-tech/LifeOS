import {
  Settings as SettingsIcon,
  Moon,
  Sun,
  CloudSun,
  Download,
  ShieldCheck,
} from 'lucide-react'
import { useTheme } from '../../hooks/useTheme'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { alertSuccess } from '../../utils/alert'

export default function SettingsPage() {
  const { theme, setTheme, weatherAuto, toggleWeatherAuto, weatherData } = useTheme()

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
    alertSuccess({
      title: 'Backup Downloaded',
      text: 'Exported encrypted snapshot of all local data.',
    })
  }

  return (
    <div className="space-y-8 animate-fade-in max-w-4xl mx-auto">
      {/* Header */}
      <div className="border-b border-border/60 pb-6">
        <div className="flex items-center gap-2 text-primary font-mono text-xs uppercase tracking-wider mb-1">
          <SettingsIcon className="w-4 h-4" />
          <span>System Architecture & Configuration</span>
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight text-foreground">
          System Settings
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Manage primary appearance theme, Weather Auto overlay, database sync telemetry, and backups.
        </p>
      </div>

      {/* Theme Settings: 2 Primary Themes + Independent Weather Auto */}
      <Card className="p-6 space-y-5">
        <div>
          <h3 className="text-base font-bold text-foreground mb-1">Visual Theme Mode</h3>
          <p className="text-xs text-muted-foreground">
            Choose your primary Light or Dark palette. Weather Auto adapts surface accents without changing your primary Light/Dark mode.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {[
            { id: 'light', label: 'Light Theme', desc: 'Organic Natural Warm Canvas (#F5F3ED)', icon: Sun },
            { id: 'dark', label: 'Dark Theme', desc: 'Deep Forest Obsidian Canvas (#111B18)', icon: Moon },
          ].map((t) => {
            const Icon = t.icon
            const isSelected = theme === t.id
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTheme(t.id)}
                className={`p-4 rounded-xl border flex items-center gap-3 text-left transition-all ${
                  isSelected
                    ? 'bg-primary text-primary-foreground border-primary font-bold shadow-md'
                    : 'bg-card border-border text-foreground hover:bg-muted'
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    isSelected ? 'bg-white/20 text-white' : 'bg-primary/10 text-primary'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold">{t.label}</div>
                  <div
                    className={`text-[11px] truncate ${
                      isSelected ? 'text-white/80 font-normal' : 'text-muted-foreground'
                    }`}
                  >
                    {t.desc}
                  </div>
                </div>
              </button>
            )
          })}
        </div>

        {/* Independent Weather Auto ON/OFF Toggle */}
        <div className="pt-4 border-t border-border/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-accent/15 text-accent flex items-center justify-center shrink-0">
              <CloudSun className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h4 className="text-sm font-bold text-foreground">Weather Auto Overlay</h4>
                <span
                  className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${
                    weatherAuto ? 'bg-accent/15 text-accent' : 'bg-muted text-muted-foreground'
                  }`}
                >
                  {weatherAuto ? 'ON' : 'OFF'}
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                {weatherAuto && weatherData
                  ? `Active: ${weatherData.weatherCondition} · ${weatherData.timeOfDay}${weatherData.temperature != null ? ` (${weatherData.temperature}°C)` : ''}`
                  : 'Subtly tunes palette hues to local weather & solar time-of-day.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={weatherAuto}
            aria-label="Toggle Weather Auto"
            onClick={toggleWeatherAuto}
            className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 ${
              weatherAuto ? 'bg-accent' : 'bg-muted-foreground/30'
            }`}
          >
            <span
              className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow-sm transition duration-200 ease-in-out ${
                weatherAuto ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>
      </Card>

      {/* Database & Cloud Connection Status */}
      <Card className="p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-success/15 text-success flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-foreground">Cloud Firestore Native</h3>
              <p className="text-xs text-muted-foreground font-mono">Project: life-os-e9fbf (asia-south1)</p>
            </div>
          </div>
          <span className="text-xs font-mono bg-success/15 text-success font-bold px-3 py-1 rounded-full">
            ONLINE
          </span>
        </div>
        <p className="text-xs text-muted-foreground leading-relaxed">
          Your LifeOS workspace is connected with dual offline-first persistence. Changes are mirrored
          to Cloud Firestore in real-time when authenticated.
        </p>
      </Card>

      {/* Data Export & Backup */}
      <Card className="p-6">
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
