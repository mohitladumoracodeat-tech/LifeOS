import { forwardRef } from 'react'

const Textarea = forwardRef(function Textarea(
  {
    label,
    error,
    helperText,
    className = '',
    rows = 4,
    id,
    disabled = false,
    required = false,
    ...props
  },
  ref
) {
  const textareaId = id || props.name || Math.random().toString(36).substring(7)

  return (
    <div className="w-full space-y-1.5">
      {label && (
        <label
          htmlFor={textareaId}
          className="block text-xs font-semibold tracking-wide text-slate-700 dark:text-dark-text-secondary"
        >
          {label}
          {required && <span className="text-rose-500 ml-1 font-bold">*</span>}
        </label>
      )}
      <textarea
        ref={ref}
        id={textareaId}
        rows={rows}
        disabled={disabled}
        required={required}
        className={`
          w-full bg-white dark:bg-dark-surface/90 text-slate-900 dark:text-dark-text-primary 
          placeholder-slate-400 dark:placeholder-dark-text-muted text-sm rounded-xl 
          border transition-all duration-200 p-3.5
          ${
            error
              ? 'border-rose-500 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20'
              : 'border-slate-200/80 dark:border-dark-border focus:border-brand-500 dark:focus:border-brand-400 focus:ring-2 focus:ring-brand-500/20 dark:focus:ring-brand-400/20 shadow-subtle'
          }
          disabled:opacity-60 disabled:cursor-not-allowed
          outline-none resize-y
          ${className}
        `}
        {...props}
      />
      {error ? (
        <p className="text-xs text-rose-500 dark:text-rose-400 font-medium">{error}</p>
      ) : helperText ? (
        <p className="text-xs text-slate-500 dark:text-dark-text-muted">{helperText}</p>
      ) : null}
    </div>
  )
})

export default Textarea
