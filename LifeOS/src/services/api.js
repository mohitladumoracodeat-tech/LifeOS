import axios from 'axios'
import { auth } from './firebase.js'

// Frontend API service layer communicating with LifeOS Node.js backend
export const api = axios.create({
  baseURL: import.meta?.env?.VITE_API_URL || 'http://localhost:5000/api/v1',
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
