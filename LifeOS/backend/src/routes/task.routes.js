import { Router } from 'express'
import { z } from 'zod'
import {
  getTasks,
  getTaskById,
  createTask,
  updateTask,
  deleteTask,
  migrateTasks,
} from '../controllers/task.controller.js'
import { authenticate } from '../middleware/authenticate.js'
import { validateRequest } from '../middleware/validateRequest.js'

const router = Router()

const subtaskSchema = z.object({
  id: z.string().optional(),
  title: z.string().min(1, 'Subtask title cannot be empty'),
  completed: z.boolean().default(false),
})

const createTaskSchema = {
  body: z
    .object({
      id: z.string().optional(),
      title: z
        .string()
        .min(2, 'Task title must be at least 2 characters')
        .max(120, 'Title cannot exceed 120 characters'),
      description: z.string().max(500, 'Description cannot exceed 500 characters').optional().default(''),
      priority: z.enum(['Urgent', 'High', 'Medium', 'Low']).default('Medium'),
      status: z.enum(['Pending', 'In Progress', 'Completed', 'Cancelled']).default('Pending'),
      category: z.enum(['Work', 'Personal', 'Health', 'Finance', 'Learning', 'System']).default('Work'),
      startDate: z.string().optional().default(''),
      dueDate: z.string().min(1, 'Due date is required'),
      startTime: z.string().optional().default(''),
      endTime: z.string().optional().default(''),
      tags: z.array(z.string()).default([]),
      subtasks: z.array(subtaskSchema).default([]),
      recurrence: z.enum(['None', 'Daily', 'Weekly', 'Monthly', 'Custom']).default('None'),
      reminder: z.enum(['None', '15m Before', '1h Before', '1d Before', 'At Event Time']).default('None'),
      notes: z.string().max(2000, 'Notes cannot exceed 2000 characters').optional().default(''),
      isArchived: z.boolean().default(false),
      activities: z.array(z.any()).optional(),
    })
    .strict('Unknown fields are not permitted in task creation.'),
}

const updateTaskSchema = {
  body: z
    .object({
      title: z
        .string()
        .min(2, 'Task title must be at least 2 characters')
        .max(120, 'Title cannot exceed 120 characters')
        .optional(),
      description: z.string().max(500, 'Description cannot exceed 500 characters').optional(),
      priority: z.enum(['Urgent', 'High', 'Medium', 'Low']).optional(),
      status: z.enum(['Pending', 'In Progress', 'Completed', 'Cancelled']).optional(),
      category: z.enum(['Work', 'Personal', 'Health', 'Finance', 'Learning', 'System']).optional(),
      startDate: z.string().optional(),
      dueDate: z.string().optional(),
      startTime: z.string().optional(),
      endTime: z.string().optional(),
      tags: z.array(z.string()).optional(),
      subtasks: z.array(subtaskSchema).optional(),
      recurrence: z.enum(['None', 'Daily', 'Weekly', 'Monthly', 'Custom']).optional(),
      reminder: z.enum(['None', '15m Before', '1h Before', '1d Before', 'At Event Time']).optional(),
      notes: z.string().max(2000, 'Notes cannot exceed 2000 characters').optional(),
      isArchived: z.boolean().optional(),
      activities: z.array(z.any()).optional(),
    })
    .strict('Unknown fields are not permitted in task updates.'),
}

const migrateTasksSchema = {
  body: z
    .object({
      tasks: z.array(z.any()),
    })
    .strict('Unknown fields are not permitted in task migration.'),
}

router.use(authenticate)

router.get('/', getTasks)
router.post('/migrate', validateRequest(migrateTasksSchema), migrateTasks)
router.get('/:id', getTaskById)
router.post('/', validateRequest(createTaskSchema), createTask)
router.patch('/:id', validateRequest(updateTaskSchema), updateTask)
router.delete('/:id', deleteTask)

export default router
