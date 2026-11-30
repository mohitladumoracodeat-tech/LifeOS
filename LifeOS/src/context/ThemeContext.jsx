import { createContext, useEffect, useState, useCallback, useRef } from 'react'
import { getLiveWeatherTelemetry } from '../services/weatherService'

export const ThemeContext = createContext({
  theme: 'system',
  setTheme: () => {},
  resolvedTheme: 'light',
  weatherData: null,
})

const STORAGE_KEY = 'lifeos_theme_pref'
const VALID_THEMES = ['light', 'dark', 'system', 'weather']

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (saved && VALID_THEMES.includes(saved)) return saved
    } catch {
      // restricted environment
    }
    return 'system'
  })

  const [resolvedTheme, setResolvedTheme] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY) || 'system'
      if (saved === 'light') return 'light'
      if (saved === 'dark') return 'dark'
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
    } catch {
      return 'light'
    }
  })

  const [weatherData, setWeatherData] = useState(null)
  // Mutable ref so the main effect doesn't re-trigger just because weather state updated
  const weatherRef = useRef(null)
  const weatherTimerRef = useRef(null)
  const timeTimerRef = useRef(null)

  // ─── Theme Setter ─────────────────────────────────────────────────────────────
  const setTheme = useCallback((newTheme) => {
    if (!VALID_THEMES.includes(newTheme)) return
    setThemeState(newTheme)
    try {
      localStorage.setItem(STORAGE_KEY, newTheme)
    } catch {
      // ignore
    }
  }, [])

  // ─── Weather Fetching ─────────────────────────────────────────────────────────
  const fetchWeather = useCallback(async () => {
    try {
      const telemetry = await getLiveWeatherTelemetry()
      weatherRef.current = telemetry
      setWeatherData(telemetry)
      return telemetry
    } catch {
      return weatherRef.current
    }
  }, [])

  // ─── Apply Theme to DOM ───────────────────────────────────────────────────────
  const applyTheme = useCallback(
    (currentTheme, currentWeather, systemDark) => {
      const root = document.documentElement

      let active = 'light'
      if (currentTheme === 'light') active = 'light'
      else if (currentTheme === 'dark') active = 'dark'
      else if (currentTheme === 'system') active = systemDark ? 'dark' : 'light'
      else if (currentTheme === 'weather') {
        const tod = currentWeather?.timeOfDay
        active = tod === 'night' ? 'dark' : 'light'
      }

      setResolvedTheme(active)

      // 1. dark class for Tailwind
      root.classList.toggle('dark', active === 'dark')

      // 2. data-theme: resolved (light | dark)
      root.setAttribute('data-theme', active)

      // 3. data-mode: user preference (light | dark | system | weather)
      root.setAttribute('data-mode', currentTheme)

      // 4. Weather + circadian attributes
      if (currentTheme === 'weather' && currentWeather) {
        root.setAttribute('data-weather', currentWeather.weatherCondition || 'sunny')
        root.setAttribute('data-time', currentWeather.timeOfDay || 'afternoon')
      } else {
        root.removeAttribute('data-weather')
        root.removeAttribute('data-time')
      }
    },
    []
  )

  // ─── Main Effect ──────────────────────────────────────────────────────────────
  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')

    const run = async () => {
      let w = weatherRef.current
      if (theme === 'weather' && !w) {
        w = await fetchWeather()
      }
      applyTheme(theme, w, mediaQuery.matches)
    }

    run()

    const handleSystemChange = () => {
      if (theme === 'system') {
        applyTheme(theme, weatherRef.current, mediaQuery.matches)
      }
    }

    if (mediaQuery.addEventListener) {
      mediaQuery.addEventListener('change', handleSystemChange)
    } else if (mediaQuery.addListener) {
      mediaQuery.addListener(handleSystemChange)
    }

    // Weather mode: re-evaluate every 60s for circadian, full refresh every 45 min
    if (theme === 'weather') {
      timeTimerRef.current = setInterval(async () => {
        const fresh = await fetchWeather()
        applyTheme('weather', fresh ?? weatherRef.current, mediaQuery.matches)
      }, 60_000)

      weatherTimerRef.current = setInterval(async () => {
        const fresh = await fetchWeather()
        applyTheme('weather', fresh ?? weatherRef.current, mediaQuery.matches)
      }, 45 * 60_000)
    }

    return () => {
      if (mediaQuery.removeEventListener) {
        mediaQuery.removeEventListener('change', handleSystemChange)
      } else if (mediaQuery.removeListener) {
        mediaQuery.removeListener(handleSystemChange)
      }
      clearInterval(timeTimerRef.current)
      clearInterval(weatherTimerRef.current)
    }
  }, [theme, fetchWeather, applyTheme])

  return (
    <ThemeContext.Provider value={{ theme, setTheme, resolvedTheme, weatherData }}>
      {children}
    </ThemeContext.Provider>
  )
}
