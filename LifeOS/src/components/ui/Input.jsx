import { forwardRef } from 'react'

const Input = forwardRef(function Input(
  {
    label,
    error,
    helperText,
    icon: Icon,
    suffixIcon: SuffixIcon,
    onSuffixClick,
    type = 'text',
    className = '',
    id,
    disabled = false,
    required = false,
    ...props
  },
  ref
) {
  const inputId = id || props.name || Math.random().toString(36).substring(7)

  return (
    <div className="w-full space-y-1.5">
      {label && (
        <label
          htmlFor={inputId}
          className="block text-xs font-semibold tracking-wide text-slate-700 dark:text-dark-text-secondary"
        >
          {label}
          {required && <span className="text-rose-500 ml-1 font-bold">*</span>}
        </label>
      )}
      <div className="relative rounded-xl transition-all duration-200">
        {Icon && (
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 dark:text-dark-text-muted">
            <Icon className="w-4 h-4" />
          </div>
        )}
        <input
          ref={ref}
          id={inputId}
          type={type}
          disabled={disabled}
          required={required}
          className={`
            w-full bg-card/90 text-foreground 
            placeholder-muted-foreground text-sm rounded-xl 
            border transition-all duration-200 
            ${Icon ? 'pl-10' : 'pl-3.5'} 
            ${SuffixIcon ? 'pr-10' : 'pr-3.5'} 
            py-2.5 h-10
            ${
              error
                ? 'border-danger focus:border-danger focus:ring-2 focus:ring-danger/20'
                : 'border-border focus:border-primary focus:ring-2 focus:ring-primary/20 shadow-subtle'
            }
            disabled:opacity-60 disabled:cursor-not-allowed
            outline-none
            ${className}
          `}
          {...props}
        />
        {SuffixIcon && (
          <button
            type="button"
            onClick={onSuffixClick}
            disabled={disabled}
            className={`absolute inset-y-0 right-0 pr-3.5 flex items-center ${
              onSuffixClick ? 'cursor-pointer hover:text-slate-600 dark:hover:text-white' : 'pointer-events-none'
            } text-slate-400 dark:text-dark-text-muted`}
          >
            <SuffixIcon className="w-4 h-4" />
          </button>
        )}
      </div>
      {error ? (
        <p className="text-xs text-rose-500 dark:text-rose-400 font-medium">{error}</p>
      ) : helperText ? (
        <p className="text-xs text-slate-500 dark:text-dark-text-muted">{helperText}</p>
      ) : null}
    </div>
  )
})

export { Input }
export default Input
