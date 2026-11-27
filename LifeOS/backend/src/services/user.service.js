import admin, { db, isFirebaseInitialized } from '../config/firebaseAdmin.js'
import { env } from '../config/env.js'
import { AppError } from '../utils/AppError.js'

// In-memory user store for isolated unit / integration test mode
const inMemoryUsers = new Map()

export class UserService {
  /**
   * Resets in-memory user store (useful for clean unit/integration test runs).
   */
  static resetTestStore() {
    inMemoryUsers.clear()
  }

  /**
   * Generates default profile values for new or newly migrated profiles.
   */
  static getDefaultProfile(userAuth) {
    const { uid, email, name, picture } = userAuth
    const defaultDisplayName = name || (email ? email.split('@')[0] : 'LifeOS User')
    const rawUsername = email ? email.split('@')[0].replace(/[^a-zA-Z0-9_]/g, '') : 'operator'
    const defaultUsername = rawUsername.length >= 3 ? rawUsername.slice(0, 30) : `user_${uid.slice(0, 6)}`

    return {
      uid,
      email: email || '',
      displayName: defaultDisplayName,
      username: defaultUsername,
      bio: '',
      avatarUrl: picture || '',
      themePreference: 'dark',
      weekStart: 'monday',
      timezone: 'UTC',
      notificationsEnabled: true,
      role: 'user',
      plan: 'LifeOS Pro Matrix',
      streak: 1,
    }
  }

  /**
   * Fetches the user profile from Firestore or creates it idempotently upon first authenticated access.
   */
  static async getOrCreateUserProfile(userAuth) {
    const { uid } = userAuth
    const defaultProfile = this.getDefaultProfile(userAuth)

    // In-memory mode for isolated automated tests or when live cloud DB is unconfigured
    if (env.NODE_ENV === 'test' || !isFirebaseInitialized || !db) {
      if (!inMemoryUsers.has(uid)) {
        inMemoryUsers.set(uid, {
          ...defaultProfile,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        })
      }
      return inMemoryUsers.get(uid)
    }

    try {
      const userRef = db.collection('users').doc(uid)
      const userDoc = await userRef.get()

      if (!userDoc.exists) {
        const now = admin.firestore.FieldValue.serverTimestamp()
        const initialProfile = {
          ...defaultProfile,
          createdAt: now,
          updatedAt: now,
        }
        await userRef.set(initialProfile)
        return {
          ...defaultProfile,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        }
      }

      const data = userDoc.data()
      // Merge with default profile values to ensure complete model schema integrity
      return {
        ...defaultProfile,
        ...data,
        createdAt: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : data.createdAt || new Date().toISOString(),
        updatedAt: data.updatedAt?.toDate ? data.updatedAt.toDate().toISOString() : data.updatedAt || new Date().toISOString(),
      }
    } catch (error) {
      console.error(`[UserService Error] Firestore access failure for user ${uid}:`, error.message)
      throw new AppError('Database service is currently unavailable. Please try again later.', 503)
    }
  }

  /**
   * Updates allowed user profile attributes.
   */
  static async updateUserProfile(uid, updateData) {
    const allowedFields = [
      'displayName',
      'username',
      'bio',
      'avatarUrl',
      'themePreference',
      'weekStart',
      'timezone',
      'notificationsEnabled',
    ]
    const sanitizedUpdate = {}

    for (const field of allowedFields) {
      if (updateData[field] !== undefined) {
        sanitizedUpdate[field] = updateData[field]
      }
    }

    if (env.NODE_ENV === 'test' || !isFirebaseInitialized || !db) {
      const current = inMemoryUsers.get(uid) || { uid, ...this.getDefaultProfile({ uid }) }
      const updated = {
        ...current,
        ...sanitizedUpdate,
        updatedAt: new Date().toISOString(),
      }
      inMemoryUsers.set(uid, updated)
      return updated
    }

    try {
      const userRef = db.collection('users').doc(uid)
      const userDoc = await userRef.get()

      const now = admin.firestore.FieldValue.serverTimestamp()

      if (!userDoc.exists) {
        // Idempotently create document with updates if it doesn't exist yet
        const defaultProfile = this.getDefaultProfile({ uid })
        await userRef.set({
          ...defaultProfile,
          ...sanitizedUpdate,
          createdAt: now,
          updatedAt: now,
        })
      } else {
        await userRef.update({
          ...sanitizedUpdate,
          updatedAt: now,
        })
      }

      return this.getOrCreateUserProfile({ uid })
    } catch (error) {
      console.error(`[UserService Error] Firestore update failure for user ${uid}:`, error.message)
      throw new AppError('Database service is currently unavailable. Please try again later.', 503)
    }
  }
}

export default UserService
