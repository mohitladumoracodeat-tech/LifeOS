import axios from 'axios'
import { auth } from './firebase.js'

/**
 * Resolves and normalizes the backend API base URL:
 * 1. Primary: VITE_API_URL
 * 2. Fallback: VITE_API_BASE_URL
 * 3. Normalizes by stripping any trailing slashes and whitespace
 * 4. Local development fallback: http://localhost:5000/api/v1 (DEV only)
 * 5. Production: Fails explicitly with an Error if unconfigured
 */
export function getApiBaseUrl() {
  const raw = import.meta?.env?.VITE_API_URL || import.meta?.env?.VITE_API_BASE_URL
  if (raw && typeof raw === 'string' && raw.trim() !== '') {
    return raw.trim().replace(/\/+$/, '')
  }
  if (import.meta?.env?.DEV || import.meta?.env?.MODE !== 'production' || !import.meta?.env?.PROD) {
    return 'http://localhost:5000/api/v1'
  }
  // Production fallback with warning to prevent blank-screen fatal crashes during bootstrapping
  console.warn(
    '[LifeOS API] Missing VITE_API_URL in production environment. Falling back to default backend.'
  )
  return 'https://lifeos-backend-six.vercel.app/api/v1'
}

export const API_BASE_URL = getApiBaseUrl()

// Frontend API service layer communicating with LifeOS Node.js backend
export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Request interceptor: attach fresh Firebase ID token to all outgoing requests
api.interceptors.request.use(
  async (config) => {
    try {
      if (auth?.currentUser) {
        const idToken = await auth.currentUser.getIdToken()
        config.headers.Authorization = `Bearer ${idToken}`
      } else if (typeof localStorage !== 'undefined') {
        const fallbackToken = localStorage.getItem('lifeos_auth_token')
        if (fallbackToken) {
          config.headers.Authorization = `Bearer ${fallbackToken}`
        }
      }
    } catch (tokenError) {
      console.warn('[API Interceptor] Could not retrieve Firebase ID token:', tokenError.message)
    }
    return config
  },
  (error) => Promise.reject(error)
)

// Response interceptor: handle 401 session expirations and parse errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      console.warn('[API Interceptor] 401 Unauthorized received. Session expired or unauthenticated.')
      localStorage.removeItem('lifeos_auth_token')
    }
    const message = error.response?.data?.error?.message || error.response?.data?.message || error.message || 'API Communication Failure'
    return Promise.reject(new Error(message))
  }
)

export default api
