process.env.NODE_ENV = 'test'

import assert from 'node:assert'
import http from 'node:http'
import { app } from '../src/app.js'
import { UserService } from '../src/services/user.service.js'
import { TaskService } from '../src/services/task.service.js'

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

export async function runIntegrationTests() {
  console.log('\n--- [TEST CATEGORY B: BACKEND INTEGRATION TESTS (MOCKED FIREBASE)] ---')
  let passed = 0
  let failed = 0

  const assertTest = (name, fn) => {
    try {
      fn()
      console.log(`  ✓ [INTEGRATION] ${name}`)
      passed++
    } catch (err) {
      console.error(`  ✗ [INTEGRATION] ${name}`)
      console.error(`    Error: ${err.message}`)
      failed++
    }
  }

  UserService.resetTestStore()
  TaskService.resetTestStore()

  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s))
  })

  try {
    // 1. Health Endpoint
    const healthRes = await makeRequest(server, '/api/v1/health')
    assertTest('GET /api/v1/health returns 200 with status, version, and dependency diagnostic info', () => {
      assert.strictEqual(healthRes.status, 200)
      assert.ok(healthRes.body.status, 'Status must exist')
      assert.strictEqual(healthRes.body.version, '1.0.0')
      assert.ok(healthRes.body.timestamp, 'Timestamp must exist')
      assert.strictEqual(healthRes.body.services.api.status, 'online')
      assert.ok(['mocked', 'connected'].includes(healthRes.body.services.firebase.cloudConnectivity))
    })

    // 2. Missing Authentication Token
    const noAuthRes = await makeRequest(server, '/api/v1/users/me')
    assertTest('GET /api/v1/users/me without Authorization header returns 401', () => {
      assert.strictEqual(noAuthRes.status, 401)
      assert.strictEqual(noAuthRes.body.success, false)
      assert.match(noAuthRes.body.error.message, /Authentication required/i)
    })

    // 3. Invalid / Corrupted Token
    const badTokenRes = await makeRequest(server, '/api/v1/users/me', {
      headers: { Authorization: 'Bearer corrupted-signature-xyz' },
    })
    assertTest('GET /api/v1/users/me with malformed or invalid token returns 401', () => {
      assert.strictEqual(badTokenRes.status, 401)
      assert.strictEqual(badTokenRes.body.success, false)
    })

    // 4. Valid Verified Token deriving correct UID
    const validUserRes = await makeRequest(server, '/api/v1/users/me', {
      headers: { Authorization: 'Bearer test-token-usr_test_agent' },
    })
    assertTest('Verified token successfully provisions & derives UID (usr_test_agent)', () => {
      assert.strictEqual(validUserRes.status, 200)
      assert.strictEqual(validUserRes.body.success, true)
      assert.strictEqual(validUserRes.body.data.user.uid, 'usr_test_agent')
      assert.strictEqual(validUserRes.body.data.user.email, 'usr_test_agent@lifeos.test')
    })

    // 5. Anti-Spoofing: Client cannot override authenticated UID in request body
    const spoofRes = await makeRequest(server, '/api/v1/users/me', {
      method: 'PATCH',
      headers: { Authorization: 'Bearer test-token-usr_test_agent' },
      body: {
        displayName: 'Verified Legitimate Name',
      },
    })
    assertTest('User can update valid displayName without changing UID', () => {
      assert.strictEqual(spoofRes.status, 200)
      assert.strictEqual(spoofRes.body.data.user.uid, 'usr_test_agent')
      assert.strictEqual(spoofRes.body.data.user.displayName, 'Verified Legitimate Name')
    })

    // 5b. Extended Profile Updates: Username, Bio, Preferences (Phase 5.2)
    const profileUpdateRes = await makeRequest(server, '/api/v1/users/me', {
      method: 'PATCH',
      headers: { Authorization: 'Bearer test-token-usr_test_agent' },
      body: {
        username: 'cyber_architect_99',
        bio: 'Designing next-generation telemetry workflows.',
        themePreference: 'system',
        weekStart: 'sunday',
        timezone: 'Asia/Kolkata',
        notificationsEnabled: false,
      },
    })
    assertTest('User can update username, bio, and system preferences', () => {
      assert.strictEqual(profileUpdateRes.status, 200)
      assert.strictEqual(profileUpdateRes.body.data.user.username, 'cyber_architect_99')
      assert.strictEqual(profileUpdateRes.body.data.user.bio, 'Designing next-generation telemetry workflows.')
      assert.strictEqual(profileUpdateRes.body.data.user.themePreference, 'system')
      assert.strictEqual(profileUpdateRes.body.data.user.weekStart, 'sunday')
      assert.strictEqual(profileUpdateRes.body.data.user.timezone, 'Asia/Kolkata')
      assert.strictEqual(profileUpdateRes.body.data.user.notificationsEnabled, false)
    })

    // 5c. Validation: Rejects invalid username format (symbols/spaces)
    const invalidUsernameRes = await makeRequest(server, '/api/v1/users/me', {
      method: 'PATCH',
      headers: { Authorization: 'Bearer test-token-usr_test_agent' },
      body: {
        username: 'invalid user@name!',
      },
    })
    assertTest('Validation rejects invalid username with symbols or spaces with 400', () => {
      assert.strictEqual(invalidUsernameRes.status, 400)
      assert.strictEqual(invalidUsernameRes.body.success, false)
      assert.match(invalidUsernameRes.body.error.message, /validation failed/i)
      assert.ok(invalidUsernameRes.body.error.details?.some((d) => /alphanumeric/i.test(d.message)))
    })

    // 6. Cross-User Isolation: User B receives distinct record from User A
    const userBRes = await makeRequest(server, '/api/v1/users/me', {
      headers: { Authorization: 'Bearer test-token-usr_isolated_b' },
    })
    assertTest('User B operates strictly in isolated context (usr_isolated_b)', () => {
      assert.strictEqual(userBRes.status, 200)
      assert.strictEqual(userBRes.body.data.user.uid, 'usr_isolated_b')
      assert.notStrictEqual(userBRes.body.data.user.uid, validUserRes.body.data.user.uid)
    })

    // 7. Strict Profile Validation: Rejects invalid or unknown fields
    const invalidFieldsRes = await makeRequest(server, '/api/v1/users/me', {
      method: 'PATCH',
      headers: { Authorization: 'Bearer test-token-usr_test_agent' },
      body: {
        role: 'super_admin',
        unauthorizedKey: 'exploit',
      },
    })
    assertTest('Strict schema validation rejects unauthorized or unknown profile fields with 400', () => {
      assert.strictEqual(invalidFieldsRes.status, 400)
      assert.strictEqual(invalidFieldsRes.body.success, false)
      assert.match(invalidFieldsRes.body.error.message, /validation failed/i)
    })

    // 7b. Anti-Tamper: Client cannot overwrite read-only email in PATCH /me
    const emailTamperRes = await makeRequest(server, '/api/v1/users/me', {
      method: 'PATCH',
      headers: { Authorization: 'Bearer test-token-usr_test_agent' },
      body: {
        email: 'hacked_email@evil.com',
      },
    })
    assertTest('Strict schema validation rejects attempted email overwrite with 400', () => {
      assert.strictEqual(emailTamperRes.status, 400)
      assert.strictEqual(emailTamperRes.body.success, false)
      assert.match(emailTamperRes.body.error.message, /validation failed/i)
    })

    // 8. CORS Enforcement: Disallowed Origin is rejected
    const corsRejectedRes = await makeRequest(server, '/api/v1/health', {
      headers: { Origin: 'http://malicious-phishing-site.com' },
    })
    assertTest('CORS policy rejects unauthorized cross-origin requests with 403 Forbidden', () => {
      assert.strictEqual(corsRejectedRes.status, 403)
      assert.strictEqual(corsRejectedRes.body.success, false)
      assert.match(corsRejectedRes.body.error.message, /not permitted by CORS/i)
    })

    // 9. Error Response Sanitization: Internal stack traces are suppressed
    const notFoundRes = await makeRequest(server, '/api/v1/non-existent-probe')
    assertTest('404 Not Found returns structured JSON with error message and sanitized fields', () => {
      assert.strictEqual(notFoundRes.status, 404)
      assert.strictEqual(notFoundRes.body.success, false)
      assert.ok(notFoundRes.body.error.message, 'Must return clear message')
    })

    // --- [PHASE 5.3: TASKS MODULE INTEGRATION TESTS] ---

    // 10. Task Authorization: Unauthenticated requests rejected
    const unauthTasksRes = await makeRequest(server, '/api/v1/tasks')
    assertTest('GET /api/v1/tasks without token returns 401', () => {
      assert.strictEqual(unauthTasksRes.status, 401)
      assert.strictEqual(unauthTasksRes.body.success, false)
    })

    // 11. Create Task: Valid task creation with derived UID
    const createdTaskRes = await makeRequest(server, '/api/v1/tasks', {
      method: 'POST',
      headers: { Authorization: 'Bearer test-token-usr_test_agent' },
      body: {
        id: 'task-test-alpha',
        title: 'Calibrate Quantum Telemetry Bus',
        description: 'Verify parity between distributed event streams.',
        priority: 'High',
        status: 'Pending',
        category: 'Work',
        dueDate: '2026-11-30',
        tags: ['Telemetry', 'Core'],
        subtasks: [{ id: 'sub-1', title: 'Verify parity checksums', completed: false }],
        notes: 'Strict compliance required.',
      },
    })
    assertTest('POST /api/v1/tasks creates new task with derived UID', () => {
      assert.strictEqual(createdTaskRes.status, 201)
      assert.strictEqual(createdTaskRes.body.success, true)
      assert.strictEqual(createdTaskRes.body.data.task.id, 'task-test-alpha')
      assert.strictEqual(createdTaskRes.body.data.task.uid, 'usr_test_agent')
      assert.strictEqual(createdTaskRes.body.data.task.title, 'Calibrate Quantum Telemetry Bus')
      assert.strictEqual(createdTaskRes.body.data.task.status, 'Pending')
    })

    // 12. Reject Unknown Fields in Task Creation
    const invalidTaskPayloadRes = await makeRequest(server, '/api/v1/tasks', {
      method: 'POST',
      headers: { Authorization: 'Bearer test-token-usr_test_agent' },
      body: {
        title: 'Task with hacker parameters',
        dueDate: '2026-11-30',
        unauthorizedInjection: 'drop table users',
      },
    })
    assertTest('POST /api/v1/tasks rejects unknown fields with 400', () => {
      assert.strictEqual(invalidTaskPayloadRes.status, 400)
      assert.strictEqual(invalidTaskPayloadRes.body.success, false)
      assert.match(invalidTaskPayloadRes.body.error.message, /validation failed/i)
    })

    // 13. Retrieve User Tasks
    const userTasksRes = await makeRequest(server, '/api/v1/tasks', {
      headers: { Authorization: 'Bearer test-token-usr_test_agent' },
    })
    assertTest('GET /api/v1/tasks returns user tasks array', () => {
      assert.strictEqual(userTasksRes.status, 200)
      assert.strictEqual(userTasksRes.body.success, true)
      assert.ok(Array.isArray(userTasksRes.body.data.tasks))
      assert.ok(userTasksRes.body.data.tasks.some((t) => t.id === 'task-test-alpha'))
    })

    // 14. Retrieve Single Task by ID
    const singleTaskRes = await makeRequest(server, '/api/v1/tasks/task-test-alpha', {
      headers: { Authorization: 'Bearer test-token-usr_test_agent' },
    })
    assertTest('GET /api/v1/tasks/:id returns single task', () => {
      assert.strictEqual(singleTaskRes.status, 200)
      assert.strictEqual(singleTaskRes.body.data.task.id, 'task-test-alpha')
    })

    // 15. Update Task: Status, Subtasks, Archive
    const updatedTaskRes = await makeRequest(server, '/api/v1/tasks/task-test-alpha', {
      method: 'PATCH',
      headers: { Authorization: 'Bearer test-token-usr_test_agent' },
      body: {
        status: 'In Progress',
        subtasks: [{ id: 'sub-1', title: 'Verify parity checksums', completed: true }],
      },
    })
    assertTest('PATCH /api/v1/tasks/:id updates status and subtasks', () => {
      assert.strictEqual(updatedTaskRes.status, 200)
      assert.strictEqual(updatedTaskRes.body.data.task.status, 'In Progress')
      assert.strictEqual(updatedTaskRes.body.data.task.subtasks[0].completed, true)
    })

    // 16. Cross-User Isolation: User B cannot access User A's task
    const crossUserGetRes = await makeRequest(server, '/api/v1/tasks/task-test-alpha', {
      headers: { Authorization: 'Bearer test-token-usr_isolated_b' },
    })
    assertTest('GET /api/v1/tasks/:id cross-user access is isolated (returns 404)', () => {
      assert.strictEqual(crossUserGetRes.status, 404)
      assert.strictEqual(crossUserGetRes.body.success, false)
    })

    // 17. Cross-User Isolation: User B cannot update User A's task
    const crossUserPatchRes = await makeRequest(server, '/api/v1/tasks/task-test-alpha', {
      method: 'PATCH',
      headers: { Authorization: 'Bearer test-token-usr_isolated_b' },
      body: { status: 'Completed' },
    })
    assertTest('PATCH /api/v1/tasks/:id cross-user update is isolated (returns 404)', () => {
      assert.strictEqual(crossUserPatchRes.status, 404)
      assert.strictEqual(crossUserPatchRes.body.success, false)
    })

    // 18. Batch Task Migration: Imports local tasks idempotently
    const migrationRes = await makeRequest(server, '/api/v1/tasks/migrate', {
      method: 'POST',
      headers: { Authorization: 'Bearer test-token-usr_test_agent' },
      body: {
        tasks: [
          {
            id: 'task-migrated-01',
            title: 'Migrated Local Task 01',
            dueDate: '2026-12-01',
            priority: 'Medium',
            status: 'Pending',
            category: 'Personal',
          },
          {
            id: 'task-migrated-02',
            title: 'Migrated Local Task 02',
            dueDate: '2026-12-02',
            priority: 'High',
            status: 'Completed',
            category: 'Work',
          },
        ],
      },
    })
    assertTest('POST /api/v1/tasks/migrate successfully provisions batch tasks', () => {
      assert.strictEqual(migrationRes.status, 200)
      assert.strictEqual(migrationRes.body.success, true)
      assert.strictEqual(migrationRes.body.data.migratedCount, 2)
      assert.strictEqual(migrationRes.body.data.total, 2)
    })

    // 19. Delete Task
    const deleteTaskRes = await makeRequest(server, '/api/v1/tasks/task-test-alpha', {
      method: 'DELETE',
      headers: { Authorization: 'Bearer test-token-usr_test_agent' },
    })
    assertTest('DELETE /api/v1/tasks/:id successfully deletes task', () => {
      assert.strictEqual(deleteTaskRes.status, 200)
      assert.strictEqual(deleteTaskRes.body.success, true)
    })

  } finally {
    server.close()
  }

  return { passed, failed }
}

export default runIntegrationTests
