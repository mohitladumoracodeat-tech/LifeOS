process.env.NODE_ENV = 'test'

import assert from 'node:assert'
import { AppError } from '../src/utils/AppError.js'
import { errorHandler } from '../src/middleware/errorHandler.js'
import { validateRequest } from '../src/middleware/validateRequest.js'
import { z } from 'zod'

export async function runUnitTests() {
  console.log('\n--- [TEST CATEGORY A: UNIT TESTS] ---')
  let passed = 0
  let failed = 0

  const assertTest = (name, fn) => {
    try {
      fn()
      console.log(`  ✓ [UNIT] ${name}`)
      passed++
    } catch (err) {
      console.error(`  ✗ [UNIT] ${name}`)
      console.error(`    Error: ${err.message}`)
      failed++
    }
  }

  // 1. AppError Unit Tests
  assertTest('AppError creates operational error with custom status code', () => {
    const error = new AppError('Unauthorized access attempt', 401, { reason: 'expired' })
    assert.strictEqual(error.name, 'AppError')
    assert.strictEqual(error.message, 'Unauthorized access attempt')
    assert.strictEqual(error.statusCode, 401)
    assert.strictEqual(error.isOperational, true)
    assert.deepStrictEqual(error.details, { reason: 'expired' })
  })

  // 2. Error Handler Sanitization Unit Test
  assertTest('errorHandler sanitizes response and conceals internal stack trace in production', () => {
    const mockErr = new Error('Sensitive database connection failure at /internal/secrets')
    mockErr.statusCode = 500

    let capturedStatus = null
    let capturedJson = null
    const mockRes = {
      status(code) {
        capturedStatus = code
        return this
      },
      json(data) {
        capturedJson = data
        return this
      },
    }

    const mockReq = { method: 'GET', originalUrl: '/api/v1/test' }
    const originalEnv = process.env.NODE_ENV
    process.env.NODE_ENV = 'production'

    try {
      errorHandler(mockErr, mockReq, mockRes, () => {})
      assert.strictEqual(capturedStatus, 500)
      assert.strictEqual(capturedJson.success, false)
      assert.strictEqual(capturedJson.error.message, 'An internal server error occurred. Please try again later.')
      assert.strictEqual(capturedJson.error.stack, undefined)
    } finally {
      process.env.NODE_ENV = originalEnv
    }
  })

  // 3. Request Validator Unit Test: Rejects unknown fields with strict()
  await new Promise((resolve) => {
    assertTest('validateRequest middleware rejects unrecognized fields with 400', () => {
      const strictSchema = {
        body: z.object({
          name: z.string(),
        }).strict(),
      }

      const middleware = validateRequest(strictSchema)
      const mockReq = { body: { name: 'Alpha', hackerField: 'injected_payload' } }
      let nextError = null

      middleware(mockReq, {}, (err) => {
        nextError = err
        assert.ok(nextError instanceof AppError, 'Must throw AppError')
        assert.strictEqual(nextError.statusCode, 400)
        assert.match(nextError.message, /validation failed/i)
        resolve()
      })
    })
  })

  // 4. Username format regex validation
  assertTest('Username regex strictly enforces alphanumeric and underscore constraints', () => {
    const usernameSchema = z.string().min(3).max(30).regex(/^[a-zA-Z0-9_]+$/)
    assert.strictEqual(usernameSchema.safeParse('valid_user_123').success, true)
    assert.strictEqual(usernameSchema.safeParse('operator').success, true)
    assert.strictEqual(usernameSchema.safeParse('ab').success, false) // too short
    assert.strictEqual(usernameSchema.safeParse('user name with space').success, false)
    assert.strictEqual(usernameSchema.safeParse('user@domain.com').success, false)
  })

  // 5. Firebase Admin Service Account Parser Unit Tests
  const { parseServiceAccountCredentials } = await import('../src/config/firebaseAdmin.js')
  const { env } = await import('../src/config/env.js')

  assertTest('parseServiceAccountCredentials parses valid raw JSON with escaped newlines', () => {
    const mockJson = JSON.stringify({
      project_id: env.FIREBASE_PROJECT_ID,
      client_email: 'firebase-adminsdk@life-os-e9fbf.iam.gserviceaccount.com',
      private_key: '-----BEGIN PRIVATE KEY-----\\nMIIEvgIBADANBgkqhkiG9w0BAQEFAASC\\n-----END PRIVATE KEY-----\\n',
    })
    const res = parseServiceAccountCredentials(mockJson)
    assert.strictEqual(res.success, true)
    assert.strictEqual(res.credentials.project_id, env.FIREBASE_PROJECT_ID)
    assert.strictEqual(res.credentials.client_email, 'firebase-adminsdk@life-os-e9fbf.iam.gserviceaccount.com')
    assert.ok(res.credentials.private_key.includes('\n'), 'Escaped newlines must be normalized to real newlines')
    assert.ok(!res.credentials.private_key.includes('\\n'), 'Literal \\n must not remain')
  })

  assertTest('parseServiceAccountCredentials parses valid Base64 encoded service account', () => {
    const mockJson = JSON.stringify({
      project_id: env.FIREBASE_PROJECT_ID,
      client_email: 'service-account@life-os-e9fbf.iam.gserviceaccount.com',
      private_key: '-----BEGIN PRIVATE KEY-----\nMIIEvgIBADANBgkqhkiG9w0BAQEFAASC\n-----END PRIVATE KEY-----\n',
    })
    const base64Str = Buffer.from(mockJson).toString('base64')
    const res = parseServiceAccountCredentials(base64Str)
    assert.strictEqual(res.success, true)
    assert.strictEqual(res.credentials.project_id, env.FIREBASE_PROJECT_ID)
  })

  assertTest('parseServiceAccountCredentials rejects missing required fields without exposing sensitive data', () => {
    const missingKeyJson = JSON.stringify({
      project_id: env.FIREBASE_PROJECT_ID,
      client_email: 'incomplete@life-os-e9fbf.iam.gserviceaccount.com',
    })
    const res = parseServiceAccountCredentials(missingKeyJson)
    assert.strictEqual(res.success, false)
    assert.match(res.error, /missing or has invalid required field: private_key/i)
  })

  assertTest('parseServiceAccountCredentials rejects project_id mismatch safely', () => {
    const wrongProjectJson = JSON.stringify({
      project_id: 'wrong-project-id',
      client_email: 'account@wrong-project.iam.gserviceaccount.com',
      private_key: '-----BEGIN PRIVATE KEY-----\nMIIEvgIBADANBgkqhkiG9w0BAQEFAASC\n-----END PRIVATE KEY-----\n',
    })
    const res = parseServiceAccountCredentials(wrongProjectJson)
    assert.strictEqual(res.success, false)
    assert.match(res.error, /does not match expected project/i)
  })

  assertTest('parseServiceAccountCredentials rejects completely invalid or malformed string', () => {
    const res = parseServiceAccountCredentials('not-valid-json-nor-valid-base64-json-content-here')
    assert.strictEqual(res.success, false)
    assert.match(res.error, /Failed to parse service account credentials/i)
  })

  // 6. CORS Origin Parsing & Normalization Unit Test
  assertTest('CORS origin normalization correctly strips trailing slashes', () => {
    const rawOrigins = 'http://localhost:5173, http://localhost:5180/, https://lifeos-frontend-sigma.vercel.app///'
    const parsed = rawOrigins.split(',').map((o) => o.trim().replace(/\/+$/, '')).filter(Boolean)
    assert.deepStrictEqual(parsed, [
      'http://localhost:5173',
      'http://localhost:5180',
      'https://lifeos-frontend-sigma.vercel.app',
    ])
  })

  return { passed, failed }
}

export default runUnitTests
