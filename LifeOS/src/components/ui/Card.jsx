export default function Card({
  children,
  title,
  subtitle,
  action,
  icon: Icon,
  className = '',
  headerClassName = '',
  bodyClassName = '',
  glow = false,
  variant = 'default',
  ...props
}) {
  const variantStyles = {
    default:
      'bg-white dark:bg-dark-card border border-slate-200/80 dark:border-dark-border shadow-subtle dark:shadow-floating-dark',
    glass:
      'bg-white/80 dark:bg-dark-card/75 backdrop-blur-xl border border-slate-200/60 dark:border-white/10 shadow-card dark:shadow-floating-dark',
    elevated:
      'bg-slate-50/90 dark:bg-dark-surface border border-slate-200/80 dark:border-dark-border shadow-md',
    gradient:
      'bg-gradient-to-br from-brand-950/40 via-dark-card to-dark-surface border border-brand-500/20 shadow-glow-sm',
  }

  return (
    <div
      className={`rounded-2xl transition-all duration-300 relative overflow-hidden ${
        variantStyles[variant] || variantStyles.default
      } ${glow ? 'shadow-glow-sm hover:shadow-glow-md' : ''} ${className}`}
      {...props}
    >
      {(title || subtitle || action || Icon) && (
        <div
          className={`flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-dark-border/60 ${headerClassName}`}
        >
          <div className="flex items-center gap-3 min-w-0">
            {Icon && (
              <div className="w-8 h-8 rounded-xl flex items-center justify-center bg-brand-500/10 text-brand-500 border border-brand-500/20 shrink-0">
                <Icon className="w-4 h-4" />
              </div>
            )}
            <div className="min-w-0">
              {title && (
                <h3 className="font-semibold text-slate-900 dark:text-dark-text-primary tracking-tight text-sm sm:text-base truncate">
                  {title}
                </h3>
              )}
              {subtitle && (
                <p className="text-xs text-slate-500 dark:text-dark-text-muted mt-0.5 truncate">
                  {subtitle}
                </p>
              )}
            </div>
          </div>
          {action && <div className="shrink-0 pl-2">{action}</div>}
        </div>
      )}
      <div className={`p-5 ${bodyClassName}`}>{children}</div>
    </div>
  )
}

export { Card }

