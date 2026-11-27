export default function Badge({
  children,
  variant = 'default',
  size = 'md',
  dot = false,
  glow = false,
  className = '',
}) {
  const sizeStyles = {
    sm: 'text-[10px] px-2 py-0.5 rounded-md gap-1 font-medium',
    md: 'text-xs px-2.5 py-0.5 rounded-lg gap-1.5 font-medium',
    lg: 'text-sm px-3 py-1 rounded-lg gap-2 font-medium',
  }

  const variantStyles = {
    default:
      'bg-slate-100 dark:bg-dark-surface text-slate-700 dark:text-dark-text-secondary border border-slate-200/80 dark:border-dark-border',
    primary:
      'bg-brand-500/10 text-brand-600 dark:text-brand-300 border border-brand-500/20',
    success:
      'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20',
    warning:
      'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20',
    danger:
      'bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20',
    info:
      'bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border border-cyan-500/20',
    neon:
      'bg-electric-purple/15 text-electric-purple border border-electric-purple/30 shadow-glow-sm',
  }

  const dotColors = {
    default: 'bg-slate-400',
    primary: 'bg-brand-500',
    success: 'bg-emerald-500 animate-pulse',
    warning: 'bg-amber-500',
    danger: 'bg-rose-500',
    info: 'bg-cyan-500',
    neon: 'bg-electric-purple animate-ping',
  }

  return (
    <span
      className={`inline-flex items-center tracking-wide shrink-0 ${
        sizeStyles[size] || sizeStyles.md
      } ${variantStyles[variant] || variantStyles.default} ${
        glow ? 'shadow-glow-sm' : ''
      } ${className}`}
    >
      {dot && (
        <span
          className={`w-1.5 h-1.5 rounded-full shrink-0 ${
            dotColors[variant] || dotColors.default
          }`}
        />
      )}
      {children}
    </span>
  )
}

export { Badge }

