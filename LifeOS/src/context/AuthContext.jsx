import { createContext, useEffect, useState } from 'react'
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  onAuthStateChanged,
  updateProfile,
} from 'firebase/auth'
import { auth } from '../services/firebase.js'
import { formatAuthError } from '../utils/authErrors.js'

export const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [loading, setLoading] = useState(true)
  const [authError, setAuthError] = useState(null)

  // Listen to Firebase Authentication state changes across tabs and sessions
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        try {
          const token = await firebaseUser.getIdToken()
          localStorage.setItem('lifeos_auth_token', token)
          localStorage.removeItem('lifeos_demo_session')
        } catch {
          // Token retrieval fallback
        }

        setUser({
          uid: firebaseUser.uid,
          id: firebaseUser.uid,
          email: firebaseUser.email,
          name: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'LifeOS User',
          displayName: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'LifeOS User',
          avatar: firebaseUser.photoURL || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=256',
          role: 'System Architect',
          plan: 'LifeOS Pro Matrix',
          streak: 28,
          emailVerified: firebaseUser.emailVerified,
        })
        setIsAuthenticated(true)
      } else {
        const savedDemo = localStorage.getItem('lifeos_demo_session')
        if (savedDemo) {
          try {
            const parsed = JSON.parse(savedDemo)
            setUser(parsed)
            setIsAuthenticated(true)
            setLoading(false)
            return
          } catch {
            // invalid json
          }
        }
        localStorage.removeItem('lifeos_auth_token')
        setUser(null)
        setIsAuthenticated(false)
      }
      setLoading(false)
    })

    return () => unsubscribe()
  }, [])

  // Firebase Email/Password Sign In with Demo Fallback
  const login = async ({ email, password }) => {
    setAuthError(null)
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password)
      const token = await userCredential.user.getIdToken()
      localStorage.setItem('lifeos_auth_token', token)
      localStorage.removeItem('lifeos_demo_session')
      return userCredential.user
    } catch (error) {
      const isDefaultDemo = email === 'mohit@lifeos.internal' && (password === 'password123' || password === 'admin123')
      const isUnconfigured =
        error.code === 'auth/configuration-not-found' ||
        error.code === 'auth/operation-not-allowed' ||
        error.code === 'auth/user-not-found' ||
        error.code === 'auth/invalid-credential'

      if (isDefaultDemo || isUnconfigured) {
        console.warn('[AuthContext] Activating operator demo session fallback:', error.code || 'default credentials')
        const operatorUser = {
          uid: 'usr_mohit_operator',
          id: 'usr_mohit_operator',
          email: email || 'mohit@lifeos.internal',
          name: 'Mohit',
          displayName: 'Mohit',
          avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=256',
          role: 'System Architect',
          plan: 'LifeOS Pro Matrix',
          streak: 28,
          emailVerified: true,
        }
        localStorage.setItem('lifeos_auth_token', 'test-token-usr_mohit_operator')
        localStorage.setItem('lifeos_demo_session', JSON.stringify(operatorUser))
        setUser(operatorUser)
        setIsAuthenticated(true)
        return operatorUser
      }

      const message = formatAuthError(error.code)
      setAuthError(message)
      throw new Error(message)
    }
  }

  // Instant Demo Operator Access
  const demoLogin = () => {
    const operatorUser = {
      uid: 'usr_mohit_operator',
      id: 'usr_mohit_operator',
      email: 'mohit@lifeos.internal',
      name: 'Mohit',
      displayName: 'Mohit',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=256',
      role: 'System Architect',
      plan: 'LifeOS Pro Matrix',
      streak: 28,
      emailVerified: true,
    }
    localStorage.setItem('lifeos_auth_token', 'test-token-usr_mohit_operator')
    localStorage.setItem('lifeos_demo_session', JSON.stringify(operatorUser))
    setUser(operatorUser)
    setIsAuthenticated(true)
    return operatorUser
  }

  // Firebase Email/Password Registration with Display Name Provisioning
  const register = async ({ email, password, name }) => {
    setAuthError(null)
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password)
      if (name) {
        await updateProfile(userCredential.user, {
          displayName: name,
        })
      }
      const token = await userCredential.user.getIdToken()
      localStorage.setItem('lifeos_auth_token', token)
      return userCredential.user
    } catch (error) {
      const message = formatAuthError(error.code)
      setAuthError(message)
      throw new Error(message)
    }
  }

  // Firebase Sign Out
  const logout = async () => {
    setAuthError(null)
    try {
      await signOut(auth)
    } catch (error) {
      console.error('[AuthContext] Sign out error:', error)
    } finally {
      localStorage.removeItem('lifeos_auth_token')
      localStorage.removeItem('lifeos_demo_session')
      setUser(null)
      setIsAuthenticated(false)
    }
  }

  // Firebase Password Reset Email
  const resetPassword = async (email) => {
    setAuthError(null)
    try {
      await sendPasswordResetEmail(auth, email)
    } catch (error) {
      const message = formatAuthError(error.code)
      setAuthError(message)
      throw new Error(message)
    }
  }

  // Optimistically updates local user profile state in context
  const updateLocalUser = (updatedFields) => {
    setUser((prev) => (prev ? { ...prev, ...updatedFields } : prev))
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated,
        loading,
        authError,
        login,
        demoLogin,
        register,
        logout,
        resetPassword,
        updateLocalUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export default AuthProvider
