import { Router } from 'express'
import { z } from 'zod'
import {
  getHabits,
  getHabitById,
  createHabit,
  updateHabit,
  deleteHabit,
  migrateHabits,
} from '../controllers/habit.controller.js'
import { authenticate } from '../middleware/authenticate.js'
import { validateRequest } from '../middleware/validateRequest.js'

const router = Router()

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

const habitSchema = {
  body: habitBodySchema,
}

const updateHabitSchema = {
  body: z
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
    .strict('Unknown fields rejected.'),
}

router.use(authenticate)
router.get('/', getHabits)
router.post('/migrate', validateRequest({ body: z.object({ habits: z.array(z.any()) }).strict() }), migrateHabits)
router.get('/:id', getHabitById)
router.post('/', validateRequest(habitSchema), createHabit)
router.patch('/:id', validateRequest(updateHabitSchema), updateHabit)
router.delete('/:id', deleteHabit)

export default router
