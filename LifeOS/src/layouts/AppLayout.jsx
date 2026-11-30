import { Outlet } from 'react-router-dom'
import Navbar from '../components/layout/Navbar'

export default function AppLayout() {
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground relative overflow-x-hidden transition-colors duration-250">
      {/* Background ambient gradient glow circles (Alterra Sage & Terracotta) */}
      <div className="fixed top-0 left-1/4 w-96 h-96 bg-brand-500/10 dark:bg-brand-500/5 rounded-full blur-3xl pointer-events-none -z-10" />
      <div className="fixed bottom-0 right-1/4 w-[30rem] h-[30rem] bg-terracotta-500/10 dark:bg-terracotta-500/5 rounded-full blur-3xl pointer-events-none -z-10" />

      {/* Flipkart-Style Two-Row Top Navigation Header (Sticky, Full Width) */}
      <Navbar />

      {/* Main Full-Width Application Content Area */}
      <main className="flex-1 p-3.5 sm:p-5 md:p-6 lg:p-8 max-w-[1720px] w-full mx-auto">
        <Outlet />
      </main>

      {/* Global Micro Footer */}
      <footer className="px-4 sm:px-6 py-4 border-t border-forest-500/10 dark:border-white/5 text-[11px] text-forest-500/60 dark:text-dark-text-muted flex flex-col sm:flex-row items-center justify-between gap-2 max-w-[1720px] w-full mx-auto">
        <div className="flex items-center gap-2 font-mono">
          <span className="font-bold gradient-text">LIFEOS</span>
          <span>•</span>
          <span>Your Life. Your Goals. Your System.</span>
        </div>
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-brand-500 animate-pulse" />
            Telemetry: Synchronized
          </span>
          <span>v1.0.0 Architecture</span>
        </div>
      </footer>
    </div>
  )
}
