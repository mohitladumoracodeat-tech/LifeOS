import { Sun, Moon, Laptop } from 'lucide-react'
import { useTheme } from '../../hooks/useTheme'
import Dropdown, { DropdownItem } from '../ui/Dropdown'

export default function ThemeSwitcher() {
  const { theme, setTheme, resolvedTheme } = useTheme()

  const ActiveIcon = theme === 'system' ? Laptop : resolvedTheme === 'dark' ? Moon : Sun

  return (
    <Dropdown
      align="right"
      width="w-40"
      trigger={
        <button
          type="button"
          className="relative flex items-center justify-center w-9 h-9 rounded-xl border border-slate-200/80 dark:border-white/10 bg-white/60 dark:bg-dark-surface/60 text-slate-600 dark:text-dark-text-secondary hover:text-brand-500 dark:hover:text-brand-400 hover:border-brand-500/40 transition-all duration-200"
          aria-label="Toggle visual theme"
        >
          <ActiveIcon className="w-4 h-4 transition-transform duration-300 hover:rotate-12" />
        </button>
      }
    >
      <div className="p-1 space-y-0.5">
        <DropdownItem
          icon={Sun}
          onClick={() => setTheme('light')}
          className={theme === 'light' ? 'bg-brand-500/10 text-brand-600 dark:text-brand-400 font-bold' : ''}
        >
          Light Theme
        </DropdownItem>
        <DropdownItem
          icon={Moon}
          onClick={() => setTheme('dark')}
          className={theme === 'dark' ? 'bg-brand-500/10 text-brand-600 dark:text-brand-400 font-bold' : ''}
        >
          Dark Theme
        </DropdownItem>
        <DropdownItem
          icon={Laptop}
          onClick={() => setTheme('system')}
          className={theme === 'system' ? 'bg-brand-500/10 text-brand-600 dark:text-brand-400 font-bold' : ''}
        >
          System Sync
        </DropdownItem>
      </div>
    </Dropdown>
  )
}
