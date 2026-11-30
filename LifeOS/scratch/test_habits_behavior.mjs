import assert from 'node:assert/strict'
import { z } from 'zod'

// 1. Test Backend Schemas (matching backend/src/routes/habit.routes.js exactly)
const habitBodySchema = z
  .object({
    id: z.string().optional(),
    name: z.string().min(2, 'Name must be at least 2 characters').optional(),
    title: z.string().min(2, 'Title must be at least 2 characters').optional(),
    description: z.string().optional().default(''),
    category: z.string().default('Health'),
    frequency: z.string().default('Daily'),
    frequencyType: z.string().optional().default('Daily'),
    customDays: z.array(z.number()).optional().default([1, 2, 3, 4, 5, 6, 7]),
    streak: z.number().optional().default(0),
    bestStreak: z.number().optional().default(0),
    longestStreak: z.number().optional().default(0),
    completedToday: z.boolean().optional().default(false),
    color: z.string().optional().default('amber'),
    icon: z.string().optional().default('Flame'),
    target: z.string().optional().default(''),
    targetValue: z.number().optional().default(1),
    unit: z.string().optional().default('times'),
    currentValue: z.number().optional().default(0),
    currentValueToday: z.number().optional().default(0),
    isPaused: z.boolean().optional().default(false),
    isArchived: z.boolean().optional().default(false),
    history: z.record(z.any()).optional().default({}),
    notes: z.array(z.any()).default([]),
    createdAt: z.string().optional(),
    updatedAt: z.string().optional(),
  })
  .strict('Unknown fields rejected.')
  .refine((data) => Boolean(data.name || data.title), {
    message: 'Habit name or title must be provided with at least 2 characters.',
    path: ['name'],
  })

const updateHabitSchema = z
  .object({
    name: z.string().min(2).optional(),
    title: z.string().min(2).optional(),
    description: z.string().optional(),
    category: z.string().optional(),
    frequency: z.string().optional(),
    frequencyType: z.string().optional(),
    customDays: z.array(z.number()).optional(),
    streak: z.number().optional(),
    bestStreak: z.number().optional(),
    longestStreak: z.number().optional(),
    completedToday: z.boolean().optional(),
    color: z.string().optional(),
    icon: z.string().optional(),
    target: z.string().optional(),
    targetValue: z.number().optional(),
    unit: z.string().optional(),
    currentValue: z.number().optional(),
    currentValueToday: z.number().optional(),
    isPaused: z.boolean().optional(),
    isArchived: z.boolean().optional(),
    history: z.record(z.any()).optional(),
    notes: z.array(z.any()).optional(),
    createdAt: z.string().optional(),
    updatedAt: z.string().optional(),
  })
  .strict('Unknown fields rejected.')

// 2. Test Frontend Habit Normalizer (mirrored from src/services/habitService.js)
function normalizeHabit(habit) {
  if (!habit) return null
  const canonicalName = habit.name || habit.title || 'Untitled Habit'
  const targetVal = Number(habit.targetValue) || 1
  const unit = habit.unit || 'times'
  const canonicalTarget = habit.target || `${targetVal} ${unit}`
  const canonicalStreak = Number(habit.streak) || 0
  const canonicalLongest = Number(habit.longestStreak ?? habit.bestStreak ?? canonicalStreak)
  const canonicalCurrentVal = Number(habit.currentValueToday ?? habit.currentValue ?? (habit.completedToday ? targetVal : 0))

  return {
    ...habit,
    name: canonicalName,
    title: canonicalName,
    targetValue: targetVal,
    unit,
    target: canonicalTarget,
    streak: canonicalStreak,
    longestStreak: canonicalLongest,
    bestStreak: canonicalLongest,
    currentValueToday: canonicalCurrentVal,
    currentValue: canonicalCurrentVal,
    isPaused: Boolean(habit.isPaused),
    isArchived: Boolean(habit.isArchived),
    category: habit.category || 'Productivity',
    frequency: habit.frequency || 'Daily',
    history: habit.history || {},
    notes: Array.isArray(habit.notes) ? habit.notes : [],
  }
}

// 3. Test FilterHabits with Archived (mirrored from src/modules/habits/habitUtils.js)
function filterHabits(habits, { search = '', category = 'All', frequency = 'All', status = 'All', archived = 'Active' }) {
  return (habits || []).filter((h) => {
    // 1. Archive filter
    if (archived === 'Active' && h.isArchived) return false
    if (archived === 'Archived' && !h.isArchived) return false

    // 2. Search query
    if (search.trim()) {
      const q = search.toLowerCase()
      const name = (h.name || h.title || '').toLowerCase()
      const desc = (h.description || '').toLowerCase()
      const cat = (h.category || '').toLowerCase()
      if (!name.includes(q) && !desc.includes(q) && !cat.includes(q)) return false
    }

    // 3. Category
    if (category !== 'All' && h.category !== category) return false

    // 4. Frequency
    if (frequency !== 'All' && h.frequency !== frequency) return false

    // 5. Status
    if (status === 'Active' && (h.isPaused || h.isArchived)) return false
    if (status === 'Paused' && !h.isPaused) return false
    if (status === 'Completed Today' && !h.completedToday) return false
    if (status === 'Pending Today' && (h.completedToday || h.isPaused)) return false

    return true
  })
}

// 4. Test CalculateStats with Archived exclusion (mirrored from src/services/habitService.js)
function calculateStats(habits) {
  const activeHabits = (habits || []).filter((h) => !h.isArchived)
  const archivedHabits = (habits || []).filter((h) => h.isArchived)
  const total = activeHabits.length
  const completedToday = activeHabits.filter((h) => h.completedToday).length
  const activeStreak = activeHabits.reduce((max, h) => Math.max(max, h.streak || 0), 0)
  const longestStreak = activeHabits.reduce(
    (max, h) => Math.max(max, h.longestStreak || h.bestStreak || h.streak || 0),
    0
  )
  const completionRate = total > 0 ? Math.round((completedToday / total) * 100) : 0

  return {
    total,
    active: total,
    completedToday,
    activeStreak,
    longestStreak,
    completionRate,
    archived: archivedHabits.length,
  }
}

// 5. Test Streak Continuity & Breaks (mirrored from src/services/habitService.js)
function calculateStreak(history, frequency, customDays) {
  if (!history || Object.keys(history).length === 0) return 0

  const getLocalDateString = (d) => {
    const year = d.getFullYear()
    const month = String(d.getMonth() + 1).padStart(2, '0')
    const day = String(d.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
  }

  const today = new Date()
  let current = new Date(today)
  const todayStr = getLocalDateString(today)

  // If today isn't logged yet, streak can continue from yesterday
  if (!history[todayStr]?.completed) {
    current.setDate(current.getDate() - 1)
  }

  let streak = 0
  const maxLookback = 365

  for (let i = 0; i < maxLookback; i++) {
    const dateStr = getLocalDateString(current)
    const dayOfWeek = current.getDay() === 0 ? 7 : current.getDay() // 1=Mon, 7=Sun

    if (frequency === 'Custom' && Array.isArray(customDays) && customDays.length > 0) {
      if (!customDays.includes(dayOfWeek)) {
        current.setDate(current.getDate() - 1)
        continue
      }
    }

    if (history[dateStr]?.completed) {
      streak++
      current.setDate(current.getDate() - 1)
    } else {
      break
    }
  }

  return streak
}

console.log('--- STARTING HABIT BEHAVIORAL VERIFICATION ---')

// TEST 1: Symmetrical Name/Title Normalization
console.log('Test 1: Symmetrical Name/Title Normalization...')
const habitFromName = normalizeHabit({ name: 'Morning Meditation', targetValue: 10, unit: 'mins' })
assert.equal(habitFromName.name, 'Morning Meditation')
assert.equal(habitFromName.title, 'Morning Meditation')
assert.equal(habitFromName.target, '10 mins')

const habitFromTitle = normalizeHabit({ title: 'Evening Reading', targetValue: 20, unit: 'pages' })
assert.equal(habitFromTitle.name, 'Evening Reading')
assert.equal(habitFromTitle.title, 'Evening Reading')
assert.equal(habitFromTitle.target, '20 pages')
console.log('  ✓ Pass: Normalizes symmetrically between name and title')

// TEST 2: Backend Zod Schema Acceptance
console.log('Test 2: Backend Zod Schema Acceptance...')
const payloadWithFrontendFields = {
  name: 'Hydration Tracker',
  target: '8 glasses',
  targetValue: 8,
  unit: 'glasses',
  customDays: [1, 2, 3, 4, 5],
  frequency: 'Custom',
  isPaused: false,
  isArchived: false,
  currentValueToday: 4,
  longestStreak: 12,
}
const parsedBackend = habitBodySchema.parse(payloadWithFrontendFields)
assert.equal(parsedBackend.name, 'Hydration Tracker')
assert.equal(parsedBackend.customDays.length, 5)

const partialUpdate = updateHabitSchema.parse({
  name: 'Updated Hydration',
  isArchived: true,
  currentValueToday: 8,
})
assert.equal(partialUpdate.isArchived, true)
console.log('  ✓ Pass: Backend schemas accept full frontend payload without strict field rejection')

// TEST 3: Archiving and Restoring behavior
console.log('Test 3: Archiving and Restoring behavior...')
const habitsList = [
  normalizeHabit({ id: '1', name: 'Workout', isArchived: false, completedToday: true, streak: 5 }),
  normalizeHabit({ id: '2', name: 'Read', isArchived: false, completedToday: false, streak: 3 }),
  normalizeHabit({ id: '3', name: 'Journal', isArchived: true, completedToday: true, streak: 10, history: { '2026-11-27': { completed: true, value: 1 } } }),
]

const activeOnly = filterHabits(habitsList, { archived: 'Active' })
assert.equal(activeOnly.length, 2)
assert.equal(activeOnly.find((h) => h.id === '3'), undefined)

const archivedOnly = filterHabits(habitsList, { archived: 'Archived' })
assert.equal(archivedOnly.length, 1)
assert.equal(archivedOnly[0].id, '3')
// Ensure history and streaks remain completely intact
assert.equal(archivedOnly[0].streak, 10)
assert.equal(archivedOnly[0].history['2026-11-27'].completed, true)

const allHabits = filterHabits(habitsList, { archived: 'All' })
assert.equal(allHabits.length, 3)

const stats = calculateStats(habitsList)
assert.equal(stats.total, 2, 'Archived habits must not be in active total')
assert.equal(stats.active, 2)
assert.equal(stats.archived, 1)
assert.equal(stats.completedToday, 1)
assert.equal(stats.activeStreak, 5)
console.log('  ✓ Pass: Archiving preserves history/streaks and cleanly filters from active statistics')

// TEST 4: Streak continuity & breaks
console.log('Test 4: Streak continuity & breaks...')
const d0 = new Date()
const d1 = new Date(d0); d1.setDate(d1.getDate() - 1)
const d2 = new Date(d0); d2.setDate(d2.getDate() - 2)
const d3 = new Date(d0); d3.setDate(d3.getDate() - 3)

const fmt = (d) => {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const dt = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${dt}`
}

const consecutiveHistory = {
  [fmt(d0)]: { completed: true, value: 1 },
  [fmt(d1)]: { completed: true, value: 1 },
  [fmt(d2)]: { completed: true, value: 1 },
}
assert.equal(calculateStreak(consecutiveHistory, 'Daily'), 3)

const brokenHistory = {
  [fmt(d0)]: { completed: true, value: 1 },
  // d1 missing
  [fmt(d2)]: { completed: true, value: 1 },
  [fmt(d3)]: { completed: true, value: 1 },
}
assert.equal(calculateStreak(brokenHistory, 'Daily'), 1, 'Missing yesterday must break streak')
console.log('  ✓ Pass: Streak calculation correctly tracks consecutive days and resets on breaks')

console.log('--- ALL HABIT BEHAVIORAL VERIFICATION TESTS PASSED ---')
