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
      className={`flex flex-col items-center justify-center p-8 text-center rounded-2xl border border-danger/25 bg-danger/10 ${className}`}
    >
      <div className="w-11 h-11 rounded-2xl bg-danger/15 text-danger flex items-center justify-center border border-danger/25 mb-3 shrink-0">
        <AlertTriangle className="w-5 h-5" />
      </div>
      <h4 className="text-sm sm:text-base font-semibold text-danger">{title}</h4>
      <p className="text-xs text-muted-foreground max-w-sm mt-1 mb-4 leading-relaxed">
        {message}
      </p>
      {onRetry && (
        <Button
          onClick={onRetry}
          variant="outline"
          size="sm"
          icon={RefreshCw}
          className="border-danger/30 text-danger hover:bg-danger/10"
        >
          Retry Telemetry
        </Button>
      )}
    </div>
  )
}
