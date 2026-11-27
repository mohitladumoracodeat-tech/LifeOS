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

  return { passed, failed }
}

export default runUnitTests
