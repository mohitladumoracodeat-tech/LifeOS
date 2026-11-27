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

const habitSchema = {
  body: z.object({
    id: z.string().optional(),
    title: z.string().min(2, 'Title must be at least 2 characters'),
    description: z.string().optional().default(''),
    category: z.string().default('Health'),
    frequency: z.string().default('Daily'),
    streak: z.number().optional().default(0),
    bestStreak: z.number().optional().default(0),
    completedToday: z.boolean().optional().default(false),
    color: z.string().optional().default('emerald'),
    icon: z.string().optional().default('Flame'),
    targetValue: z.number().optional().default(1),
    unit: z.string().optional().default('times'),
    currentValue: z.number().optional().default(0),
    history: z.record(z.any()).optional().default({}),
    notes: z.array(z.any()).default([]),
  }).strict('Unknown fields rejected.'),
}

const updateHabitSchema = {
  body: z.object({
    title: z.string().min(2).optional(),
    description: z.string().optional(),
    category: z.string().optional(),
    frequency: z.string().optional(),
    streak: z.number().optional(),
    bestStreak: z.number().optional(),
    completedToday: z.boolean().optional(),
    color: z.string().optional(),
    icon: z.string().optional(),
    targetValue: z.number().optional(),
    unit: z.string().optional(),
    currentValue: z.number().optional(),
    history: z.record(z.any()).optional(),
    notes: z.array(z.any()).optional(),
  }).strict('Unknown fields rejected.'),
}

router.use(authenticate)
router.get('/', getHabits)
router.post('/migrate', validateRequest({ body: z.object({ habits: z.array(z.any()) }).strict() }), migrateHabits)
router.get('/:id', getHabitById)
router.post('/', validateRequest(habitSchema), createHabit)
router.patch('/:id', validateRequest(updateHabitSchema), updateHabit)
router.delete('/:id', deleteHabit)

export default router
