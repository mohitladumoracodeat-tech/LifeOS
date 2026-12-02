import { createContext, useEffect, useState, useCallback, useRef } from 'react'
import { getLiveWeatherTelemetry } from '../services/weatherService'

export const ThemeContext = createContext({
  theme: 'light',
  setTheme: () => {},
  resolvedTheme: 'light',
  weatherAuto: false,
  setWeatherAuto: () => {},
  toggleWeatherAuto: () => {},
  weatherData: null,
})

const STORAGE_KEY = 'lifeos_theme_pref'
const WEATHER_AUTO_KEY = 'lifeos_weather_auto'
const VALID_THEMES = ['light', 'dark']

function readInitialTheme() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved === 'system') {
      // Safely migrate deprecated 'system' preference to 'light'
      localStorage.setItem(STORAGE_KEY, 'light')
      return 'light'
    }
    if (saved && VALID_THEMES.includes(saved)) {
      return saved
    }
  } catch {
    // restricted storage environment
  }
  return 'light'
}

function readInitialWeatherAuto() {
  try {
    const savedWeatherAuto = localStorage.getItem(WEATHER_AUTO_KEY)
    if (savedWeatherAuto === 'true') return true
    if (savedWeatherAuto === 'false') return false
    // Migrate legacy 'weather' theme preference to Light + Weather Auto ON
    const legacyTheme = localStorage.getItem(STORAGE_KEY)
    if (legacyTheme === 'weather') {
      localStorage.setItem(STORAGE_KEY, 'light')
      localStorage.setItem(WEATHER_AUTO_KEY, 'true')
      return true
    }
  } catch {
    // restricted storage environment
  }
  return false
}

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(readInitialTheme)
  const [weatherAuto, setWeatherAutoState] = useState(readInitialWeatherAuto)
  const [weatherData, setWeatherData] = useState(null)

  const weatherRef = useRef(null)
  const weatherTimerRef = useRef(null)
  const timeTimerRef = useRef(null)

  // Resolved theme is strictly the user's primary Light or Dark selection
  const resolvedTheme = theme === 'dark' ? 'dark' : 'light'

  const setTheme = useCallback((newTheme) => {
    const normalized = newTheme === 'system' ? 'light' : newTheme
    if (!VALID_THEMES.includes(normalized)) return
    setThemeState(normalized)
    try {
      localStorage.setItem(STORAGE_KEY, normalized)
    } catch {
      // ignore storage errors
    }
  }, [])

  const setWeatherAuto = useCallback((enabled) => {
    const next = Boolean(enabled)
    setWeatherAutoState(next)
    try {
      localStorage.setItem(WEATHER_AUTO_KEY, String(next))
    } catch {
      // ignore storage errors
    }
  }, [])

  const toggleWeatherAuto = useCallback(() => {
    setWeatherAutoState((prev) => {
      const next = !prev
      try {
        localStorage.setItem(WEATHER_AUTO_KEY, String(next))
      } catch {
        // ignore storage errors
      }
      return next
    })
  }, [])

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

  const applyTheme = useCallback((primaryTheme, isWeatherAuto, currentWeather) => {
    const root = document.documentElement
    const active = primaryTheme === 'dark' ? 'dark' : 'light'

    // 1. Primary theme class and attributes (Weather Auto NEVER switches Light/Dark)
    root.classList.toggle('dark', active === 'dark')
    root.setAttribute('data-theme', active)
    root.setAttribute('data-mode', isWeatherAuto ? `${active}-weather` : active)
    root.setAttribute('data-weather-auto', String(isWeatherAuto))

    // 2. Independent Weather Auto overlay attributes
    if (isWeatherAuto && currentWeather) {
      root.setAttribute('data-weather', currentWeather.weatherCondition || 'sunny')
      root.setAttribute('data-time', currentWeather.timeOfDay || 'afternoon')
    } else {
      root.removeAttribute('data-weather')
      root.removeAttribute('data-time')
    }
  }, [])

  useEffect(() => {
    let cancelled = false

    const run = async () => {
      let w = weatherRef.current
      if (weatherAuto && !w) {
        w = await fetchWeather()
      }
      if (!cancelled) {
        applyTheme(theme, weatherAuto, w)
      }
    }

    run()

    if (weatherAuto) {
      timeTimerRef.current = setInterval(async () => {
        const fresh = await fetchWeather()
        if (!cancelled) {
          applyTheme(theme, true, fresh ?? weatherRef.current)
        }
      }, 60_000)

      weatherTimerRef.current = setInterval(async () => {
        const fresh = await fetchWeather()
        if (!cancelled) {
          applyTheme(theme, true, fresh ?? weatherRef.current)
        }
      }, 45 * 60_000)
    }

    return () => {
      cancelled = true
      clearInterval(timeTimerRef.current)
      clearInterval(weatherTimerRef.current)
    }
  }, [theme, weatherAuto, fetchWeather, applyTheme])

  return (
    <ThemeContext.Provider
      value={{
        theme: resolvedTheme,
        setTheme,
        resolvedTheme,
        weatherAuto,
        setWeatherAuto,
        toggleWeatherAuto,
        weatherData,
      }}
    >
      {children}
    </ThemeContext.Provider>
  )
}
