import { AlertTriangle, RefreshCw } from 'lucide-react'
import Button from './Button'

export default function ErrorState({
  title = 'System Interruption Detected',
  message = 'An unexpected anomaly occurred while fetching this data telemetry.',
  onRetry,
  className = '',
}) {
  return (
    <div
      className={`flex flex-col items-center justify-center p-8 text-center rounded-2xl border border-rose-500/20 bg-rose-500/5 dark:bg-rose-950/10 ${className}`}
    >
      <div className="w-11 h-11 rounded-2xl bg-rose-500/10 text-rose-500 flex items-center justify-center border border-rose-500/20 mb-3 shrink-0">
        <AlertTriangle className="w-5 h-5" />
      </div>
      <h4 className="text-sm sm:text-base font-semibold text-rose-600 dark:text-rose-400">{title}</h4>
      <p className="text-xs text-slate-500 dark:text-dark-text-muted max-w-sm mt-1 mb-4 leading-relaxed">
        {message}
      </p>
      {onRetry && (
        <Button
          onClick={onRetry}
          variant="outline"
          size="sm"
          icon={RefreshCw}
          className="border-rose-500/30 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10"
        >
          Retry Telemetry
        </Button>
      )}
    </div>
  )
}
