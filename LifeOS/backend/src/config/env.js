import dotenv from 'dotenv'
import { z } from 'zod'

dotenv.config()

const isTestExecution =
  process.env.NODE_ENV === 'test' ||
  process.argv.some((arg) => arg.includes('test'))

const rawEnv = {
  ...process.env,
  NODE_ENV: isTestExecution ? 'test' : (process.env.NODE_ENV || 'development'),
}

// Production default: 500 requests / 15m. Development/Test default: 2000 requests / 15m.
const defaultRateLimitMax = rawEnv.NODE_ENV === 'production' ? 500 : 2000

const envSchema = z.object({
  PORT: z.coerce.number().default(5000),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  CLIENT_ORIGIN: z.string().default('http://localhost:5173,http://localhost:5180'),
  FIREBASE_PROJECT_ID: z.string().default('life-os-e9fbf'),
  FIREBASE_SERVICE_ACCOUNT_PATH: z.string().optional(),
  FIREBASE_SERVICE_ACCOUNT_KEY: z.string().optional(),
  FIREBASE_SERVICE_ACCOUNT_BASE64: z.string().optional(),
  GEMINI_API_KEY: z.string().optional(),
  GEMINI_MODEL: z.string().default('gemini-3.5-flash-lite'),
  AI_TIMEOUT_MS: z.coerce.number().default(20000),
  AI_ENABLE_WEB_SEARCH: z.coerce.boolean().default(true),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().default(900000), // 15 mins
  RATE_LIMIT_MAX_REQUESTS: z.coerce.number().default(defaultRateLimitMax),
})

const parsedEnv = envSchema.safeParse(rawEnv)

if (!parsedEnv.success) {
  console.error('❌ Invalid backend environment configuration:', parsedEnv.error.format())
  throw new Error('Invalid environment configuration.')
}

export const env = {
  ...parsedEnv.data,
  ALLOWED_ORIGINS: parsedEnv.data.CLIENT_ORIGIN
    .split(',')
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter(Boolean),
}

export default env
