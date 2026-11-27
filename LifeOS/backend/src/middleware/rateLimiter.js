import rateLimit from 'express-rate-limit'
import { env } from '../config/env.js'

export const apiRateLimiter = rateLimit({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  max: env.RATE_LIMIT_MAX_REQUESTS,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => {
    // 1. Strict test execution check: Only bypass when NODE_ENV is explicitly 'test'. Never in production.
    if (env.NODE_ENV === 'test') {
      return true
    }
    // 2. Health check probe bypass: Only bypass the read-only liveness/readiness endpoint /api/v1/health.
    // Uptime monitors and container orchestrators ping this repeatedly without depleting the user IP quota.
    const isHealthEndpoint = req.path === '/v1/health' || req.originalUrl === '/api/v1/health'
    return isHealthEndpoint
  },
  message: {
    success: false,
    error: {
      message: 'Too many requests dispatched from this address. Please retry after 15 minutes.',
      statusCode: 429,
    },
  },
})

export default apiRateLimiter
