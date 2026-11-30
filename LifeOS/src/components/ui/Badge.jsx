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
      'bg-ivory-100 dark:bg-dark-surface text-forest-500 dark:text-dark-text-secondary border border-slate-200/80 dark:border-dark-border',
    primary:
      'bg-brand-500/10 text-brand-700 dark:text-brand-300 border border-brand-500/20',
    sage:
      'bg-brand-500/15 text-brand-700 dark:text-brand-300 border border-brand-500/25',
    terracotta:
      'bg-terracotta-500/15 text-terracotta-700 dark:text-terracotta-300 border border-terracotta-500/25',
    slate:
      'bg-slate-blue-500/15 text-slate-blue-700 dark:text-slate-blue-300 border border-slate-blue-500/25',
    // ── Semantic variants bound to CSS variable tokens ──────────────────────────
    success:
      'bg-success/15 text-success border border-success/25',
    warning:
      'bg-warning/15 text-warning border border-warning/25',
    danger:
      'bg-danger/15 text-danger border border-danger/25',
    info:
      'bg-info/15 text-info border border-info/25',
    neon:
      'bg-terracotta-500/15 text-terracotta-600 dark:text-terracotta-400 border border-terracotta-500/30 shadow-glow-terracotta',
  }

  const dotColors = {
    default: 'bg-slate-400',
    primary: 'bg-brand-500',
    sage: 'bg-brand-500',
    terracotta: 'bg-terracotta-500',
    slate: 'bg-slate-blue-500',
    success: 'bg-success animate-pulse',
    warning: 'bg-warning',
    danger: 'bg-danger',
    info: 'bg-info',
    neon: 'bg-terracotta-500 animate-ping',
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
