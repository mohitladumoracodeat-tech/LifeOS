export default function ProgressBar({
  value = 0,
  max = 100,
  size = 'md',
  color = 'brand',
  showLabel = false,
  label = '',
  animated = false,
  className = '',
}) {
  const percentage = Math.min(100, Math.max(0, Math.round((Number(value) / (Number(max) || 100)) * 100)))

  const sizeStyles = {
    xs: 'h-1.5',
    sm: 'h-2',
    md: 'h-2.5',
    lg: 'h-3.5',
  }

  const colorGradients = {
    brand: 'bg-gradient-to-r from-forest-600 via-brand-600 to-terracotta-500',
    sage: 'bg-gradient-to-r from-brand-600 to-brand-400',
    terracotta: 'bg-gradient-to-r from-terracotta-600 to-terracotta-400',
    slate: 'bg-gradient-to-r from-slate-blue-600 to-slate-blue-400',
    emerald: 'bg-gradient-to-r from-brand-600 to-brand-400',
    amber: 'bg-gradient-to-r from-terracotta-500 to-terracotta-400',
    rose: 'bg-gradient-to-r from-terracotta-600 to-terracotta-500',
    cyan: 'bg-gradient-to-r from-slate-blue-500 to-slate-blue-400',
  }

  return (
    <div className={`w-full space-y-1.5 ${className}`}>
      {(showLabel || label) && (
        <div className="flex items-center justify-between text-xs font-medium">
          <span className="text-slate-600 dark:text-dark-text-secondary">{label}</span>
          <span className="text-slate-900 dark:text-dark-text-primary font-semibold font-mono">
            {percentage}%
          </span>
        </div>
      )}
      <div
        className={`w-full bg-ivory-100 dark:bg-dark-surface rounded-full overflow-hidden border border-slate-200/60 dark:border-dark-border/40 ${
          sizeStyles[size] || sizeStyles.md
        }`}
      >
        <div
          className={`h-full rounded-full transition-all duration-500 ease-out ${
            colorGradients[color] || colorGradients.brand
          } ${animated ? 'animate-pulse' : ''}`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  )
}

export { ProgressBar }
