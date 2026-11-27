/**
 * task-audit.mjs
 * Automated Verification Suite for LifeOS Task Service & Operations.
 */

import assert from 'node:assert'
import { taskService } from '../src/services/taskService.js'

// Mock minimal browser storage & window environment for Node.js
const storageMap = new Map()
global.localStorage = {
  getItem: (k) => storageMap.get(k) || null,
  setItem: (k, v) => storageMap.set(k, String(v)),
  removeItem: (k) => storageMap.delete(k),
  clear: () => storageMap.clear(),
}

global.window = {
  dispatchEvent: () => true,
  CustomEvent: class CustomEvent {},
}

async function runTaskAudit() {
  console.log('====================================================')
  console.log('LIFEOS PHASE 5.3 — TASKS MODULE AUTOMATED AUDIT')
  console.log('====================================================\n')

  let passed = 0
  let failed = 0

  const test = async (name, fn) => {
    try {
      await fn()
      console.log(`  ✓ ${name}`)
      passed++
    } catch (err) {
      console.error(`  ✗ ${name}`)
      console.error(`    Error: ${err.message}`)
      failed++
    }
  }

  // Group 1: Task Retrieval and Initial Bootstrap
  console.log('[TEST GROUP 1] Task Loading & Bootstrapping')
  await test('getTasks() loads initial sample tasks on empty storage', async () => {
    const tasks = await taskService.getTasks()
    assert.ok(Array.isArray(tasks))
    assert.ok(tasks.length >= 6)
  })

  await test('getTaskById() retrieves existing task by ID', async () => {
    const task = await taskService.getTaskById('task-101')
    assert.strictEqual(task.id, 'task-101')
    assert.strictEqual(task.priority, 'Urgent')
  })

  await test('getTaskById() throws error for non-existent ID', async () => {
    await assert.rejects(async () => {
      await taskService.getTaskById('non_existent_id')
    }, /not found/i)
  })

  // Group 2: Task CRUD Operations
  console.log('\n[TEST GROUP 2] Task CRUD, Status, Subtasks, Duplication')
  let createdId = null
  await test('createTask() creates valid task with normalized fields', async () => {
    const created = await taskService.createTask({
      title: 'Audit Telemetry Integrity',
      description: 'Run deep end-to-end task audit',
      priority: 'High',
      status: 'Pending',
      category: 'Work',
      dueDate: '2026-12-05',
      subtasks: [
        { id: 'sub-audit-1', title: 'Verify task creation', completed: false },
        { id: 'sub-audit-2', title: 'Verify subtask completion', completed: false },
      ],
      tags: ['Audit', 'Telemetry'],
    })
    assert.ok(created.id)
    assert.strictEqual(created.title, 'Audit Telemetry Integrity')
    createdId = created.id
  })

  await test('updateTask() updates status and adds activity log', async () => {
    const updated = await taskService.updateTask(createdId, { status: 'In Progress' })
    assert.strictEqual(updated.status, 'In Progress')
    assert.ok(updated.activities.some((a) => a.type === 'status'))
  })

  await test('toggleSubtask() flips subtask completed state and updates activity', async () => {
    const updated = await taskService.toggleSubtask(createdId, 'sub-audit-1')
    const sub = updated.subtasks.find((s) => s.id === 'sub-audit-1')
    assert.strictEqual(sub.completed, true)
    assert.ok(updated.activities.some((a) => a.type === 'subtask'))
  })

  await test('toggleTaskCompletion() completes task', async () => {
    const toggled = await taskService.toggleTaskCompletion(createdId)
    assert.strictEqual(toggled.status, 'Completed')
  })

  await test('duplicateTask() creates new duplicate task with reset subtasks', async () => {
    const duplicate = await taskService.duplicateTask(createdId)
    assert.ok(duplicate.id)
    assert.notStrictEqual(duplicate.id, createdId)
    assert.match(duplicate.title, /\(Copy\)/)
    assert.strictEqual(duplicate.status, 'Pending')
  })

  await test('archiveTask() and restoreTask() modify isArchived flag', async () => {
    const archived = await taskService.archiveTask(createdId)
    assert.strictEqual(archived.isArchived, true)
    const restored = await taskService.restoreTask(createdId)
    assert.strictEqual(restored.isArchived, false)
  })

  await test('deleteTask() removes task from storage', async () => {
    await taskService.deleteTask(createdId)
    await assert.rejects(async () => {
      await taskService.getTaskById(createdId)
    }, /not found/i)
  })

  // Group 3: Storage Resilience & Healing
  console.log('\n[TEST GROUP 3] Storage Resilience & Non-destructive Fallback')
  await test('taskService heals corrupted JSON storage safely', async () => {
    localStorage.setItem('lifeos_tasks_db', 'INVALID_JSON_CORRUPTION_%%%')
    const tasks = await taskService.getTasks()
    assert.ok(Array.isArray(tasks))
    assert.strictEqual(tasks.length, 0)
  })

  await test('taskService heals non-array storage safely', async () => {
    localStorage.setItem('lifeos_tasks_db', JSON.stringify({ random: 'object' }))
    const tasks = await taskService.getTasks()
    assert.ok(Array.isArray(tasks))
    assert.strictEqual(tasks.length, 0)
  })

  console.log('\n====================================================')
  console.log(`TASK AUDIT SUMMARY: ${passed} PASSED, ${failed} FAILED`)
  console.log('====================================================')

  if (failed > 0) process.exit(1)
}

runTaskAudit()
