import { Router } from 'express'
import { z } from 'zod'
import {
  getRoutines,
  getRoutineById,
  createRoutine,
  updateRoutine,
  deleteRoutine,
  migrateRoutines,
} from '../controllers/routine.controller.js'
import { authenticate } from '../middleware/authenticate.js'
import { validateRequest } from '../middleware/validateRequest.js'

const router = Router()

const routineSchema = {
  body: z.object({
    id: z.string().optional(),
    name: z.string().min(2, 'Name must be at least 2 characters'),
    description: z.string().optional().default(''),
    scheduledTime: z.string().optional().default(''),
    duration: z.string().optional().default(''),
    durationMinutes: z.number().optional().default(30),
    period: z.string().default('Morning'),
    frequency: z.string().optional().default('Daily'),
    daysOfWeek: z.array(z.string()).optional().default([]),
    category: z.string().default('Circadian'),
    color: z.string().optional().default('sage'),
    icon: z.string().optional().default('Sun'),
    totalSteps: z.number().optional().default(0),
    completedSteps: z.number().optional().default(0),
    status: z.string().default('Pending'),
    startDate: z.string().optional().default(''),
    endDate: z.string().optional().default(''),
    lastExecutedAt: z.string().optional().default(''),
    streak: z.number().optional().default(0),
    steps: z.array(z.any()).default([]),
    executionHistory: z.array(z.any()).default([]),
  }).strict('Unknown fields rejected.'),
}

const updateRoutineSchema = {
  body: z.object({
    name: z.string().min(2).optional(),
    description: z.string().optional(),
    scheduledTime: z.string().optional(),
    duration: z.string().optional(),
    durationMinutes: z.number().optional(),
    period: z.string().optional(),
    frequency: z.string().optional(),
    daysOfWeek: z.array(z.string()).optional(),
    category: z.string().optional(),
    color: z.string().optional(),
    icon: z.string().optional(),
    totalSteps: z.number().optional(),
    completedSteps: z.number().optional(),
    status: z.string().optional(),
    startDate: z.string().optional(),
    endDate: z.string().optional(),
    lastExecutedAt: z.string().optional(),
    streak: z.number().optional(),
    steps: z.array(z.any()).optional(),
    executionHistory: z.array(z.any()).optional(),
  }).strict('Unknown fields rejected.'),
}

router.use(authenticate)
router.get('/', getRoutines)
router.post('/migrate', validateRequest({ body: z.object({ routines: z.array(z.any()) }).strict() }), migrateRoutines)
router.get('/:id', getRoutineById)
router.post('/', validateRequest(routineSchema), createRoutine)
router.patch('/:id', validateRequest(updateRoutineSchema), updateRoutine)
router.delete('/:id', deleteRoutine)

export default router
