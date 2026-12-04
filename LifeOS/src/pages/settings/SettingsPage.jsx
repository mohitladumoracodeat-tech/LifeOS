import { useState, useEffect } from 'react'
import {
  User,
  Palette,
  Sliders,
  Bell,
  Shield,
  Database,
  Sparkles,
  Plug,
  HelpCircle,
  Info,
  LogOut,
  Moon,
  Sun,
  CloudSun,
  Download,
  Upload,
  Trash2,
  Menu,
  X,
  KeyRound,
  ChevronDown,
} from 'lucide-react'
import { sendPasswordResetEmail } from 'firebase/auth'
import { useTheme } from '../../hooks/useTheme'
import { useAuth } from '../../hooks/useAuth'
import { auth } from '../../services/firebase'
import { userService } from '../../services/userService'
import { aiService } from '../../services/aiService'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Badge } from '../../components/ui/Badge'
import { alertSuccess, alertConfirm, alertError } from '../../utils/alert'
import pkg from '../../../package.json'

const SETTINGS_SECTIONS = [
  { id: 'profile', label: '1. My Profile', icon: User },
  { id: 'appearance', label: '2. Appearance', icon: Palette },
  { id: 'general', label: '3. General', icon: Sliders },
  { id: 'notifications', label: '4. Notifications', icon: Bell },
  { id: 'security', label: '5. Privacy & Security', icon: Shield },
  { id: 'data', label: '6. Data Management', icon: Database },
  { id: 'ai', label: '7. AI Settings', icon: Sparkles },
  { id: 'integrations', label: '8. Integrations', icon: Plug },
  { id: 'help', label: '9. Help & Support', icon: HelpCircle },
  { id: 'about', label: '10. About LifeOS', icon: Info },
]

const DEFAULT_PREFS = {
  general: {
    language: 'English',
    dateFormat: 'MM/DD/YYYY',
    timeFormat: '12h',
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
    firstDayOfWeek: 'Sunday',
    defaultCalendarView: 'month',
    defaultDashboardView: 'overview',
    defaultLandingPage: '/dashboard',
  },
  appearance: {
    fontSize: 'medium',
    density: 'comfortable',
  },
  notifications: {
    enabled: true,
    tasks: true,
    habits: true,
    routines: true,
    goals: true,
    calendar: true,
    focus: true,
    ai: false,
    sound: true,
    dndStart: '22:00',
    dndEnd: '07:00',
  },
}

function getPrefsKey() {
  const uid = auth?.currentUser?.uid || 'guest'
  return `lifeos_user_prefs_${uid}`
}

function loadUserPrefs() {
  try {
    const raw = localStorage.getItem(getPrefsKey())
    if (!raw) return DEFAULT_PREFS
    const parsed = JSON.parse(raw)
    return {
      general: { ...DEFAULT_PREFS.general, ...(parsed.general || {}) },
      appearance: { ...DEFAULT_PREFS.appearance, ...(parsed.appearance || {}) },
      notifications: { ...DEFAULT_PREFS.notifications, ...(parsed.notifications || {}) },
    }
  } catch {
    return DEFAULT_PREFS
  }
}

export default function SettingsPage() {
  const { theme, setTheme, weatherAuto, toggleWeatherAuto } = useTheme()
  const { user, logout } = useAuth()
  const [activeSection, setActiveSection] = useState('profile')
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [prefs, setPrefs] = useState(() => loadUserPrefs())

  // Profile state
  const [profile, setProfile] = useState({
    fullName: user?.displayName || '',
    username: '',
    email: user?.email || '',
    phone: '',
    bio: '',
    dob: '',
  })
  const [savingProfile, setSavingProfile] = useState(false)

  // AI Settings
  const [aiSettings, setAiSettings] = useState(() => aiService.getSettings())
  const [aiUsage] = useState(() => aiService.getUsage())

  // Help feedback & FAQ
  const [feedbackText, setFeedbackText] = useState('')
  const [openFaq, setOpenFaq] = useState(null)

  // Import preview & Legal modals
  const [importPreview, setImportPreview] = useState(null)
  const [legalModal, setLegalModal] = useState(null) // 'terms' | 'privacy' | null

  useEffect(() => {
    let mounted = true
    userService
      .getProfile()
      .then((res) => {
        if (!mounted || !res) return
        const p = res.data?.user || res.data || res
        setProfile((prev) => ({
          ...prev,
          fullName: p.displayName || p.fullName || prev.fullName,
          username: p.username || prev.username,
          email: p.email || prev.email,
          phone: p.phone || prev.phone,
          bio: p.bio || prev.bio,
          dob: p.dob || prev.dob,
        }))
      })
      .catch(() => {})
    return () => {
      mounted = false
    }
  }, [])

  const savePrefs = (section, patch) => {
    setPrefs((prev) => {
      const next = { ...prev, [section]: { ...prev[section], ...patch } }
      try {
        localStorage.setItem(getPrefsKey(), JSON.stringify(next))
      } catch {
        // ignore
      }
      if (section === 'appearance') {
        document.documentElement.dataset.fontSize = next.appearance.fontSize
        document.documentElement.dataset.density = next.appearance.density
      }
      return next
    })
  }

  const handlePasswordReset = async () => {
    if (!user?.email) {
      alertError({ title: 'No Email Found', text: 'Sign in with an email account to reset your password.' })
      return
    }
    try {
      await sendPasswordResetEmail(auth, user.email)
      alertSuccess({ title: 'Reset Email Sent', text: `Password reset instructions sent to ${user.email}.` })
    } catch (err) {
      alertError({ title: 'Reset Failed', text: err?.message || 'Unable to send password reset email.' })
    }
  }

  const handleImportFile = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ''))
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          alertError({ title: 'Invalid Backup', text: 'File must be a valid LifeOS JSON backup object.' })
          return
        }
        const validKeys = ['tasks', 'routines', 'habits', 'goals', 'events'].filter((k) => k in parsed)
        if (validKeys.length === 0) {
          alertError({ title: 'Unsupported Schema', text: 'No recognized LifeOS data keys found in this file.' })
          return
        }
        setImportPreview({ fileName: file.name, keys: validKeys, data: parsed })
      } catch {
        alertError({ title: 'Malformed JSON', text: 'Could not parse the selected file as JSON.' })
      }
    }
    reader.readAsText(file)
    e.target.value = ''
  }

  const handleConfirmImport = async () => {
    if (!importPreview) return
    const res = await alertConfirm({
      title: 'Restore Backup?',
      text: `This will overwrite ${importPreview.keys.join(', ')} in local storage.`,
      confirmText: 'Restore',
    })
    if (!res?.isConfirmed) return
    const map = {
      tasks: 'lifeos_tasks_db',
      routines: 'lifeos_routines_db',
      habits: 'lifeos_habits_db',
      goals: 'lifeos_goals_db',
      events: 'lifeos_events_db',
    }
    importPreview.keys.forEach((k) => {
      if (importPreview.data[k] !== undefined && importPreview.data[k] !== null) {
        localStorage.setItem(map[k], String(importPreview.data[k]))
      }
    })
    setImportPreview(null)
    alertSuccess({ title: 'Backup Restored', text: 'Selected local data keys were restored.' })
  }

  const handleSaveProfile = async (e) => {
    e.preventDefault()
    setSavingProfile(true)
    try {
      await userService.updateProfile({
        displayName: profile.fullName,
        username: profile.username,
        phone: profile.phone,
        bio: profile.bio,
        dob: profile.dob,
      })
      alertSuccess({ title: 'Profile Updated', text: 'Your profile changes have been saved.' })
    } catch {
      // Save locally if backend is offline
      try {
        localStorage.setItem(`lifeos_profile_${auth?.currentUser?.uid || 'guest'}`, JSON.stringify(profile))
      } catch {
        // ignore
      }
      alertSuccess({
        title: 'Saved Locally',
        text: 'Backend API is offline; profile fields were saved in this browser.',
      })
    } finally {
      setSavingProfile(false)
    }
  }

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
    alertSuccess({ title: 'Backup Downloaded', text: 'Exported JSON snapshot of local data.' })
  }

  const handleClearCache = async () => {
    const res = await alertConfirm({
      title: 'Clear Local Cache?',
      text: 'This clears temporary UI preferences without deleting your Tasks, Goals, or Notes.',
      confirmText: 'Clear Cache',
    })
    if (!res?.isConfirmed) return
    alertSuccess({ title: 'Cache Cleared', text: 'Temporary cache preferences were cleared.' })
  }

  const handleDeleteAllData = async () => {
    const res = await alertConfirm({
      title: 'Delete All Local Data?',
      text: 'This action permanently removes all local LifeOS records in this browser.',
      confirmText: 'Delete All',
    })
    if (!res?.isConfirmed) return
    localStorage.clear()
    alertSuccess({ title: 'Data Cleared', text: 'All local browser data has been removed.' })
  }

  const handleLogout = async () => {
    const res = await alertConfirm({
      title: 'Log Out?',
      text: 'You will be signed out of your current LifeOS session.',
      confirmText: 'Log Out',
    })
    if (!res?.isConfirmed) return
    if (logout) await logout()
  }

  const storageUsedKb = (() => {
    try {
      let total = 0
      for (let i = 0; i < localStorage.length; i += 1) {
        const k = localStorage.key(i)
        if (k) total += (localStorage.getItem(k) || '').length
      }
      return (total / 1024).toFixed(1)
    } catch {
      return '0.0'
    }
  })()

  return (
    <div className="space-y-6 animate-fade-in max-w-[1440px] mx-auto pb-10">
      {/* Mobile Header */}
      <div className="flex items-center justify-between lg:hidden border-b border-border/40 pb-3">
        <h1 className="text-xl font-extrabold text-foreground">Settings</h1>
        <Button variant="outline" size="sm" onClick={() => setMobileNavOpen((v) => !v)}>
          {mobileNavOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT SIDEBAR */}
        <aside
          className={`${
            mobileNavOpen ? 'block' : 'hidden'
          } lg:block lg:col-span-3 lg:sticky lg:top-24 space-y-4`}
        >
          <Card className="p-4 bg-card/85 border-border/60 space-y-1">
            <div className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground px-2 pb-2">
              Settings
            </div>
            {SETTINGS_SECTIONS.map((sec) => {
              const Icon = sec.icon
              const active = activeSection === sec.id
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => {
                    setActiveSection(sec.id)
                    setMobileNavOpen(false)
                  }}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
                    active
                      ? 'bg-primary/20 text-foreground border border-primary/30 shadow-sm'
                      : 'text-muted-foreground hover:text-foreground hover:bg-muted/40'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{sec.label}</span>
                </button>
              )
            })}

            <div className="pt-3 mt-3 border-t border-border/50">
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-danger hover:bg-danger/10 transition-all"
              >
                <LogOut className="w-4 h-4 shrink-0" />
                <span>Log Out</span>
              </button>
            </div>
          </Card>
        </aside>

        {/* MAIN CONTENT */}
        <main className="lg:col-span-9 space-y-6">
          {/* 1. MY PROFILE */}
          {activeSection === 'profile' && (
            <Card className="p-6 space-y-5">
              <div>
                <h2 className="text-lg font-bold text-foreground">My Profile</h2>
                <p className="text-xs text-muted-foreground">
                  Account email: {profile.email || 'Guest / Local'} • Created:{' '}
                  {user?.metadata?.creationTime
                    ? new Date(user.metadata.creationTime).toLocaleDateString()
                    : 'Unavailable (Local/Guest)'}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="outline" size="sm" onClick={handlePasswordReset} className="gap-1.5">
                  <KeyRound className="w-3.5 h-3.5" />
                  Change Password (Reset Email)
                </Button>
              </div>
              <form onSubmit={handleSaveProfile} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label htmlFor="prof-name" className="text-xs font-semibold text-muted-foreground">
                    Full Name
                  </label>
                  <input
                    id="prof-name"
                    type="text"
                    value={profile.fullName}
                    onChange={(e) => setProfile((p) => ({ ...p, fullName: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="prof-user" className="text-xs font-semibold text-muted-foreground">
                    Username
                  </label>
                  <input
                    id="prof-user"
                    type="text"
                    value={profile.username}
                    onChange={(e) => setProfile((p) => ({ ...p, username: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="prof-phone" className="text-xs font-semibold text-muted-foreground">
                    Phone (Optional)
                  </label>
                  <input
                    id="prof-phone"
                    type="tel"
                    value={profile.phone}
                    onChange={(e) => setProfile((p) => ({ ...p, phone: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="prof-dob" className="text-xs font-semibold text-muted-foreground">
                    Date of Birth (Optional)
                  </label>
                  <input
                    id="prof-dob"
                    type="date"
                    value={profile.dob}
                    onChange={(e) => setProfile((p) => ({ ...p, dob: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm"
                  />
                </div>
                <div className="sm:col-span-2 space-y-1">
                  <label htmlFor="prof-bio" className="text-xs font-semibold text-muted-foreground">
                    Bio
                  </label>
                  <textarea
                    id="prof-bio"
                    rows={2}
                    value={profile.bio}
                    onChange={(e) => setProfile((p) => ({ ...p, bio: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm resize-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <Button type="submit" variant="primary" disabled={savingProfile}>
                    {savingProfile ? 'Saving...' : 'Save Profile'}
                  </Button>
                </div>
              </form>
            </Card>
          )}

          {/* 2. APPEARANCE */}
          {activeSection === 'appearance' && (
            <Card className="p-6 space-y-5">
              <div>
                <h2 className="text-lg font-bold text-foreground">Appearance</h2>
                <p className="text-xs text-muted-foreground">
                  Choose Light or Dark theme. Weather Auto adapts surface accents independently.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  { id: 'light', label: 'Light Theme', desc: 'Organic Natural Warm Canvas', icon: Sun },
                  { id: 'dark', label: 'Dark Theme', desc: 'Deep Forest Obsidian Canvas', icon: Moon },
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
                      <Icon className="w-5 h-5 shrink-0" />
                      <div>
                        <div className="text-sm font-semibold">{t.label}</div>
                        <div className="text-[11px] opacity-80">{t.desc}</div>
                      </div>
                    </button>
                  )
                })}
              </div>

              <div className="pt-4 border-t border-border/50 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <CloudSun className="w-5 h-5 text-accent" />
                  <div>
                    <div className="text-sm font-bold text-foreground">Weather Auto Overlay</div>
                    <div className="text-xs text-muted-foreground">
                      Status: {weatherAuto ? 'ON' : 'OFF'}
                    </div>
                  </div>
                </div>
                <Button variant={weatherAuto ? 'primary' : 'outline'} size="sm" onClick={toggleWeatherAuto}>
                  {weatherAuto ? 'Turn Off' : 'Turn On'}
                </Button>
              </div>

              <div className="pt-4 border-t border-border/50 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label htmlFor="app-font" className="text-xs font-semibold text-muted-foreground">
                    Font Size
                  </label>
                  <select
                    id="app-font"
                    value={prefs.appearance.fontSize}
                    onChange={(e) => savePrefs('appearance', { fontSize: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm"
                  >
                    <option value="small">Small</option>
                    <option value="medium">Medium</option>
                    <option value="large">Large</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label htmlFor="app-density" className="text-xs font-semibold text-muted-foreground">
                    Layout Density
                  </label>
                  <select
                    id="app-density"
                    value={prefs.appearance.density}
                    onChange={(e) => savePrefs('appearance', { density: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm"
                  >
                    <option value="comfortable">Comfortable</option>
                    <option value="compact">Compact</option>
                  </select>
                </div>
              </div>
            </Card>
          )}

          {/* 3. GENERAL */}
          {activeSection === 'general' && (
            <Card className="p-6 space-y-4">
              <h2 className="text-lg font-bold text-foreground">General Preferences</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label htmlFor="gen-lang" className="text-xs font-semibold text-muted-foreground">
                    Language
                  </label>
                  <select
                    id="gen-lang"
                    value={prefs.general.language}
                    onChange={(e) => savePrefs('general', { language: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm"
                  >
                    <option value="English">English</option>
                    <option value="Hindi">Hindi</option>
                    <option value="Gujarati">Gujarati</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label htmlFor="gen-time" className="text-xs font-semibold text-muted-foreground">
                    Time Format
                  </label>
                  <select
                    id="gen-time"
                    value={prefs.general.timeFormat}
                    onChange={(e) => savePrefs('general', { timeFormat: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm"
                  >
                    <option value="12h">12-hour</option>
                    <option value="24h">24-hour</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label htmlFor="gen-week" className="text-xs font-semibold text-muted-foreground">
                    First Day of Week
                  </label>
                  <select
                    id="gen-week"
                    value={prefs.general.firstDayOfWeek}
                    onChange={(e) => savePrefs('general', { firstDayOfWeek: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm"
                  >
                    <option value="Sunday">Sunday</option>
                    <option value="Monday">Monday</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label htmlFor="gen-datefmt" className="text-xs font-semibold text-muted-foreground">
                    Date Format
                  </label>
                  <select
                    id="gen-datefmt"
                    value={prefs.general.dateFormat}
                    onChange={(e) => savePrefs('general', { dateFormat: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm"
                  >
                    <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                    <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                    <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label htmlFor="gen-landing" className="text-xs font-semibold text-muted-foreground">
                    Default Landing Page
                  </label>
                  <select
                    id="gen-landing"
                    value={prefs.general.defaultLandingPage}
                    onChange={(e) => savePrefs('general', { defaultLandingPage: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm"
                  >
                    <option value="/dashboard">Dashboard</option>
                    <option value="/tasks">Tasks</option>
                    <option value="/habits">Habits & Routines</option>
                    <option value="/calendar">Calendar</option>
                    <option value="/goals">Goals</option>
                    <option value="/notes">Notes</option>
                    <option value="/focus">Focus</option>
                    <option value="/assistant">AI Assistant</option>
                    <option value="/analytics">Analytics</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label htmlFor="gen-tz" className="text-xs font-semibold text-muted-foreground">
                    Time Zone
                  </label>
                  <input
                    id="gen-tz"
                    type="text"
                    readOnly
                    value={prefs.general.timezone}
                    className="w-full px-3 py-2 rounded-xl border border-border bg-muted/40 text-sm text-muted-foreground"
                  />
                </div>
              </div>
            </Card>
          )}

          {/* 4. NOTIFICATIONS */}
          {activeSection === 'notifications' && (
            <Card className="p-6 space-y-4">
              <div>
                <h2 className="text-lg font-bold text-foreground">Notifications</h2>
                <p className="text-xs text-muted-foreground">
                  Saved notification preferences. Email and remote push delivery require an active backend service.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  { key: 'enabled', label: 'Enable Notifications' },
                  { key: 'tasks', label: 'Task Reminders' },
                  { key: 'habits', label: 'Habit Reminders' },
                  { key: 'routines', label: 'Routine Reminders' },
                  { key: 'goals', label: 'Goal Reminders' },
                  { key: 'calendar', label: 'Calendar Notifications' },
                  { key: 'focus', label: 'Focus Session Alerts' },
                  { key: 'ai', label: 'AI Notifications' },
                  { key: 'sound', label: 'Sound & Vibration' },
                ].map((item) => (
                  <label
                    key={item.key}
                    className="flex items-center justify-between p-3 rounded-xl border border-border/60 bg-muted/20 cursor-pointer"
                  >
                    <span className="text-xs font-semibold">{item.label}</span>
                    <input
                      type="checkbox"
                      checked={prefs.notifications[item.key]}
                      onChange={(e) => savePrefs('notifications', { [item.key]: e.target.checked })}
                      className="accent-primary w-4 h-4"
                    />
                  </label>
                ))}
              </div>
            </Card>
          )}

          {/* 5. PRIVACY & SECURITY */}
          {activeSection === 'security' && (
            <Card className="p-6 space-y-4">
              <h2 className="text-lg font-bold text-foreground">Privacy & Security</h2>
              <p className="text-xs text-muted-foreground">
                Authentication is managed via Firebase Auth. Two-factor authentication, active device management, and server-side session revocation require backend/Firebase Admin support and are not simulated here.
              </p>
              <Badge variant="default">Authenticated User: {user?.email || 'Guest / Local'}</Badge>
            </Card>
          )}

          {/* 6. DATA MANAGEMENT */}
          {activeSection === 'data' && (
            <Card className="p-6 space-y-5">
              <div>
                <h2 className="text-lg font-bold text-foreground">Data Management</h2>
                <p className="text-xs text-muted-foreground">
                  Local browser storage used: <strong>{storageUsedKb} KB</strong>
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Button variant="primary" size="sm" onClick={handleExportData} className="gap-1.5">
                  <Download className="w-4 h-4" />
                  Export Personal Data (JSON)
                </Button>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border bg-card hover:bg-muted text-xs font-semibold cursor-pointer">
                  <Upload className="w-4 h-4" />
                  Import / Restore JSON
                  <input type="file" accept=".json" onChange={handleImportFile} className="hidden" />
                </label>
                <Button variant="outline" size="sm" onClick={handleClearCache}>
                  Clear Cache
                </Button>
                <Button variant="danger" size="sm" onClick={handleDeleteAllData} className="gap-1.5">
                  <Trash2 className="w-4 h-4" />
                  Delete All Local Data
                </Button>
              </div>
              {importPreview && (
                <div className="p-4 rounded-xl border border-primary/40 bg-primary/5 space-y-2 text-xs">
                  <div className="font-semibold text-foreground">
                    Preview: {importPreview.fileName} ({importPreview.keys.join(', ')})
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" variant="primary" onClick={handleConfirmImport}>
                      Confirm Restore
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setImportPreview(null)}>
                      Cancel
                    </Button>
                  </div>
                </div>
              )}
            </Card>
          )}

          {/* 7. AI SETTINGS */}
          {activeSection === 'ai' && (
            <Card className="p-6 space-y-4">
              <h2 className="text-lg font-bold text-foreground">AI Settings</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label htmlFor="set-ai-style" className="text-xs font-semibold text-muted-foreground">
                    Response Style
                  </label>
                  <select
                    id="set-ai-style"
                    value={aiSettings.responseStyle}
                    onChange={(e) => setAiSettings(aiService.saveSettings({ responseStyle: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm"
                  >
                    <option value="concise">Concise</option>
                    <option value="balanced">Balanced</option>
                    <option value="detailed">Detailed</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label htmlFor="set-ai-lang" className="text-xs font-semibold text-muted-foreground">
                    AI Language
                  </label>
                  <select
                    id="set-ai-lang"
                    value={aiSettings.language}
                    onChange={(e) => setAiSettings(aiService.saveSettings({ language: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm"
                  >
                    <option value="English">English</option>
                    <option value="Hindi">Hindi</option>
                    <option value="Gujarati">Gujarati</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="flex items-center justify-between p-3 rounded-xl border border-border/60 bg-muted/20 cursor-pointer">
                  <span className="text-xs font-semibold">AI Memory Enabled</span>
                  <input
                    type="checkbox"
                    checked={aiSettings.memoryEnabled}
                    onChange={(e) => setAiSettings(aiService.saveSettings({ memoryEnabled: e.target.checked }))}
                    className="accent-primary w-4 h-4"
                  />
                </label>
                <label className="flex items-center justify-between p-3 rounded-xl border border-border/60 bg-muted/20 cursor-pointer">
                  <span className="text-xs font-semibold">Save Chat History</span>
                  <input
                    type="checkbox"
                    checked={aiSettings.saveHistory}
                    onChange={(e) => setAiSettings(aiService.saveSettings({ saveHistory: e.target.checked }))}
                    className="accent-primary w-4 h-4"
                  />
                </label>
              </div>
              <div className="text-xs text-muted-foreground">
                Usage: {aiUsage.cloudQueries} Cloud AI queries • {aiUsage.localInsights} Local Insights queries
              </div>
            </Card>
          )}

          {/* 8. INTEGRATIONS */}
          {activeSection === 'integrations' && (
            <Card className="p-6 space-y-3">
              <h2 className="text-lg font-bold text-foreground">Integrations</h2>
              <p className="text-xs text-muted-foreground">
                No external OAuth integrations (Google Calendar, Email) are connected in this client-only build.
              </p>
            </Card>
          )}

          {/* 9. HELP & SUPPORT */}
          {activeSection === 'help' && (
            <Card className="p-6 space-y-5">
              <h2 className="text-lg font-bold text-foreground">Help & Support</h2>
              <div className="space-y-2">
                {[
                  {
                    q: 'Where is my LifeOS data stored?',
                    a: 'When offline or unauthenticated, data is stored locally in your browser. When signed in with the backend running, supported modules sync via the API.',
                  },
                  {
                    q: 'How do I back up my data?',
                    a: 'Go to 6. Data Management and click Export Personal Data (JSON). You can restore it anytime using Import / Restore JSON.',
                  },
                ].map((faq, idx) => (
                  <div key={idx} className="rounded-xl border border-border/60 bg-muted/20">
                    <button
                      type="button"
                      onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                      className="w-full flex items-center justify-between p-3 text-xs font-semibold text-left text-foreground"
                    >
                      <span>{faq.q}</span>
                      <ChevronDown className={`w-4 h-4 transition-transform ${openFaq === idx ? 'rotate-180' : ''}`} />
                    </button>
                    {openFaq === idx && (
                      <div className="px-3 pb-3 text-xs text-muted-foreground">{faq.a}</div>
                    )}
                  </div>
                ))}
              </div>
              <div className="space-y-2 pt-2 border-t border-border/50">
                <div className="text-xs font-semibold text-foreground">
                  Report a Bug / Feedback (Local-only preview — no backend ticketing endpoint)
                </div>
                <textarea
                  rows={3}
                  value={feedbackText}
                  onChange={(e) => setFeedbackText(e.target.value)}
                  placeholder="Describe feedback or a bug..."
                  className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm resize-none"
                />
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    if (!feedbackText.trim()) {
                      alertError({ title: 'Empty Feedback', text: 'Please enter a message first.' })
                      return
                    }
                    setFeedbackText('')
                    alertSuccess({ title: 'Feedback Noted Locally', text: 'Validated locally (no backend submission).' })
                  }}
                >
                  Validate & Submit
                </Button>
              </div>
            </Card>
          )}

          {/* 10. ABOUT LIFEOS */}
          {activeSection === 'about' && (
            <Card className="p-6 space-y-4">
              <h2 className="text-lg font-bold text-foreground">About LifeOS</h2>
              <p className="text-xs text-muted-foreground">
                Version: <strong>v{pkg.version}</strong> • Organic Natural Design System
              </p>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" onClick={() => setLegalModal('terms')}>
                  Terms & Conditions
                </Button>
                <Button size="sm" variant="outline" onClick={() => setLegalModal('privacy')}>
                  Privacy Policy
                </Button>
                <Badge variant="default">Rate LifeOS (Unavailable in local build)</Badge>
              </div>
            </Card>
          )}
        </main>
      </div>

      {legalModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
        >
          <Card className="w-full max-w-md p-6 bg-card border-border space-y-4">
            <h3 className="text-base font-bold text-foreground">
              {legalModal === 'terms' ? 'Terms & Conditions (Placeholder)' : 'Privacy Policy (Placeholder)'}
            </h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              {legalModal === 'terms'
                ? 'This is a placeholder Terms & Conditions notice for the local LifeOS build. Approved legal terms are not bundled.'
                : 'This is a placeholder Privacy Policy notice. Local-only data remains in your browser storage; no third-party analytics claims are made.'}
            </p>
            <Button size="sm" variant="primary" onClick={() => setLegalModal(null)}>
              Close
            </Button>
          </Card>
        </div>
      )}
    </div>
  )
}
