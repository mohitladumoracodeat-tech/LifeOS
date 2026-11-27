import { forwardRef } from 'react'
import { ChevronDown } from 'lucide-react'

const Select = forwardRef(function Select(
  {
    label,
    error,
    helperText,
    icon: Icon,
    options = [],
    className = '',
    id,
    disabled = false,
    required = false,
    placeholder = 'Select an option',
    ...props
  },
  ref
) {
  const selectId = id || props.name || Math.random().toString(36).substring(7)

  return (
    <div className="w-full space-y-1.5">
      {label && (
        <label
          htmlFor={selectId}
          className="block text-xs font-semibold tracking-wide text-slate-700 dark:text-dark-text-secondary"
        >
          {label}
          {required && <span className="text-rose-500 ml-1 font-bold">*</span>}
        </label>
      )}
      <div className="relative rounded-xl">
        {Icon && (
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 dark:text-dark-text-muted">
            <Icon className="w-4 h-4" />
          </div>
        )}
        <select
          ref={ref}
          id={selectId}
          disabled={disabled}
          required={required}
          className={`
            w-full bg-white dark:bg-dark-surface/90 text-slate-900 dark:text-dark-text-primary 
            text-sm rounded-xl border appearance-none transition-all duration-200 
            ${Icon ? 'pl-10' : 'pl-3.5'} pr-10 py-2.5 h-10
            ${
              error
                ? 'border-rose-500 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20'
                : 'border-slate-200/80 dark:border-dark-border focus:border-brand-500 dark:focus:border-brand-400 focus:ring-2 focus:ring-brand-500/20 dark:focus:ring-brand-400/20 shadow-subtle'
            }
            disabled:opacity-60 disabled:cursor-not-allowed
            outline-none cursor-pointer
            ${className}
          `}
          {...props}
        >
          {placeholder && <option value="">{placeholder}</option>}
          {options.map((opt) => (
            <option
              key={opt.value}
              value={opt.value}
              className="bg-white dark:bg-dark-card text-slate-900 dark:text-white"
            >
              {opt.label}
            </option>
          ))}
        </select>
        <div className="absolute inset-y-0 right-0 pr-3.5 flex items-center pointer-events-none text-slate-400 dark:text-dark-text-muted">
          <ChevronDown className="w-4 h-4" />
        </div>
      </div>
      {error ? (
        <p className="text-xs text-rose-500 dark:text-rose-400 font-medium">{error}</p>
      ) : helperText ? (
        <p className="text-xs text-slate-500 dark:text-dark-text-muted">{helperText}</p>
      ) : null}
    </div>
  )
})

export { Select }
export default Select
