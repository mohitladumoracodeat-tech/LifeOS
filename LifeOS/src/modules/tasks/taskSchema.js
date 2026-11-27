import { z } from 'zod'

export const taskPriorityEnum = ['Urgent', 'High', 'Medium', 'Low']
export const taskStatusEnum = ['Pending', 'In Progress', 'Completed', 'Cancelled']
export const taskCategoryEnum = ['Work', 'Personal', 'Health', 'Finance', 'Learning', 'System']
export const taskRecurrenceEnum = ['None', 'Daily', 'Weekly', 'Monthly', 'Custom']
export const taskReminderEnum = ['None', '15m Before', '1h Before', '1d Before', 'At Event Time']

export const subtaskSchema = z.object({
  id: z.string(),
  title: z.string().min(1, 'Subtask title cannot be empty'),
  completed: z.boolean().default(false),
})

export const taskSchema = z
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
    notes: z.string().optional().default(''),
    isArchived: z.boolean().default(false),
  })
  .refine(
    (data) => {
      // If both startDate and dueDate are provided, dueDate must be >= startDate
      if (data.startDate && data.dueDate) {
        return data.dueDate >= data.startDate
      }
      return true
    },
    {
      message: 'Due date cannot precede start date',
      path: ['dueDate'],
    }
  )
  .refine(
    (data) => {
      // If start and due date are the same, end time must not precede start time
      if (
        data.startDate &&
        data.dueDate &&
        data.startDate === data.dueDate &&
        data.startTime &&
        data.endTime
      ) {
        return data.endTime >= data.startTime
      }
      return true
    },
    {
      message: 'End time cannot precede start time on the same date',
      path: ['endTime'],
    }
  )
