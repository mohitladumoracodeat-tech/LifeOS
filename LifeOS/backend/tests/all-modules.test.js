import assert from 'node:assert'
import http from 'node:http'
import { app } from '../src/app.js'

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

async function runModulesAudit() {
  console.log('🧪 LIFEOS ALL MODULES FULL INTEGRATION AUDIT')
  const server = http.createServer(app)
  await new Promise((resolve) => server.listen(0, resolve))

  try {
    const headers = { Authorization: 'Bearer test-token-usr_full_audit' }

    // 1. Goals
    console.log('  Testing /api/v1/goals...')
    const goalRes = await makeRequest(server, '/api/v1/goals', {
      method: 'POST',
      headers,
      body: {
        title: 'Audit Horizon Objective',
        category: 'Career',
        progress: 50,
        targetDate: '2026-12-31',
      },
    })
    assert.strictEqual(goalRes.status, 201)
    assert.strictEqual(goalRes.body.data.goal.title, 'Audit Horizon Objective')

    const goalsList = await makeRequest(server, '/api/v1/goals', { headers })
    assert.strictEqual(goalsList.status, 200)
    assert(goalsList.body.data.goals.length >= 1)

    // 2. Events
    console.log('  Testing /api/v1/events...')
    const eventRes = await makeRequest(server, '/api/v1/events', {
      method: 'POST',
      headers,
      body: {
        title: 'Full Audit Sprint Session',
        time: '11:00 AM',
        type: 'Work',
      },
    })
    assert.strictEqual(eventRes.status, 201)
    assert.strictEqual(eventRes.body.data.event.title, 'Full Audit Sprint Session')

    // 3. Notes
    console.log('  Testing /api/v1/notes...')
    const noteRes = await makeRequest(server, '/api/v1/notes', {
      method: 'POST',
      headers,
      body: {
        title: 'Architecture Note',
        content: 'Decentralized state with cloud sync.',
        category: 'Engineering',
      },
    })
    assert.strictEqual(noteRes.status, 201)

    // 4. Journal
    console.log('  Testing /api/v1/journal...')
    const jnRes = await makeRequest(server, '/api/v1/journal', {
      method: 'POST',
      headers,
      body: {
        title: 'Evening Reflection',
        mood: 'Focused',
        energy: 9,
        reflection: 'Shipped all LifeOS features.',
      },
    })
    assert.strictEqual(jnRes.status, 201)

    // 5. Finance
    console.log('  Testing /api/v1/finance...')
    const txRes = await makeRequest(server, '/api/v1/finance/transactions', {
      method: 'POST',
      headers,
      body: {
        title: 'SaaS Retainer',
        amount: 4500,
        type: 'income',
        category: 'Engineering',
      },
    })
    assert.strictEqual(txRes.status, 201)

    const sumRes = await makeRequest(server, '/api/v1/finance/summary', { headers })
    assert.strictEqual(sumRes.status, 200)
    assert(sumRes.body.data.summary.totalIncome >= 4500)

    // 6. Focus
    console.log('  Testing /api/v1/focus...')
    const focRes = await makeRequest(server, '/api/v1/focus', {
      method: 'POST',
      headers,
      body: { duration: 25, mode: 'Pomodoro' },
    })
    assert.strictEqual(focRes.status, 201)

    // 7. Health
    console.log('  Testing /api/v1/health-telemetry...')
    const hlthRes = await makeRequest(server, '/api/v1/health-telemetry', {
      method: 'POST',
      headers,
      body: { waterGlasses: 8, sleepHours: 8 },
    })
    assert.strictEqual(hlthRes.status, 200)

    // 8. Shopping
    console.log('  Testing /api/v1/shopping...')
    const shpRes = await makeRequest(server, '/api/v1/shopping', {
      method: 'POST',
      headers,
      body: { name: 'Electrolyte Powder', quantity: 2 },
    })
    assert.strictEqual(shpRes.status, 201)

    // 9. Reminders
    console.log('  Testing /api/v1/reminders...')
    const remRes = await makeRequest(server, '/api/v1/reminders', {
      method: 'POST',
      headers,
      body: { title: 'System Heartbeat Check', dueTime: '06:00 PM' },
    })
    assert.strictEqual(remRes.status, 201)

    // 10. AI Query
    console.log('  Testing /api/v1/ai/query...')
    const aiRes = await makeRequest(server, '/api/v1/ai/query', {
      method: 'POST',
      headers,
      body: { prompt: 'Give me an executive summary' },
    })
    assert.strictEqual(aiRes.status, 200)
    assert(aiRes.body.data.reply.length > 0)

    console.log('\n✅ ALL 10 MODULES ENDPOINTS VERIFIED & FUNCTIONING AT 100% SUCCESS!')
  } finally {
    server.close()
  }
}

runModulesAudit().catch((err) => {
  console.error('❌ Audit failure:', err)
  process.exit(1)
})
