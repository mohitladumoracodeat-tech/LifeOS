import { useState, useRef, useEffect } from 'react'

export default function Dropdown({
  trigger,
  children,
  align = 'right',
  width = 'w-56',
  className = '',
}) {
  const [isOpen, setIsOpen] = useState(false)
  const dropdownRef = useRef(null)

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false)
      }
    }
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && isOpen) {
        setIsOpen(false)
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
      document.addEventListener('keydown', handleKeyDown)
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen])

  const alignStyles = {
    right: 'right-0 origin-top-right',
    left: 'left-0 origin-top-left',
    center: 'left-1/2 -translate-x-1/2 origin-top',
  }

  return (
    <div className={`relative inline-block text-left ${className}`} ref={dropdownRef}>
      <div onClick={() => setIsOpen((prev) => !prev)} className="cursor-pointer">
        {trigger}
      </div>

      {isOpen && (
        <div
          className={`absolute ${alignStyles[align] || alignStyles.right} mt-2 ${width} bg-white dark:bg-dark-card border border-slate-200/80 dark:border-white/10 rounded-2xl shadow-floating dark:shadow-floating-dark z-50 p-1.5 focus:outline-none animate-in fade-in zoom-in-95 duration-150`}
        >
          <div onClick={() => setIsOpen(false)}>{children}</div>
        </div>
      )}
    </div>
  )
}

export function DropdownItem({
  children,
  icon: Icon,
  onClick,
  danger = false,
  badge,
  className = '',
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition-colors text-left ${
        danger
          ? 'text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10'
          : 'text-slate-700 dark:text-dark-text-primary hover:bg-slate-100 dark:hover:bg-dark-surface'
      } ${className}`}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        {Icon && <Icon className="w-4 h-4 text-slate-400 dark:text-dark-text-muted shrink-0" />}
        <span className="truncate">{children}</span>
      </div>
      {badge && <span className="ml-auto shrink-0 pl-2">{badge}</span>}
    </button>
  )
}

export function DropdownDivider() {
  return <div className="h-px my-1.5 bg-slate-100 dark:bg-dark-border/70" />
}
