import { Link } from 'react-router-dom'
import { Home, ArrowLeft, ShieldAlert } from 'lucide-react'
import Button from '../components/ui/Button'

export default function NotFoundPage() {
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center p-6 text-center">
      <div className="relative mb-6">
        <div className="w-20 h-20 rounded-3xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center text-rose-500 shadow-glow-md">
          <ShieldAlert className="w-10 h-10" />
        </div>
        <div className="absolute -inset-2 rounded-3xl border border-rose-500/20 animate-ping pointer-events-none" />
      </div>

      <span className="font-mono text-xs font-bold px-3 py-1 rounded-full bg-rose-500/10 text-rose-500 border border-rose-500/20 mb-3">
        404 • ROUTE_NOT_LOCATED
      </span>

      <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-dark-text-primary mb-2">
        Coordinates Unreachable
      </h1>
      <p className="text-xs sm:text-sm text-slate-500 dark:text-dark-text-muted max-w-md leading-relaxed mb-6">
        The requested matrix vector does not correspond to an existing LifeOS node. Please verify your destination path.
      </p>

      <div className="flex items-center gap-3">
        <Button variant="outline" size="sm" onClick={() => window.history.back()} icon={ArrowLeft}>
          Go Back
        </Button>
        <Link to="/dashboard">
          <Button size="sm" icon={Home}>
            Command Center
          </Button>
        </Link>
      </div>
    </div>
  )
}
