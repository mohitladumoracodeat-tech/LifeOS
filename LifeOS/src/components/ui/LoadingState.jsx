import { Loader2 } from 'lucide-react'

export function LoadingSpinner({ size = 'md', className = '' }) {
  const sizeStyles = {
    sm: 'w-4 h-4',
    md: 'w-6 h-6',
    lg: 'w-10 h-10',
  }
  return (
    <Loader2
      className={`animate-spin text-primary shrink-0 ${sizeStyles[size] || sizeStyles.md} ${className}`}
    />
  )
}

export function Skeleton({ className = '' }) {
  return (
    <div
      className={`animate-pulse bg-muted rounded-xl ${className}`}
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
        <div className="w-14 h-14 rounded-2xl bg-primary/10 border border-primary/30 flex items-center justify-center shadow-glow-sm">
          <LoadingSpinner size="lg" />
        </div>
        <div className="absolute -inset-1 rounded-2xl border border-primary/20 animate-ping pointer-events-none" />
      </div>
      <h4 className="mt-4 text-sm sm:text-base font-semibold text-foreground">
        {message}
      </h4>
      <p className="mt-1 text-xs text-muted-foreground">{subtext}</p>
    </div>
  )
}
