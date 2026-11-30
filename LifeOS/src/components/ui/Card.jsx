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
      'bg-card text-foreground border border-border shadow-card backdrop-blur-sm',
    glass:
      'bg-card/85 dark:bg-card/90 backdrop-blur-xl border border-border/80 shadow-card',
    elevated:
      'bg-muted text-foreground border border-border shadow-md',
    gradient:
      'bg-gradient-to-br from-forest-900/40 via-card to-muted border border-brand-500/20 shadow-glow-sm',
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
          className={`flex items-center justify-between px-5 py-4 border-b border-border/60 ${headerClassName}`}
        >
          <div className="flex items-center gap-3 min-w-0">
            {Icon && (
              <div className="w-8 h-8 rounded-xl flex items-center justify-center bg-primary/10 text-primary border border-primary/20 shrink-0">
                <Icon className="w-4 h-4" />
              </div>
            )}
            <div className="min-w-0">
              {title && (
                <h3 className="font-semibold text-foreground tracking-tight text-sm sm:text-base truncate">
                  {title}
                </h3>
              )}
              {subtitle && (
                <p className="text-xs text-muted-foreground mt-0.5 truncate">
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
