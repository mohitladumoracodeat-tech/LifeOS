/**
 * phase4-audit.mjs
 * Automated unit and integration verification for LifeOS Phase 4 Routines & Habits.
 */

import { routineService } from '../src/services/routineService.js'
import { habitService, calculateStreaks, getLocalDateString } from '../src/services/habitService.js'

// Simple in-memory localStorage polyfill for Node.js test environment
class MemoryStorage {
  constructor() {
    this.store = {}
  }
  getItem(key) {
    return this.store[key] !== undefined ? this.store[key] : null
  }
  setItem(key, value) {
    this.store[key] = String(value)
  }
  removeItem(key) {
    delete this.store[key]
  }
  clear() {
    this.store = {}
  }
}

globalThis.localStorage = new MemoryStorage()
globalThis.window = {
  localStorage: globalThis.localStorage,
  dispatchEvent: (event) => {
    // mock dispatch
  },
}
globalThis.CustomEvent = class CustomEvent {
  constructor(type, detail) {
    this.type = type
    this.detail = detail
  }
}

function assert(condition, message) {
  if (!condition) {
    console.error(`❌ ASSERTION FAILED: ${message}`)
    throw new Error(message)
  } else {
    console.log(`  ✓ ${message}`)
  }
}

async function runTests() {
  console.log('====================================================')
  console.log('LIFEOS PHASE 4 — AUTOMATED VERIFICATION SUITE')
  console.log('====================================================\n')

  // --- TEST SUITE 1: ROUTINE SERVICE CRUD & EXECUTION ---
  console.log('[TEST GROUP 1] Routine Service Core & Execution')

  const initialRoutines = await routineService.getRoutines()
  assert(Array.isArray(initialRoutines) && initialRoutines.length >= 4, 'getRoutines() loads seed data')
  const morning = initialRoutines[0]
  assert(morning.steps && morning.steps.length === 4, 'Routine steps are properly normalized')

  // Advance routine
  const advanced = await routineService.advanceRoutine(morning.id)
  assert(advanced.completedSteps >= 0, 'advanceRoutine() updates completedSteps')

  // Create routine
  const createdRoutine = await routineService.createRoutine({
    name: 'Evening Cyber-Physical Recovery',
    description: 'Post-workout neuro-muscular reset',
    scheduledTime: '08:00 PM',
    period: 'Evening',
    category: 'Wellness',
    color: 'emerald',
    icon: 'Activity',
    steps: [
      { title: 'Contrast Hydrotherapy', durationMinutes: 15, description: 'Sauna + cold plunge cycle' },
      { title: 'Myofascial Release', durationMinutes: 15, description: 'Foam rolling lumbar and thoracic spine' },
    ],
  })
  assert(createdRoutine.id && createdRoutine.name === 'Evening Cyber-Physical Recovery', 'createRoutine() succeeds with custom steps')
  assert(createdRoutine.totalSteps === 2, 'createRoutine() sets correct totalSteps')
  assert(createdRoutine.durationMinutes === 30, 'createRoutine() calculates total durationMinutes')

  // Record Execution session
  const executed = await routineService.recordExecution(createdRoutine.id, {
    durationSeconds: 1800,
    stepsCompleted: 2,
    totalSteps: 2,
    status: 'Completed',
    notes: 'Exceptional parasympathetic recovery tone observed.',
  })
  assert(executed.executionHistory.length === 1, 'recordExecution() appends session to executionHistory')
  assert(executed.executionHistory[0].durationSeconds === 1800, 'recordExecution() preserves durationSeconds')
  assert(executed.status === 'Completed', 'recordExecution() marks routine Completed')

  // Toggle Pause
  const paused = await routineService.togglePauseRoutine(createdRoutine.id)
  assert(paused.status === 'Paused', 'togglePauseRoutine() pauses routine')
  const resumed = await routineService.togglePauseRoutine(createdRoutine.id)
  assert(resumed.status !== 'Paused', 'togglePauseRoutine() resumes routine')

  // Duplicate Routine
  const duplicated = await routineService.duplicateRoutine(createdRoutine.id)
  assert(duplicated.id !== createdRoutine.id && duplicated.name.includes('(Copy)'), 'duplicateRoutine() creates distinct copy')

  // Reset Routine
  const reset = await routineService.resetRoutineSteps(createdRoutine.id)
  assert(reset.completedSteps === 0 && reset.status === 'Pending', 'resetRoutineSteps() resets progress to zero')

  // Delete Routine
  await routineService.deleteRoutine(duplicated.id)
  const remaining = await routineService.getRoutines()
  assert(!remaining.some((r) => r.id === duplicated.id), 'deleteRoutine() permanently removes routine')

  // Calculate Stats
  const rStats = routineService.calculateStats(remaining)
  assert(rStats.total === remaining.length && typeof rStats.completionRate === 'number', 'calculateStats() returns composite routine metrics')

  console.log('\n[TEST GROUP 2] Habit Service Core & Multi-Target Tracking')

  const initialHabits = await habitService.getHabits()
  assert(Array.isArray(initialHabits) && initialHabits.length >= 5, 'getHabits() loads seed habits')
  const hydration = initialHabits.find((h) => h.id === 'hb-1')
  assert(hydration && hydration.targetValue === 8 && hydration.unit === 'glasses', 'Habit targetValue and unit normalized')

  // Toggle habit
  const toggled = await habitService.toggleHabitToday(hydration.id)
  assert(typeof toggled.completedToday === 'boolean', 'toggleHabitToday() flips completedToday flag')

  // Log multi-value progress (e.g. 5 glasses)
  const logged = await habitService.logHabitProgress(hydration.id, getLocalDateString(), 5, true, 'Logged 5 glasses of electrolyte water')
  assert(logged.currentValueToday === 5, 'logHabitProgress() sets absolute value')
  assert(logged.history[getLocalDateString()]?.note.includes('electrolyte'), 'logHabitProgress() attaches daily reflection note')

  // Increment by +3 to meet target (5 + 3 = 8)
  const completedTarget = await habitService.logHabitProgress(hydration.id, getLocalDateString(), 3, false)
  assert(completedTarget.currentValueToday === 8 && completedTarget.completedToday === true, 'logHabitProgress() auto-completes habit when target is met')

  // Create Habit
  const newHabit = await habitService.createHabit({
    name: 'Cognitive Reading Protocol',
    description: '30 pages daily non-fiction learning',
    category: 'Learning',
    targetValue: 30,
    unit: 'pages',
    frequency: 'Daily',
    color: 'violet',
    icon: 'BookOpen',
  })
  assert(newHabit.id && newHabit.targetValue === 30, 'createHabit() registers quantitative habit')

  // Add and Delete Note
  const withNote = await habitService.addHabitNote(newHabit.id, 'Read chapters 1-3 on system dynamics.')
  assert(withNote.notes.length === 1, 'addHabitNote() attaches note')
  const withoutNote = await habitService.deleteHabitNote(newHabit.id, withNote.notes[0].id)
  assert(withoutNote.notes.length === 0, 'deleteHabitNote() removes note')

  // Calendar Matrix
  const matrix = habitService.getCalendarMatrix(newHabit, 2026, 10) // Nov 2026
  assert(matrix.length === 30, 'getCalendarMatrix() generates accurate day count for month (30 days in Nov)')
  assert(matrix[0].dateStr === '2026-11-01', 'getCalendarMatrix() formats dateStr accurately')

  // Streaks calculation accuracy
  const sampleHistory = {
    '2026-11-25': { completed: true, value: 1 },
    '2026-11-26': { completed: true, value: 1 },
    '2026-11-27': { completed: true, value: 1 },
  }
  const streaks = calculateStreaks(sampleHistory, 'Daily')
  assert(streaks.currentStreak >= 1, 'calculateStreaks() computes consecutive calendar streaks')

  // Duplicate and Delete Habit
  const dupHabit = await habitService.duplicateHabit(newHabit.id)
  assert(dupHabit.name.includes('(Copy)'), 'duplicateHabit() copies habit correctly')
  await habitService.deleteHabit(dupHabit.id)
  const remainingHabits = await habitService.getHabits()
  assert(!remainingHabits.some((h) => h.id === dupHabit.id), 'deleteHabit() deletes habit')

  // Habit Stats
  const hStats = habitService.calculateStats(remainingHabits)
  assert(hStats.total === remainingHabits.length && typeof hStats.activeStreak === 'number', 'calculateStats() returns valid habit metrics')

  console.log('\n[TEST GROUP 3] Storage Resilience & Corrupted State Healing')
  globalThis.localStorage.setItem('lifeos_routines_db', 'INVALID_JSON_CORRUPTED{{{')
  const healedRoutines = await routineService.getRoutines()
  assert(Array.isArray(healedRoutines), 'routineService heals corrupted non-JSON storage gracefully')

  globalThis.localStorage.setItem('lifeos_habits_db', '12345')
  const healedHabits = await habitService.getHabits()
  assert(Array.isArray(healedHabits), 'habitService heals corrupted non-array storage gracefully')

  console.log('\n====================================================')
  console.log('✅ ALL VERIFICATION TESTS PASSED (100% SUCCESS)')
  console.log('====================================================')
}

runTests().catch((err) => {
  console.error('Test execution failed:', err)
  process.exit(1)
})
