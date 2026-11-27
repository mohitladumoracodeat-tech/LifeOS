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
    brand: 'bg-gradient-to-r from-brand-600 to-electric-purple',
    emerald: 'bg-gradient-to-r from-emerald-500 to-teal-400',
    amber: 'bg-gradient-to-r from-amber-500 to-orange-400',
    rose: 'bg-gradient-to-r from-rose-500 to-pink-500',
    cyan: 'bg-gradient-to-r from-cyan-500 to-blue-500',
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
        className={`w-full bg-slate-100 dark:bg-dark-surface rounded-full overflow-hidden border border-slate-200/60 dark:border-dark-border/40 ${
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
