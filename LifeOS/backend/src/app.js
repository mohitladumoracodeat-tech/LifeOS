import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import { env } from './config/env.js'
import { apiRateLimiter } from './middleware/rateLimiter.js'
import { errorHandler } from './middleware/errorHandler.js'
import { AppError } from './utils/AppError.js'
import healthRoutes from './routes/health.routes.js'
import userRoutes from './routes/user.routes.js'
import taskRoutes from './routes/task.routes.js'
import routineRoutes from './routes/routine.routes.js'
import habitRoutes from './routes/habit.routes.js'
import goalRoutes from './routes/goal.routes.js'
import eventRoutes from './routes/event.routes.js'
import noteRoutes from './routes/note.routes.js'
import journalRoutes from './routes/journal.routes.js'
import financeRoutes from './routes/finance.routes.js'
import focusRoutes from './routes/focus.routes.js'
import healthTelemetryRoutes from './routes/healthTelemetry.routes.js'
import shoppingRoutes from './routes/shopping.routes.js'
import reminderRoutes from './routes/reminder.routes.js'
import aiRoutes from './routes/ai.routes.js'

export const app = express()

// 1. Security HTTP Headers
app.use(helmet())

// 2. Controlled Cross-Origin Resource Sharing (Strict CORS)
app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (such as mobile apps or curl/Postman) or matching allowed origins
      const normalizedOrigin = origin ? origin.replace(/\/+$/, '') : origin
      if (!origin || env.ALLOWED_ORIGINS.includes(normalizedOrigin)) {
        return callback(null, true)
      }
      return callback(new AppError(`Origin '${origin}' is not permitted by CORS policy.`, 403))
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
)

// 3. Body Parser with Safe Limits
app.use(express.json({ limit: '1mb' }))
app.use(express.urlencoded({ extended: true, limit: '1mb' }))

// 4. Rate Limiting on API endpoints
app.use('/api', apiRateLimiter)

// 5. API Routes
app.use('/api/v1', healthRoutes)
app.use('/api/v1/users', userRoutes)
app.use('/api/v1/tasks', taskRoutes)
app.use('/api/v1/routines', routineRoutes)
app.use('/api/v1/habits', habitRoutes)
app.use('/api/v1/goals', goalRoutes)
app.use('/api/v1/events', eventRoutes)
app.use('/api/v1/notes', noteRoutes)
app.use('/api/v1/journal', journalRoutes)
app.use('/api/v1/finance', financeRoutes)
app.use('/api/v1/focus', focusRoutes)
app.use('/api/v1/health-telemetry', healthTelemetryRoutes)
app.use('/api/v1/shopping', shoppingRoutes)
app.use('/api/v1/reminders', reminderRoutes)
app.use('/api/v1/ai', aiRoutes)

// 6. 404 Route Handler
app.use((req, res, next) => {
  next(new AppError(`Resource endpoint '${req.method} ${req.originalUrl}' was not located on this server.`, 404))
})

// 7. Centralized Error Handling
app.use(errorHandler)

export default app
