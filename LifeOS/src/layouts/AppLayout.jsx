import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import Sidebar from '../components/navigation/Sidebar'
import Navbar from '../components/layout/Navbar'

export default function AppLayout() {
  const [isMobileOpen, setIsMobileOpen] = useState(false)

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-dark-bg text-slate-900 dark:text-dark-text-primary relative overflow-x-hidden transition-colors duration-250">
      {/* Background ambient gradient glow circles */}
      <div className="fixed top-0 left-1/4 w-96 h-96 bg-brand-600/10 dark:bg-brand-600/5 rounded-full blur-3xl pointer-events-none -z-10" />
      <div className="fixed bottom-0 right-1/4 w-[30rem] h-[30rem] bg-electric-purple/10 dark:bg-electric-purple/5 rounded-full blur-3xl pointer-events-none -z-10" />

      {/* 4-in-1 Combined Floating Sidebar */}
      <Sidebar isMobileOpen={isMobileOpen} setIsMobileOpen={setIsMobileOpen} />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <Navbar onMobileMenuClick={() => setIsMobileOpen(true)} />

        <main className="flex-1 p-4 md:p-6 lg:p-8 max-w-[1600px] w-full mx-auto">
          <Outlet />
        </main>

        {/* Global Micro Footer */}
        <footer className="px-6 py-4 border-t border-slate-200/60 dark:border-white/5 text-[11px] text-slate-400 dark:text-dark-text-muted flex flex-col sm:flex-row items-center justify-between gap-2 max-w-[1600px] w-full mx-auto">
          <div className="flex items-center gap-2 font-mono">
            <span className="font-bold gradient-text">LIFEOS</span>
            <span>•</span>
            <span>Your Life. Your Goals. Your System.</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Telemetry: Synchronized
            </span>
            <span>v1.0.0 Architecture</span>
          </div>
        </footer>
      </div>
    </div>
  )
}
