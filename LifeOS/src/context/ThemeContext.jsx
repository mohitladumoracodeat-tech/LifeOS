import { createContext, useEffect, useState } from 'react'

export const ThemeContext = createContext({
  theme: 'dark',
  setTheme: () => {},
  resolvedTheme: 'dark',
})

const STORAGE_KEY = 'lifeos_theme_pref'

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (saved && ['light', 'dark', 'system'].includes(saved)) {
        return saved
      }
    } catch {
      // localStorage may fail in restricted environments
    }
    return 'dark'
  })

  const [resolvedTheme, setResolvedTheme] = useState('dark')

  useEffect(() => {
    const root = document.documentElement
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')

    const computeResolvedTheme = (targetTheme) => {
      if (targetTheme === 'system') {
        return mediaQuery.matches ? 'dark' : 'light'
      }
      return targetTheme
    }

    const applyTheme = () => {
      const active = computeResolvedTheme(theme)
      setResolvedTheme(active)
      if (active === 'dark') {
        root.classList.add('dark')
      } else {
        root.classList.remove('dark')
      }
    }

    applyTheme()

    try {
      localStorage.setItem(STORAGE_KEY, theme)
    } catch {
      // ignore
    }

    const handleSystemChange = () => {
      if (theme === 'system') {
        applyTheme()
      }
    }

    mediaQuery.addEventListener('change', handleSystemChange)
    return () => mediaQuery.removeEventListener('change', handleSystemChange)
  }, [theme])

  return (
    <ThemeContext.Provider value={{ theme, setTheme, resolvedTheme }}>
      {children}
    </ThemeContext.Provider>
  )
}
