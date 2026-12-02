import { Sun, Moon, CloudSun, Check } from 'lucide-react'
import { useTheme } from '../../hooks/useTheme'
import Dropdown, { DropdownItem, DropdownDivider } from '../ui/Dropdown'

const WEATHER_CONDITION_LABEL = {
  sunny: 'Sunny',
  cloudy: 'Cloudy',
  monsoon: 'Monsoon',
  winter: 'Winter',
}

export default function ThemeSwitcher() {
  const { theme, setTheme, weatherAuto, toggleWeatherAuto, weatherData } = useTheme()

  const ActiveIcon = theme === 'dark' ? Moon : Sun

  const weatherSubtext =
    weatherAuto && weatherData
      ? `${WEATHER_CONDITION_LABEL[weatherData.weatherCondition] ?? weatherData.weatherCondition} · ${weatherData.timeOfDay}`
      : weatherAuto
        ? 'Syncing weather...'
        : 'Off'

  return (
    <Dropdown
      align="right"
      width="w-56"
      trigger={
        <button
          type="button"
          className="relative flex items-center justify-center w-9 h-9 rounded-xl border border-border bg-card/80 backdrop-blur-md text-foreground hover:text-primary hover:border-primary/40 transition-all duration-200"
          aria-label="Toggle visual theme"
        >
          <ActiveIcon className="w-4 h-4 transition-transform duration-300 hover:rotate-12" />
          {weatherAuto && (
            <span
              className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-accent border-2 border-card"
              title="Weather Auto ON"
            />
          )}
        </button>
      }
    >
      <div className="p-1 space-y-0.5">
        <div className="px-3 py-1 text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
          Primary Theme
        </div>

        <DropdownItem
          icon={Sun}
          onClick={() => setTheme('light')}
          className={`flex items-center justify-between ${
            theme === 'light' ? 'bg-primary/15 text-primary font-bold' : ''
          }`}
        >
          <span>Light Theme</span>
          {theme === 'light' && <Check className="w-3.5 h-3.5 text-primary" />}
        </DropdownItem>

        <DropdownItem
          icon={Moon}
          onClick={() => setTheme('dark')}
          className={`flex items-center justify-between ${
            theme === 'dark' ? 'bg-primary/15 text-primary font-bold' : ''
          }`}
        >
          <span>Dark Theme</span>
          {theme === 'dark' && <Check className="w-3.5 h-3.5 text-primary" />}
        </DropdownItem>

        <DropdownDivider />

        <div className="px-3 py-1 text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
          Environment Overlay
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            toggleWeatherAuto()
          }}
          className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition-colors text-left ${
            weatherAuto
              ? 'bg-accent/15 text-foreground font-semibold'
              : 'text-foreground hover:bg-muted'
          }`}
          aria-pressed={weatherAuto}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <CloudSun className={`w-4 h-4 shrink-0 ${weatherAuto ? 'text-accent' : 'text-muted-foreground'}`} />
            <div className="min-w-0">
              <div className="truncate">Weather Auto</div>
              <div className="text-[10px] font-normal text-muted-foreground capitalize truncate">
                {weatherSubtext}
              </div>
            </div>
          </div>
          <span
            className={`ml-2 px-1.5 py-0.5 rounded-md text-[10px] font-mono font-bold shrink-0 ${
              weatherAuto
                ? 'bg-accent text-white'
                : 'bg-muted text-muted-foreground'
            }`}
          >
            {weatherAuto ? 'ON' : 'OFF'}
          </span>
        </button>
      </div>
    </Dropdown>
  )
}
