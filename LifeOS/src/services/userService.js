import { api } from './api.js'

/**
 * Frontend User Service interacting with LifeOS Backend Profile APIs.
 */
export const userService = {
  /**
   * Fetches the current authenticated user's profile from the backend.
   * @returns {Promise<Object>} user profile object
   */
  async getProfile() {
    const response = await api.get('/users/me')
    return response.data?.data?.user
  },

  /**
   * Updates the current user's profile attributes.
   * Allowed: displayName, username, bio, avatarUrl, themePreference, weekStart, timezone, notificationsEnabled.
   * @param {Object} updateData
   * @returns {Promise<Object>} updated user profile object
   */
  async updateProfile(updateData) {
    const response = await api.patch('/users/me', updateData)
    return response.data?.data?.user
  },
}

export default userService
