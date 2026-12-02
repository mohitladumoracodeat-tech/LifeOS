import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react'

export default function Toast({
  type = 'info',
  title,
  message,
  onClose,
  visible = true,
}) {
  if (!visible) return null

  const icons = {
    success: CheckCircle2,
    error: AlertCircle,
    info: Info,
  }

  const iconColors = {
    success: 'text-emerald-500',
    error: 'text-rose-500',
    info: 'text-brand-500',
  }

  const borderColors = {
    success: 'border-emerald-500/20 bg-emerald-500/5',
    error: 'border-rose-500/20 bg-rose-500/5',
    info: 'border-brand-500/20 bg-brand-500/5',
  }

  const Icon = icons[type] || icons.info

  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex items-start gap-3 p-4 rounded-2xl border backdrop-blur-xl shadow-floating dark:shadow-floating-dark animate-in slide-in-from-top-4 duration-200 ${
        borderColors[type] || borderColors.info
      } bg-card/95 text-foreground max-w-sm`}
    >
      <Icon className={`w-5 h-5 shrink-0 mt-0.5 ${iconColors[type] || iconColors.info}`} />
      <div className="flex-1 min-w-0">
        {title && <h5 className="text-xs font-bold truncate">{title}</h5>}
        {message && (
          <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
            {message}
          </p>
        )}
      </div>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          className="text-muted-foreground hover:text-muted-foreground dark:hover:text-white transition-colors shrink-0 p-0.5"
          aria-label="Dismiss notification"
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  )
}
