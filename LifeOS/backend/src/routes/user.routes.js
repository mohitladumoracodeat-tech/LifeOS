import { Router } from 'express'
import { z } from 'zod'
import { getMe, updateMe } from '../controllers/user.controller.js'
import { authenticate } from '../middleware/authenticate.js'
import { validateRequest } from '../middleware/validateRequest.js'

const router = Router()

// Strict schema policy: Only explicitly permitted profile fields are allowed; unknown fields are rejected with 400
const updateProfileSchema = {
  body: z
    .object({
      displayName: z
        .string()
        .min(1, 'Display name cannot be empty')
        .max(100, 'Display name exceeds maximum length of 100 characters')
        .optional(),
      username: z
        .string()
        .min(3, 'Username must be at least 3 characters')
        .max(30, 'Username cannot exceed 30 characters')
        .regex(/^[a-zA-Z0-9_]+$/, 'Username can only contain alphanumeric characters and underscores')
        .optional(),
      bio: z
        .string()
        .max(500, 'Bio cannot exceed 500 characters')
        .optional(),
      avatarUrl: z
        .string()
        .url('Avatar URL must be a valid URL format')
        .or(z.literal(''))
        .optional(),
      themePreference: z
        .enum(['light', 'dark', 'system'], {
          errorMap: () => ({ message: "Theme preference must be 'light', 'dark', or 'system'" }),
        })
        .optional(),
      weekStart: z
        .enum(['monday', 'sunday'], {
          errorMap: () => ({ message: "Week start must be 'monday' or 'sunday'" }),
        })
        .optional(),
      timezone: z
        .string()
        .max(50, 'Timezone string cannot exceed 50 characters')
        .optional(),
      notificationsEnabled: z
        .boolean()
        .optional(),
    })
    .strict('Unknown fields are not permitted in user profile updates.'),
}

router.get('/me', authenticate, getMe)
router.patch('/me', authenticate, validateRequest(updateProfileSchema), updateMe)

export default router
