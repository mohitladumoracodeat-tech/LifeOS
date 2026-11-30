import { Sun, Moon, Laptop, CloudSun, Check } from 'lucide-react'
import { useTheme } from '../../hooks/useTheme'
import Dropdown, { DropdownItem } from '../ui/Dropdown'

const WEATHER_CONDITION_LABEL = {
  sunny: 'Sunny',
  cloudy: 'Cloudy',
  monsoon: 'Rainy',
  winter: 'Winter',
}

export default function ThemeSwitcher() {
  const { theme, setTheme, resolvedTheme, weatherData } = useTheme()

  const ActiveIcon =
    theme === 'weather'
      ? CloudSun
      : theme === 'system'
        ? Laptop
        : resolvedTheme === 'dark'
          ? Moon
          : Sun

  const weatherSubtext =
    theme === 'weather' && weatherData
      ? `${WEATHER_CONDITION_LABEL[weatherData.weatherCondition] ?? weatherData.weatherCondition} · ${weatherData.timeOfDay}`
      : null

  return (
    <Dropdown
      align="right"
      width="w-52"
      trigger={
        <button
          type="button"
          className="relative flex items-center justify-center w-9 h-9 rounded-xl border border-forest-500/15 dark:border-white/10 bg-white/70 dark:bg-dark-surface/70 text-forest-500 dark:text-dark-text-secondary hover:text-brand-500 dark:hover:text-brand-400 hover:border-brand-500/40 transition-all duration-200"
          aria-label="Toggle visual theme"
        >
          <ActiveIcon className="w-4 h-4 transition-transform duration-300 hover:rotate-12" />
        </button>
      }
    >
      <div className="p-1 space-y-0.5">
        {/* Light */}
        <DropdownItem
          icon={Sun}
          onClick={() => setTheme('light')}
          className={`flex items-center justify-between ${
            theme === 'light' ? 'bg-brand-500/15 text-brand-700 dark:text-brand-300 font-bold' : ''
          }`}
        >
          <span>Light Theme</span>
          {theme === 'light' && <Check className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400" />}
        </DropdownItem>

        {/* Dark */}
        <DropdownItem
          icon={Moon}
          onClick={() => setTheme('dark')}
          className={`flex items-center justify-between ${
            theme === 'dark' ? 'bg-brand-500/15 text-brand-700 dark:text-brand-300 font-bold' : ''
          }`}
        >
          <span>Dark Theme</span>
          {theme === 'dark' && <Check className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400" />}
        </DropdownItem>

        {/* System */}
        <DropdownItem
          icon={Laptop}
          onClick={() => setTheme('system')}
          className={`flex items-center justify-between ${
            theme === 'system' ? 'bg-brand-500/15 text-brand-700 dark:text-brand-300 font-bold' : ''
          }`}
        >
          <span>System Sync</span>
          {theme === 'system' && <Check className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400" />}
        </DropdownItem>

        {/* Weather Auto */}
        <DropdownItem
          icon={CloudSun}
          onClick={() => setTheme('weather')}
          className={`flex flex-col items-start gap-0.5 ${
            theme === 'weather' ? 'bg-brand-500/15 text-brand-700 dark:text-brand-300 font-bold' : ''
          }`}
        >
          <div className="flex items-center justify-between w-full">
            <span>Weather Auto</span>
            {theme === 'weather' && <Check className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400" />}
          </div>
          {weatherSubtext && (
            <span className="text-[10px] font-normal text-muted-foreground leading-none capitalize">
              {weatherSubtext}
            </span>
          )}
        </DropdownItem>
      </div>
    </Dropdown>
  )
}
