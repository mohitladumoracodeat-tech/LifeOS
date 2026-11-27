import { forwardRef } from 'react'
import { Loader2 } from 'lucide-react'

const Button = forwardRef(function Button(
  {
    children,
    type = 'button',
    variant = 'primary',
    size = 'md',
    isLoading = false,
    disabled = false,
    icon: Icon,
    iconPosition = 'left',
    className = '',
    onClick,
    'aria-label': ariaLabel,
    ...props
  },
  ref
) {
  const baseStyles =
    'relative inline-flex items-center justify-center font-medium transition-all duration-200 select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/50 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-dark-bg disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none active:scale-[0.98]'

  const sizeStyles = {
    xs: 'text-[11px] px-2.5 py-1 rounded-lg gap-1.5',
    sm: 'text-xs px-3 py-1.5 rounded-lg gap-1.5',
    md: 'text-sm px-4 py-2 rounded-xl gap-2',
    lg: 'text-base px-5 py-2.5 rounded-xl gap-2.5',
    icon: 'p-2 rounded-xl',
  }

  const variantStyles = {
    primary:
      'bg-gradient-to-r from-brand-600 via-brand-500 to-electric-purple text-white shadow-glow-sm hover:shadow-glow-md hover:brightness-105 border border-brand-400/30',
    secondary:
      'bg-slate-100 dark:bg-dark-surface text-slate-800 dark:text-dark-text-primary hover:bg-slate-200 dark:hover:bg-dark-hover border border-slate-200/80 dark:border-dark-border',
    outline:
      'border border-brand-500/40 text-brand-600 dark:text-brand-300 hover:bg-brand-500/10 dark:hover:bg-brand-500/15',
    ghost:
      'text-slate-600 dark:text-dark-text-secondary hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/70 dark:hover:bg-dark-surface',
    danger:
      'bg-gradient-to-r from-rose-600 to-red-500 text-white shadow-sm hover:brightness-105 border border-rose-400/30',
    glow:
      'bg-brand-500/10 text-brand-600 dark:text-brand-300 border border-brand-500/30 hover:bg-brand-500/20 shadow-glow-sm',
  }

  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || isLoading}
      onClick={onClick}
      aria-busy={isLoading}
      aria-label={ariaLabel}
      className={`${baseStyles} ${sizeStyles[size] || sizeStyles.md} ${variantStyles[variant] || variantStyles.primary} ${className}`}
      {...props}
    >
      {isLoading ? (
        <>
          <Loader2 className="w-4 h-4 animate-spin text-current shrink-0" />
          {children && <span>{children}</span>}
        </>
      ) : (
        <>
          {Icon && iconPosition === 'left' && <Icon className="w-4 h-4 shrink-0" />}
          {children && <span>{children}</span>}
          {Icon && iconPosition === 'right' && <Icon className="w-4 h-4 shrink-0" />}
        </>
      )}
    </button>
  )
})

export { Button }
export default Button
