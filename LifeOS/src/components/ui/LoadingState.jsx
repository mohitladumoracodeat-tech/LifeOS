import { Loader2 } from 'lucide-react'

export function LoadingSpinner({ size = 'md', className = '' }) {
  const sizeStyles = {
    sm: 'w-4 h-4',
    md: 'w-6 h-6',
    lg: 'w-10 h-10',
  }
  return (
    <Loader2
      className={`animate-spin text-brand-500 shrink-0 ${sizeStyles[size] || sizeStyles.md} ${className}`}
    />
  )
}

export function Skeleton({ className = '' }) {
  return (
    <div
      className={`animate-pulse bg-slate-200/80 dark:bg-dark-surface rounded-xl ${className}`}
    />
  )
}

export function LoadingState({
  message = 'Loading LifeOS Matrix...',
  subtext = 'Synchronizing productivity telemetry',
}) {
  return (
    <div className="flex flex-col items-center justify-center p-12 text-center min-h-[280px]">
      <div className="relative flex items-center justify-center">
        <div className="w-14 h-14 rounded-2xl bg-brand-500/10 border border-brand-500/30 flex items-center justify-center shadow-glow-sm">
          <LoadingSpinner size="lg" />
        </div>
        <div className="absolute -inset-1 rounded-2xl border border-brand-500/20 animate-ping pointer-events-none" />
      </div>
      <h4 className="mt-4 text-sm sm:text-base font-semibold text-slate-900 dark:text-dark-text-primary">
        {message}
      </h4>
      <p className="mt-1 text-xs text-slate-500 dark:text-dark-text-muted">{subtext}</p>
    </div>
  )
}
