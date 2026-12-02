import { useState, useEffect } from 'react'
import {
  User,
  Mail,
  AtSign,
  Shield,
  Palette,
  Clock,
  Bell,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Save,
  RotateCcw,
  Sparkles,
  Lock,
  ExternalLink,
  Flame,
  Award,
  Layers,
  Image,
  Calendar,
  Sun,
  Moon,
  CloudSun,
} from 'lucide-react'
import Card from '../../components/ui/Card'
import Button from '../../components/ui/Button'
import Input from '../../components/ui/Input'
import Textarea from '../../components/ui/Textarea'
import Select from '../../components/ui/Select'
import Badge from '../../components/ui/Badge'
import { LoadingState } from '../../components/ui/LoadingState'
import ErrorState from '../../components/ui/ErrorState'
import { useAuth } from '../../hooks/useAuth'
import { useTheme } from '../../hooks/useTheme'
import { userService } from '../../services/userService'
import { alertSuccess, alertError, alertConfirm, alertInfo } from '../../utils/alert'

// Curated LifeOS Operator Avatar Presets
const AVATAR_PRESETS = [
  {
    id: 'preset-1',
    label: 'Cyber Architect',
    url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=256',
  },
  {
    id: 'preset-2',
    label: 'Neural Specialist',
    url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=256',
  },
  {
    id: 'preset-3',
    label: 'Matrix Pilot',
    url: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=256',
  },
  {
    id: 'preset-4',
    label: 'Vector Lead',
    url: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&q=80&w=256',
  },
  {
    id: 'preset-5',
    label: 'Quantum Engineer',
    url: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&q=80&w=256',
  },
  {
    id: 'preset-6',
    label: 'Core Sentinel',
    url: 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?auto=format&fit=crop&q=80&w=256',
  },
]

const TIMEZONE_OPTIONS = [
  { value: 'UTC', label: 'UTC (Coordinated Universal Time)' },
  { value: 'Asia/Kolkata', label: 'Asia/Kolkata (IST +5:30)' },
  { value: 'America/New_York', label: 'America/New_York (EST/EDT)' },
  { value: 'America/Los_Angeles', label: 'America/Los_Angeles (PST/PDT)' },
  { value: 'Europe/London', label: 'Europe/London (GMT/BST)' },
  { value: 'Europe/Berlin', label: 'Europe/Berlin (CET/CEST)' },
  { value: 'Asia/Tokyo', label: 'Asia/Tokyo (JST +9:00)' },
  { value: 'Australia/Sydney', label: 'Australia/Sydney (AEST/AEDT)' },
]

export default function ProfilePage() {
  const { user, updateLocalUser, resetPassword } = useAuth()
  const { theme, setTheme, weatherAuto, toggleWeatherAuto, weatherData } = useTheme()

  const [activeTab, setActiveTab] = useState('identity')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [fetchError, setFetchError] = useState(null)
  const [profileData, setProfileData] = useState(null)

  // Form editable states
  const [displayName, setDisplayName] = useState('')
  const [username, setUsername] = useState('')
  const [bio, setBio] = useState('')
  const [avatarUrl, setAvatarUrl] = useState('')
  const [themePref, setThemePref] = useState(theme || 'light')
  const [weekStart, setWeekStart] = useState('monday')
  const [timezone, setTimezone] = useState('UTC')
  const [notificationsEnabled, setNotificationsEnabled] = useState(true)

  // Field validation error states
  const [formErrors, setFormErrors] = useState({})

  // Load user profile on mount
  const fetchProfile = async () => {
    setLoading(true)
    setFetchError(null)
    try {
      const data = await userService.getProfile()
      setProfileData(data)
      setDisplayName(data.displayName || user?.name || '')
      setUsername(data.username || (data.email ? data.email.split('@')[0] : 'operator'))
      setBio(data.bio || '')
      setAvatarUrl(data.avatarUrl || user?.avatar || '')
      const resolvedPref =
        data.themePreference === 'dark'
          ? 'dark'
          : data.themePreference === 'light'
            ? 'light'
            : theme || 'light'
      setThemePref(resolvedPref)
      setWeekStart(data.weekStart || 'monday')
      setTimezone(data.timezone || 'UTC')
      setNotificationsEnabled(data.notificationsEnabled !== false)
    } catch (err) {
      console.error('[ProfilePage] Error fetching user profile:', err)
      setFetchError(err.message || 'Unable to retrieve operator profile from cloud.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchProfile()
  }, [])

  // Calculate if form is dirty
  const isDirty =
    profileData &&
    (displayName !== (profileData.displayName || '') ||
      username !== (profileData.username || '') ||
      bio !== (profileData.bio || '') ||
      avatarUrl !== (profileData.avatarUrl || '') ||
      themePref !== (profileData.themePreference || 'dark') ||
      weekStart !== (profileData.weekStart || 'monday') ||
      timezone !== (profileData.timezone || 'UTC') ||
      notificationsEnabled !== (profileData.notificationsEnabled !== false))

  // Validate form before submit
  const validateForm = () => {
    const errors = {}

    if (!displayName.trim()) {
      errors.displayName = 'Full name is required'
    } else if (displayName.length > 100) {
      errors.displayName = 'Full name cannot exceed 100 characters'
    }

    if (!username.trim()) {
      errors.username = 'Username is required'
    } else if (username.length < 3) {
      errors.username = 'Username must be at least 3 characters'
    } else if (username.length > 30) {
      errors.username = 'Username cannot exceed 30 characters'
    } else if (!/^[a-zA-Z0-9_]+$/.test(username)) {
      errors.username = 'Username can only contain alphanumeric characters and underscores'
    }

    if (bio && bio.length > 500) {
      errors.bio = 'Bio cannot exceed 500 characters'
    }

    if (avatarUrl && avatarUrl.trim() !== '') {
      try {
        new URL(avatarUrl)
      } catch {
        errors.avatarUrl = 'Avatar URL must be a valid URL format (https://...)'
      }
    }

    setFormErrors(errors)
    return Object.keys(errors).length === 0
  }

  // Handle Save
  const handleSave = async (e) => {
    e?.preventDefault()
    if (!validateForm()) {
      alertError({
        title: 'Validation Failed',
        text: 'Please correct the highlighted errors before saving.',
      })
      return
    }

    setSaving(true)
    try {
      const payload = {
        displayName: displayName.trim(),
        username: username.trim(),
        bio: bio.trim(),
        avatarUrl: avatarUrl.trim(),
        themePreference: theme,
        weekStart,
        timezone,
        notificationsEnabled,
      }

      const updated = await userService.updateProfile(payload)
      setProfileData(updated)

      // Sync with global theme context if theme changed
      setTheme(themePref)

      // Sync local AuthContext
      updateLocalUser?.({
        name: updated.displayName,
        displayName: updated.displayName,
        avatar: updated.avatarUrl || user?.avatar,
      })

      alertSuccess({
        title: 'Profile Synchronized',
        text: 'Your operator profile has been successfully saved to Cloud Firestore.',
      })
    } catch (err) {
      console.error('[ProfilePage] Save failed:', err)
      alertError({
        title: 'Save Failed',
        text: err.message || 'Unable to update profile on backend.',
      })
    } finally {
      setSaving(false)
    }
  }

  // Handle Discard
  const handleDiscard = async () => {
    if (!isDirty) return

    const res = await alertConfirm({
      title: 'Discard Changes?',
      text: 'All unsaved modifications will be reverted to the last cloud state.',
      confirmText: 'Discard Changes',
      cancelText: 'Keep Editing',
    })

    if (res.isConfirmed) {
      if (profileData) {
        setDisplayName(profileData.displayName || '')
        setUsername(profileData.username || '')
        setBio(profileData.bio || '')
        setAvatarUrl(profileData.avatarUrl || '')
        setThemePref(profileData.themePreference || 'dark')
        setWeekStart(profileData.weekStart || 'monday')
        setTimezone(profileData.timezone || 'UTC')
        setNotificationsEnabled(profileData.notificationsEnabled !== false)
      }
      setFormErrors({})
      alertInfo({ title: 'Changes Reverted' })
    }
  }

  // Handle Password Reset Request
  const handlePasswordReset = async () => {
    if (!user?.email) return
    const res = await alertConfirm({
      title: 'Send Password Reset Link?',
      text: `A secure reset email will be sent to ${user.email}.`,
      confirmText: 'Send Reset Email',
    })
    if (res.isConfirmed) {
      try {
        await resetPassword(user.email)
        alertSuccess({
          title: 'Reset Email Sent',
          text: `Check your inbox at ${user.email} to complete password reset.`,
        })
      } catch (err) {
        alertError({
          title: 'Reset Failed',
          text: err.message || 'Could not dispatch reset email.',
        })
      }
    }
  }

  if (loading) {
    return (
      <div className="p-6 md:p-8 max-w-7xl mx-auto">
        <LoadingState
          message="Retrieving Operator Identity Matrix..."
          subtext="Querying Cloud Firestore profile collection"
        />
      </div>
    )
  }

  if (fetchError) {
    return (
      <div className="p-6 md:p-8 max-w-7xl mx-auto">
        <ErrorState
          title="Telemetry Synchronization Error"
          message={fetchError}
          onRetry={fetchProfile}
        />
      </div>
    )
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight">
              Operator Profile
            </h1>
            <Badge variant="primary" size="sm" glow>
              Online
            </Badge>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            Manage your personal vector identity, telemetry settings, and system preferences.
          </p>
        </div>

        {/* Global Save / Discard Bar */}
        <div className="flex items-center gap-2.5">
          {isDirty && (
            <Button
              variant="secondary"
              size="sm"
              icon={RotateCcw}
              onClick={handleDiscard}
              disabled={saving}
            >
              Discard
            </Button>
          )}
          <Button
            variant="primary"
            size="sm"
            icon={Save}
            isLoading={saving}
            disabled={!isDirty || saving}
            onClick={handleSave}
          >
            {saving ? 'Synchronizing...' : 'Save Profile'}
          </Button>
        </div>
      </div>

      {/* Main Grid: Left Identity Card + Right Tab Content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Profile Persona Card */}
        <div className="lg:col-span-4 space-y-6">
          <Card className="p-6 text-center" glow variant="glass">
            {/* Avatar with Status Ring */}
            <div className="relative inline-block mx-auto mb-4">
              <img
                src={
                  avatarUrl ||
                  user?.avatar ||
                  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=256'
                }
                alt="Profile Avatar"
                className="w-28 h-28 rounded-2xl object-cover ring-4 ring-brand-500/30 shadow-glow-md mx-auto"
                onError={(e) => {
                  e.target.src =
                    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=256'
                }}
              />
              <span
                className="absolute bottom-1 right-1 w-4 h-4 rounded-full bg-emerald-500 ring-4 ring-white dark:ring-dark-card"
                title="Online & Verified"
              />
            </div>

            {/* Name & Username */}
            <h2 className="text-lg font-bold text-foreground tracking-tight">
              {displayName || 'LifeOS Operator'}
            </h2>
            <p className="text-xs text-brand-500 font-mono font-medium mt-0.5">
              @{username || 'operator'}
            </p>

            {/* Email & Role Badge */}
            <p className="text-xs text-muted-foreground mt-2 truncate">
              {user?.email || profileData?.email || 'operator@lifeos.internal'}
            </p>

            <div className="flex flex-wrap items-center justify-center gap-2 mt-4">
              <Badge variant="neon" size="sm">
                {profileData?.plan || 'LifeOS Pro Matrix'}
              </Badge>
              <Badge variant="success" size="sm" dot>
                {user?.emailVerified ? 'Verified Account' : 'Email Active'}
              </Badge>
            </div>

            {/* Quick Metrics */}
            <div className="grid grid-cols-2 gap-3 mt-6 pt-6 border-t border-border">
              <div className="p-3 rounded-xl bg-muted/70 border border-border text-center">
                <div className="flex items-center justify-center gap-1.5 text-amber-500 mb-1">
                  <Flame className="w-4 h-4" />
                  <span className="text-xs font-bold font-mono">
                    {profileData?.streak || 28} Days
                  </span>
                </div>
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">
                  Productivity Streak
                </p>
              </div>

              <div className="p-3 rounded-xl bg-muted/70 border border-border text-center">
                <div className="flex items-center justify-center gap-1.5 text-brand-500 mb-1">
                  <Award className="w-4 h-4" />
                  <span className="text-xs font-bold font-mono">Level 8</span>
                </div>
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">
                  Matrix XP (2,450)
                </p>
              </div>
            </div>

            {/* Bio Display */}
            {bio && (
              <div className="mt-4 p-3 rounded-xl bg-muted/70 text-left border border-border">
                <p className="text-xs text-muted-foreground italic">
                  "{bio}"
                </p>
              </div>
            )}

            {/* Account Metadata */}
            <div className="mt-4 pt-4 border-t border-border text-[11px] text-muted-foreground space-y-1 text-left">
              <div className="flex items-center justify-between">
                <span>Member Since:</span>
                <span className="font-mono text-muted-foreground dark:text-slate-300">
                  {profileData?.createdAt
                    ? new Date(profileData.createdAt).toLocaleDateString()
                    : 'Nov 2026'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>Last Synchronized:</span>
                <span className="font-mono text-muted-foreground dark:text-slate-300">
                  {profileData?.updatedAt
                    ? new Date(profileData.updatedAt).toLocaleTimeString()
                    : 'Just now'}
                </span>
              </div>
            </div>
          </Card>

          {/* Cloud Storage Notice Card */}
          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 text-xs space-y-1.5">
            <div className="flex items-center gap-2 font-semibold">
              <AlertTriangle className="w-4 h-4 shrink-0 text-amber-500" />
              <span>Cloud Storage Notice</span>
            </div>
            <p className="text-[11px] leading-relaxed text-muted-foreground dark:text-slate-300">
              Firebase Storage bucket (<code className="font-mono text-[10px]">life-os-e9fbf.firebasestorage.app</code>) is currently pending setup in the Firebase Console. You can configure your avatar via URL or choose from curated presets.
            </p>
          </div>
        </div>

        {/* Right Column: Interactive Configuration Tabs */}
        <div className="lg:col-span-8 space-y-6">
          {/* Tab Navigation */}
          <div className="flex items-center gap-2 p-1 rounded-2xl bg-muted/70 border border-border overflow-x-auto">
            <button
              type="button"
              onClick={() => setActiveTab('identity')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all whitespace-nowrap ${
                activeTab === 'identity'
                  ? 'bg-card text-brand-600 dark:text-brand-300 shadow-sm border border-border'
                  : 'text-muted-foreground hover:text-foreground dark:hover:text-white'
              }`}
            >
              <User className="w-4 h-4" />
              Identity & Persona
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('preferences')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all whitespace-nowrap ${
                activeTab === 'preferences'
                  ? 'bg-card text-brand-600 dark:text-brand-300 shadow-sm border border-border'
                  : 'text-muted-foreground hover:text-foreground dark:hover:text-white'
              }`}
            >
              <Palette className="w-4 h-4" />
              Preferences & System
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('security')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all whitespace-nowrap ${
                activeTab === 'security'
                  ? 'bg-card text-brand-600 dark:text-brand-300 shadow-sm border border-border'
                  : 'text-muted-foreground hover:text-foreground dark:hover:text-white'
              }`}
            >
              <Shield className="w-4 h-4" />
              Security & Telemetry
            </button>
          </div>

          {/* Tab 1: Identity & Persona */}
          {activeTab === 'identity' && (
            <Card
              title="Personal Identity & Matrix Persona"
              subtitle="Configure your public handle, display name, and visual avatar representation."
              icon={User}
              className="p-6 space-y-6"
            >
              <form onSubmit={handleSave} className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Full Name */}
                  <Input
                    label="Full Name"
                    required
                    icon={User}
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    error={formErrors.displayName}
                    placeholder="e.g. Mohit Sharma"
                    helperText="Displayed across dashboard, routines, and telemetry."
                  />

                  {/* Username */}
                  <Input
                    label="Username"
                    required
                    icon={AtSign}
                    value={username}
                    onChange={(e) => setUsername(e.target.value.toLowerCase())}
                    error={formErrors.username}
                    placeholder="e.g. cyber_operator"
                    helperText="3-30 characters, alphanumeric and underscores only."
                  />
                </div>

                {/* Email (Read-only managed by Firebase Authentication) */}
                <div className="relative">
                  <Input
                    label="Authentication Email (Read-Only)"
                    icon={Mail}
                    suffixIcon={Lock}
                    disabled
                    value={user?.email || profileData?.email || ''}
                    helperText="Managed strictly through Firebase Authentication. Cannot be altered via profile updates."
                    className="cursor-not-allowed opacity-80"
                  />
                </div>

                {/* Bio */}
                <div>
                  <Textarea
                    label="Personal Bio & Mission Statement"
                    rows={3}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    error={formErrors.bio}
                    placeholder="Describe your current focus vectors, philosophy, and personal targets..."
                  />
                  <div className="flex justify-between items-center mt-1 text-[11px] text-muted-foreground">
                    <span>Brief description for your operator dashboard profile.</span>
                    <span className={bio.length > 500 ? 'text-rose-500 font-bold' : ''}>
                      {bio.length}/500
                    </span>
                  </div>
                </div>

                {/* Avatar Configuration */}
                <div className="space-y-3 pt-4 border-t border-border">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-semibold tracking-wide text-foreground/90">
                      Avatar Representation
                    </label>
                    <span className="text-[11px] text-brand-500 font-medium">
                      Select preset or custom URL
                    </span>
                  </div>

                  {/* Preset Avatar Selection Grid */}
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
                    {AVATAR_PRESETS.map((preset) => {
                      const isSelected = avatarUrl === preset.url
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => setAvatarUrl(preset.url)}
                          className={`relative group rounded-xl overflow-hidden p-0.5 border-2 transition-all ${
                            isSelected
                              ? 'border-brand-500 ring-2 ring-brand-500/30 scale-105'
                              : 'border-border hover:border-brand-400'
                          }`}
                          title={preset.label}
                        >
                          <img
                            src={preset.url}
                            alt={preset.label}
                            className="w-full aspect-square object-cover rounded-lg"
                          />
                          {isSelected && (
                            <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-brand-500 flex items-center justify-center text-white">
                              <CheckCircle2 className="w-3 h-3" />
                            </span>
                          )}
                        </button>
                      )
                    })}
                  </div>

                  {/* Custom Avatar URL Input */}
                  <div className="mt-3">
                    <Input
                      label="Custom Avatar URL"
                      icon={Image}
                      value={avatarUrl}
                      onChange={(e) => setAvatarUrl(e.target.value)}
                      error={formErrors.avatarUrl}
                      placeholder="https://example.com/your-avatar.jpg"
                      helperText="Paste a secure direct image link (HTTPS format)."
                    />
                  </div>
                </div>
              </form>
            </Card>
          )}

          {/* Tab 2: Preferences & System */}
          {activeTab === 'preferences' && (
            <Card
              title="System Telemetry & Environment Preferences"
              subtitle="Tailor application theme, calendar alignments, and notification routing."
              icon={Palette}
              className="p-6 space-y-6"
            >
              {/* Theme Preference: 2 Primary Themes + Independent Weather Auto */}
              <div className="space-y-4">
                <label className="block text-xs font-semibold tracking-wide text-foreground">
                  Interface Theme
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    {
                      id: 'light',
                      name: 'Clean Light',
                      desc: 'Organic Natural Warm Canvas (#F5F3ED)',
                      icon: Sun,
                    },
                    {
                      id: 'dark',
                      name: 'Forest Dark',
                      desc: 'Deep Forest Obsidian Canvas (#111B18)',
                      icon: Moon,
                    },
                  ].map((t) => {
                    const isSelected = theme === t.id
                    const TIcon = t.icon
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          setThemePref(t.id)
                          setTheme(t.id)
                        }}
                        className={`p-4 rounded-xl border text-left transition-all ${
                          isSelected
                            ? 'bg-primary/15 border-primary ring-2 ring-primary/20 text-primary'
                            : 'bg-card border-border text-foreground hover:bg-muted'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <TIcon className="w-4 h-4" />
                            <span className="font-semibold text-sm">{t.name}</span>
                          </div>
                          {isSelected && <CheckCircle2 className="w-4 h-4 text-primary" />}
                        </div>
                        <p className="text-[11px] text-muted-foreground mt-1">
                          {t.desc}
                        </p>
                      </button>
                    )
                  })}
                </div>

                {/* Independent Weather Auto ON/OFF Toggle */}
                <div className="p-4 rounded-xl border border-border bg-muted/40 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <CloudSun className={`w-5 h-5 shrink-0 ${weatherAuto ? 'text-accent' : 'text-muted-foreground'}`} />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-foreground flex items-center gap-2">
                        <span>Weather Auto Overlay</span>
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-mono ${
                            weatherAuto ? 'bg-accent/15 text-accent' : 'bg-muted text-muted-foreground'
                          }`}
                        >
                          {weatherAuto ? 'ON' : 'OFF'}
                        </span>
                      </div>
                      <p className="text-[11px] text-muted-foreground truncate">
                        {weatherAuto && weatherData
                          ? `Active: ${weatherData.weatherCondition} · ${weatherData.timeOfDay}`
                          : 'Adapts palette tints to local weather & solar time without switching Light/Dark.'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={weatherAuto}
                    aria-label="Toggle Weather Auto"
                    onClick={toggleWeatherAuto}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ${
                      weatherAuto ? 'bg-accent' : 'bg-muted-foreground/30'
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition duration-200 ${
                        weatherAuto ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              </div>

              {/* Timezone & Week Start */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-border">
                <Select
                  label="Local Timezone"
                  icon={Clock}
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                  options={TIMEZONE_OPTIONS}
                  helperText="Aligns routines, habit notifications, and cron schedules."
                />

                <Select
                  label="Week Starts On"
                  icon={Calendar}
                  value={weekStart}
                  onChange={(e) => setWeekStart(e.target.value)}
                  options={[
                    { value: 'monday', label: 'Monday (Standard Business)' },
                    { value: 'sunday', label: 'Sunday (Traditional)' },
                  ]}
                  helperText="Configures habit matrices, calendar grids, and weekly summaries."
                />
              </div>

              {/* Notification Alerts */}
              <div className="pt-4 border-t border-border">
                <label className="flex items-start gap-3 p-3.5 rounded-xl bg-muted/70 border border-border cursor-pointer hover:bg-muted/60 dark:hover:bg-dark-surface transition-colors">
                  <input
                    type="checkbox"
                    checked={notificationsEnabled}
                    onChange={(e) => setNotificationsEnabled(e.target.checked)}
                    className="mt-0.5 rounded border-border text-brand-600 focus:ring-brand-500 w-4 h-4"
                  />
                  <div>
                    <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                      <Bell className="w-3.5 h-3.5 text-brand-500" />
                      Enable System & Routine Push Notifications
                    </span>
                    <p className="text-[11px] text-muted-foreground mt-0.5">
                      Receive alerts for scheduled routines, hydration prompts, and goal milestones.
                    </p>
                  </div>
                </label>
              </div>
            </Card>
          )}

          {/* Tab 3: Security & Telemetry */}
          {activeTab === 'security' && (
            <Card
              title="Cryptographic Identity & Security Posture"
              subtitle="Inspect Firebase Authentication status, session tokens, and access telemetry."
              icon={Shield}
              className="p-6 space-y-6"
            >
              <div className="space-y-4">
                {/* Firebase UID Info */}
                <div className="p-4 rounded-xl bg-muted/70 border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-foreground/90">
                      Firebase Authentication UID
                    </p>
                    <p className="text-xs font-mono text-brand-500 break-all mt-0.5">
                      {user?.uid || 'Unknown'}
                    </p>
                    <p className="text-[10px] text-muted-foreground mt-1">
                      Cryptographic primary identifier. Used strictly for Cloud Firestore private access control.
                    </p>
                  </div>
                  <Badge variant="primary" size="sm">
                    Read-Only
                  </Badge>
                </div>

                {/* Authentication Provider */}
                <div className="p-4 rounded-xl bg-muted/70 border border-border flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold text-foreground/90">
                      Identity Provider
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Firebase Email & Password Auth
                    </p>
                  </div>
                  <Badge variant="success" size="sm" dot>
                    Active
                  </Badge>
                </div>

                {/* Password Reset Action */}
                <div className="p-4 rounded-xl bg-muted/70 border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-foreground/90">
                      Security Credentials
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Dispatch a secure password reset token to your registered email address.
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    icon={ExternalLink}
                    onClick={handlePasswordReset}
                  >
                    Reset Password
                  </Button>
                </div>

                {/* Security Perimeter Details */}
                <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs space-y-1">
                  <div className="flex items-center gap-2 font-semibold">
                    <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-500" />
                    <span>Hardened Perimeter Active</span>
                  </div>
                  <p className="text-[11px] leading-relaxed text-muted-foreground dark:text-slate-300">
                    All profile updates pass through strict Zod schema sanitization on the Node.js backend. Client UID tampering is strictly blocked at the middleware gateway.
                  </p>
                </div>
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
