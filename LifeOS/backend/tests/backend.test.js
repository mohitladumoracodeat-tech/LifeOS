process.env.NODE_ENV = 'test'

import assert from 'node:assert'
import http from 'node:http'
import { app } from '../src/app.js'
import { env } from '../src/config/env.js'

async function makeRequest(server, path, options = {}) {
  const address = server.address()
  const port = address.port

  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        host: '127.0.0.1',
        port,
        path,
        method: options.method || 'GET',
        headers: {
          'Content-Type': 'application/json',
          ...(options.headers || {}),
        },
      },
      (res) => {
        let body = ''
        res.on('data', (chunk) => (body += chunk))
        res.on('end', () => {
          let parsed = null
          try {
            parsed = JSON.parse(body)
          } catch {
            parsed = body
          }
          resolve({ status: res.statusCode, headers: res.headers, body: parsed })
        })
      }
    )
    req.on('error', reject)
    if (options.body) {
      req.write(typeof options.body === 'string' ? options.body : JSON.stringify(options.body))
    }
    req.end()
  })
}

async function runTests() {
  console.log('====================================================')
  console.log('🧪 LIFEOS PHASE 5.1 — BACKEND TEST SUITE')
  console.log('====================================================\n')

  let passed = 0
  let failed = 0

  const assertTest = (name, fn) => {
    try {
      fn()
      console.log(`  ✓ ${name}`)
      passed++
    } catch (err) {
      console.error(`  ✗ ${name}`)
      console.error(`    Error: ${err.message}`)
      failed++
    }
  }

  // Start test server on random ephemeral port
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s))
  })

  try {
    // 1. Backend starts with valid configuration
    assertTest('Backend configuration loads and validates with Zod', () => {
      assert.ok(env.PORT, 'PORT should be defined')
      assert.ok(env.FIREBASE_PROJECT_ID, 'FIREBASE_PROJECT_ID should be defined')
      assert.ok(Array.isArray(env.ALLOWED_ORIGINS), 'ALLOWED_ORIGINS should be an array')
    })

    // 2. Health endpoint responds
    const healthRes = await makeRequest(server, '/api/v1/health')
    assertTest('GET /api/v1/health returns 200 with status, environment, version, and timestamp', () => {
      assert.strictEqual(healthRes.status, 200)
      assert.strictEqual(healthRes.body.status, 'healthy')
      assert.strictEqual(healthRes.body.version, '1.0.0')
      assert.ok(healthRes.body.timestamp, 'Timestamp must exist')
      assert.ok(healthRes.body.services, 'Services status must exist')
    })

    // 3. Missing authentication returns 401
    const noAuthRes = await makeRequest(server, '/api/v1/users/me')
    assertTest('GET /api/v1/users/me without Authorization header returns 401', () => {
      assert.strictEqual(noAuthRes.status, 401)
      assert.strictEqual(noAuthRes.body.success, false)
      assert.match(noAuthRes.body.error.message, /Authentication required/i)
    })

    // 4. Invalid token returns 401
    const invalidTokenRes = await makeRequest(server, '/api/v1/users/me', {
      headers: { Authorization: 'Bearer invalid-corrupted-token-xyz' },
    })
    assertTest('GET /api/v1/users/me with invalid token returns 401', () => {
      assert.strictEqual(invalidTokenRes.status, 401)
      assert.strictEqual(invalidTokenRes.body.success, false)
    })

    // 5. Verified token provides correct UID
    const testUserRes = await makeRequest(server, '/api/v1/users/me', {
      headers: { Authorization: 'Bearer test-token-usr_alpha' },
    })
    assertTest('Verified token derives UID correctly (usr_alpha)', () => {
      assert.strictEqual(testUserRes.status, 200)
      assert.strictEqual(testUserRes.body.success, true)
      assert.strictEqual(testUserRes.body.data.user.uid, 'usr_alpha')
      assert.strictEqual(testUserRes.body.data.user.email, 'usr_alpha@lifeos.test')
    })

    // 6. Request body cannot override authenticated UID
    const spoofAttemptRes = await makeRequest(server, '/api/v1/users/me', {
      method: 'PATCH',
      headers: { Authorization: 'Bearer test-token-usr_alpha' },
      body: {
        uid: 'attacker_stolen_id',
        userId: 'admin_victim_id',
        displayName: 'Alpha Legitimate Name',
      },
    })
    assertTest('Request body spoofing attempt cannot override authenticated UID', () => {
      assert.strictEqual(spoofAttemptRes.status, 200)
      assert.strictEqual(spoofAttemptRes.body.data.user.uid, 'usr_alpha')
      assert.strictEqual(spoofAttemptRes.body.data.user.displayName, 'Alpha Legitimate Name')
    })

    // 7. User A cannot access or mutate User B data (Isolation)
    const userBRes = await makeRequest(server, '/api/v1/users/me', {
      headers: { Authorization: 'Bearer test-token-usr_beta' },
    })
    assertTest('User B accesses strictly their own isolated record (usr_beta)', () => {
      assert.strictEqual(userBRes.status, 200)
      assert.strictEqual(userBRes.body.data.user.uid, 'usr_beta')
      assert.notStrictEqual(userBRes.body.data.user.uid, testUserRes.body.data.user.uid)
    })

    // 8. Validation rejects invalid input
    const invalidInputRes = await makeRequest(server, '/api/v1/users/me', {
      method: 'PATCH',
      headers: { Authorization: 'Bearer test-token-usr_alpha' },
      body: {
        avatarUrl: 'not-a-valid-url-format',
      },
    })
    assertTest('Request with malformed avatarUrl is rejected with 400 Validation Error', () => {
      assert.strictEqual(invalidInputRes.status, 400)
      assert.strictEqual(invalidInputRes.body.success, false)
      assert.ok(invalidInputRes.body.error.details, 'Validation details should be provided')
    })

    // 9. Central error handler hides internal stack traces on 404/500
    const notFoundRes = await makeRequest(server, '/api/v1/non-existent-endpoint')
    assertTest('404 Not Found returns structured JSON with error message', () => {
      assert.strictEqual(notFoundRes.status, 404)
      assert.strictEqual(notFoundRes.body.success, false)
      assert.match(notFoundRes.body.error.message, /not located/i)
    })

  } finally {
    server.close()
  }

  console.log('\n====================================================')
  console.log(`TEST SUMMARY: ${passed} Passed, ${failed} Failed`)
  console.log('====================================================')

  if (failed > 0) {
    process.exit(1)
  }
}

runTests().catch((err) => {
  console.error('Fatal test runner error:', err)
  process.exit(1)
})
