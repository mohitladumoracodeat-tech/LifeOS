import { Outlet } from 'react-router-dom'
import { Cpu, ShieldCheck, Sparkles } from 'lucide-react'
import ThemeSwitcher from '../components/layout/ThemeSwitcher'

export default function AuthLayout() {
  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-background text-foreground transition-colors duration-250 relative">
      {/* Background Ambient Glows (Alterra Sage & Terracotta) */}
      <div className="fixed top-12 left-12 w-80 h-80 bg-brand-500/15 rounded-full blur-3xl pointer-events-none" />
      <div className="fixed bottom-12 right-12 w-96 h-96 bg-terracotta-500/15 rounded-full blur-3xl pointer-events-none" />

      {/* Top right floating theme switcher */}
      <div className="absolute top-5 right-5 z-20">
        <ThemeSwitcher />
      </div>

      {/* Left Branding Showcase Column */}
      <div className="hidden lg:flex lg:w-1/2 flex-col justify-between p-12 relative overflow-hidden bg-gradient-to-br from-forest-700 via-forest-600 to-forest-800 border-r border-white/10 text-ivory-100">
        <div className="relative z-10 flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-forest-500 via-brand-500 to-terracotta-500 flex items-center justify-center shadow-glow-md">
            <Cpu className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold tracking-wider font-mono gradient-text">LIFEOS</h1>
            <p className="text-xs text-ivory-300">Your Life. Your Goals. Your System.</p>
          </div>
        </div>

        <div className="relative z-10 max-w-md my-auto space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-500/20 border border-brand-500/30 text-ivory-100 text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5 text-brand-300" /> Next-Gen Personal Operating System
          </div>
          <h2 className="text-3xl font-extrabold leading-tight tracking-tight text-white">
            Architect your life with absolute clarity and systemic execution.
          </h2>
          <p className="text-sm text-ivory-300 leading-relaxed">
            Consolidate tasks, atomic habits, circadian routines, financial assets, and cognitive focus into one unified, intelligent command matrix.
          </p>

          <div className="grid grid-cols-2 gap-4 pt-4">
            <div className="p-3.5 rounded-xl bg-white/5 border border-white/10 backdrop-blur-md">
              <p className="text-xl font-bold font-mono text-ivory-100">99.4%</p>
              <p className="text-xs text-ivory-400 mt-1">Goal Adherence Rate</p>
            </div>
            <div className="p-3.5 rounded-xl bg-white/5 border border-white/10 backdrop-blur-md">
              <p className="text-xl font-bold font-mono text-terracotta-400">3.8x</p>
              <p className="text-xs text-ivory-400 mt-1">Focus Velocity Multiplier</p>
            </div>
          </div>
        </div>

        <div className="relative z-10 flex items-center gap-2 text-xs text-ivory-400">
          <ShieldCheck className="w-4 h-4 text-brand-300" />
          <span>End-to-end encrypted telemetry • Zero-knowledge life logs</span>
        </div>
      </div>

      {/* Right Auth Forms Container */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md space-y-8">
          {/* Mobile brand header */}
          <div className="lg:hidden flex items-center justify-center gap-2.5 mb-4">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-forest-500 via-brand-500 to-terracotta-500 flex items-center justify-center shadow-glow-sm">
              <Cpu className="w-5 h-5 text-white" />
            </div>
            <span className="text-lg font-bold font-mono gradient-text">LIFEOS</span>
          </div>

          <Outlet />
        </div>
      </div>
    </div>
  )
}
