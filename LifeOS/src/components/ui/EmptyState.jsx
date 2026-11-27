import { Inbox } from 'lucide-react'
import Button from './Button'

export default function EmptyState({
  icon: Icon = Inbox,
  title = 'No records found',
  description = 'There are no active records in this section yet.',
  actionLabel,
  onAction,
  className = '',
}) {
  return (
    <div
      className={`flex flex-col items-center justify-center p-8 sm:p-10 text-center rounded-2xl border border-dashed border-slate-200/80 dark:border-dark-border bg-slate-50/40 dark:bg-dark-card/30 ${className}`}
    >
      <div className="w-11 h-11 rounded-2xl bg-brand-500/10 text-brand-500 flex items-center justify-center border border-brand-500/20 mb-3 shadow-glow-sm shrink-0">
        <Icon className="w-5 h-5" />
      </div>
      <h4 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-dark-text-primary">
        {title}
      </h4>
      <p className="text-xs text-slate-500 dark:text-dark-text-muted max-w-sm mt-1 mb-4 leading-relaxed">
        {description}
      </p>
      {actionLabel && onAction && (
        <Button onClick={onAction} size="sm">
          {actionLabel}
        </Button>
      )}
    </div>
  )
}
