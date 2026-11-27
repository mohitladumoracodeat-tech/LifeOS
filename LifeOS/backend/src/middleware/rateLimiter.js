import rateLimit from 'express-rate-limit'
import { env } from '../config/env.js'

export const apiRateLimiter = rateLimit({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  max: env.RATE_LIMIT_MAX_REQUESTS,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => env.NODE_ENV === 'test' || req.path === '/health',
  message: {
    success: false,
    error: {
      message: 'Too many requests dispatched from this address. Please retry after 15 minutes.',
      statusCode: 429,
    },
  },
})

export default apiRateLimiter
