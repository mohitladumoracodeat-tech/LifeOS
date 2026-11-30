/**
 * LifeOS Centralized Weather & Solar Circadian Service
 * Integrates with Open-Meteo (open, keyless meteorological API)
 * Features 45-minute caching, WMO classification, solar sunrise/sunset resolution,
 * and zero-leak graceful fallbacks.
 */

const CACHE_KEY = 'lifeos_weather_cache'
const CACHE_TTL_MS = 45 * 60 * 1000 // 45 minutes

// Approximate latitude/longitude coordinates mapped from common standard timezones
// Used strictly as a fallback when browser geolocation is denied or unavailable
const TIMEZONE_COORDINATES = {
  'Asia/Kolkata': { latitude: 22.57, longitude: 88.36 },
  'UTC': { latitude: 51.50, longitude: -0.12 },
  'America/New_York': { latitude: 40.71, longitude: -74.00 },
  'America/Los_Angeles': { latitude: 34.05, longitude: -118.24 },
  'Europe/London': { latitude: 51.50, longitude: -0.12 },
  'Europe/Berlin': { latitude: 52.52, longitude: 13.40 },
  'Asia/Tokyo': { latitude: 35.68, longitude: 139.69 },
  'Australia/Sydney': { latitude: -33.86, longitude: 151.20 },
}

/**
 * Classifies meteorological WMO code and temperature into supported weather families:
 * - 'winter': ice, snow, freezing drizzle, freezing fog, or sub-zero conditions
 * - 'monsoon': rain, showers, heavy drizzle, thunderstorms
 * - 'cloudy': fog, overcast, heavy clouds (distinct from monsoon)
 * - 'sunny': clear, mainly clear, partly cloudy
 */
export function classifyWeather(wmoCode, temperatureC = 20) {
  const code = Number(wmoCode)

  // Snow / Freezing conditions / Ice Pellets -> Winter family
  if ([71, 73, 75, 77, 85, 86, 56, 57, 66, 67].includes(code) || (code >= 70 && code <= 79)) {
    return 'winter'
  }
  // Sub-zero temperature with fog or precipitation -> Winter
  if (temperatureC <= 2 && [45, 48, 51, 53, 55, 61, 63].includes(code)) {
    return 'winter'
  }

  // Rain, Drizzle, Showers, Thunderstorms -> Monsoon family
  // Explicitly excludes non-precipitating cloudy days
  if ([51, 53, 55, 61, 63, 65, 80, 81, 82, 95, 96, 99].includes(code)) {
    return 'monsoon'
  }

  // Heavy overcast / dense fog without precipitation -> Cloudy family
  if ([2, 3, 45, 48].includes(code)) {
    return 'cloudy'
  }

  // Clear / Mainly clear / Partly cloudy -> Sunny family
  return 'sunny'
}

/**
 * Resolves solar time-of-day:
 * - 'morning': sunrise to 11:59
 * - 'afternoon': 12:00 to 16:59
 * - 'sunset': 17:00 to sunset (or ~19:30)
 * - 'night': sunset to sunrise (or 20:00 to 05:59)
 */
export function resolveTimeOfDay(sunriseIso, sunsetIso) {
  const now = new Date()
  const currentMinutes = now.getHours() * 60 + now.getMinutes()

  let sunriseMinutes = 6 * 60 // Default 06:00
  let sunsetMinutes = 18 * 60 + 30 // Default 18:30

  if (sunriseIso && sunsetIso) {
    try {
      const sunrise = new Date(sunriseIso)
      const sunset = new Date(sunsetIso)
      if (!isNaN(sunrise.getTime()) && !isNaN(sunset.getTime())) {
        sunriseMinutes = sunrise.getHours() * 60 + sunrise.getMinutes()
        sunsetMinutes = sunset.getHours() * 60 + sunset.getMinutes()
      }
    } catch {
      // fallback to astronomical defaults
    }
  }

  // Night: before sunrise or after sunset + 45m twilight
  if (currentMinutes < sunriseMinutes || currentMinutes >= sunsetMinutes + 45) {
    return 'night'
  }

  // Sunset / Golden Hour: 60 minutes before sunset through twilight
  if (currentMinutes >= sunsetMinutes - 60 && currentMinutes < sunsetMinutes + 45) {
    return 'sunset'
  }

  // Morning: sunrise until 11:59
  if (currentMinutes < 12 * 60) {
    return 'morning'
  }

  // Afternoon: 12:00 until golden hour
  return 'afternoon'
}

/**
 * Reads cached weather from localStorage if within 45-minute TTL
 */
function getCachedWeather() {
  try {
    const raw = localStorage.getItem(CACHE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    const now = Date.now()
    if (parsed.timestamp && now - parsed.timestamp < CACHE_TTL_MS) {
      return parsed.data
    }
  } catch {
    // ignore parse errors
  }
  return null
}

/**
 * Writes weather payload to localStorage with timestamp
 */
function setCachedWeather(data) {
  try {
    localStorage.setItem(
      CACHE_KEY,
      JSON.stringify({
        timestamp: Date.now(),
        data,
      })
    )
  } catch {
    // ignore storage quota errors
  }
}

/**
 * Resolves current user coordinates safely:
 * 1. Attempts navigator.geolocation.getCurrentPosition (with short 4s timeout)
 * 2. If denied or timed out, falls back to user profile timezone
 * 3. If no timezone matches, falls back to UTC
 */
async function resolveCoordinates() {
  // Check if browser geolocation is permitted and available
  if (typeof navigator !== 'undefined' && 'geolocation' in navigator) {
    try {
      const position = await new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          timeout: 4000,
          maximumAge: 10 * 60 * 1000,
          enableHighAccuracy: false,
        })
      })
      if (position?.coords) {
        return {
          latitude: Number(position.coords.latitude.toFixed(2)),
          longitude: Number(position.coords.longitude.toFixed(2)),
          source: 'geolocation',
        }
      }
    } catch {
      // Geolocation denied, prompt timed out, or unsecure origin -> proceed to fallback
    }
  }

  // Fallback 1: Resolve from stored user profile or system timezone
  let userTimezone = 'UTC'
  try {
    userTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
  } catch {
    userTimezone = 'UTC'
  }

  const coords = TIMEZONE_COORDINATES[userTimezone] || TIMEZONE_COORDINATES['UTC']
  return {
    ...coords,
    source: 'timezone_fallback',
  }
}

/**
 * Fetches live weather telemetry from Open-Meteo (keyless, zero credentials).
 * Returns { weatherCondition, timeOfDay, temperature, isLive, lastUpdated }
 */
export async function getLiveWeatherTelemetry() {
  // 1. Check valid cache
  const cached = getCachedWeather()
  if (cached) {
    // Re-evaluate timeOfDay with current clock even on cached weather
    const timeOfDay = resolveTimeOfDay(cached.sunrise, cached.sunset)
    return {
      ...cached,
      timeOfDay,
      isLive: true,
      fromCache: true,
    }
  }

  try {
    const coords = await resolveCoordinates()
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${coords.latitude}&longitude=${coords.longitude}&current=temperature_2m,weather_code,is_day&daily=sunrise,sunset&timezone=auto`

    const response = await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
    })

    if (!response.ok) {
      throw new Error(`Open-Meteo returned status ${response.status}`)
    }

    const data = await response.json()
    const current = data.current || {}
    const daily = data.daily || {}

    const sunrise = daily.sunrise?.[0] || null
    const sunset = daily.sunset?.[0] || null
    const temperature = current.temperature_2m ?? 21
    const weatherCode = current.weather_code ?? 0

    const weatherCondition = classifyWeather(weatherCode, temperature)
    const timeOfDay = resolveTimeOfDay(sunrise, sunset)

    const result = {
      weatherCondition,
      timeOfDay,
      temperature,
      weatherCode,
      sunrise,
      sunset,
      isLive: true,
      fromCache: false,
      lastUpdated: new Date().toISOString(),
    }

    setCachedWeather(result)
    return result
  } catch (err) {
    // Graceful offline fallback: Organic Natural solar clock
    console.warn('[WeatherService] Live weather telemetry unavailable, using Organic Natural solar fallback:', err.message)
    const timeOfDay = resolveTimeOfDay(null, null)
    return {
      weatherCondition: 'sunny', // Natural daylight default
      timeOfDay,
      temperature: null,
      isLive: false,
      fromCache: false,
      lastUpdated: new Date().toISOString(),
    }
  }
}

export const weatherService = {
  classifyWeather,
  resolveTimeOfDay,
  getLiveWeatherTelemetry,
}
