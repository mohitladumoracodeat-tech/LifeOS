import { z } from 'zod'

export const routinePeriodEnum = ['Morning', 'Afternoon', 'Evening', 'Night', 'Anytime']
export const routineStatusEnum = ['Pending', 'In Progress', 'Completed', 'Paused', 'Inactive']
export const routineCategoryEnum = [
  'Circadian',
  'Deep Work',
  'Execution',
  'Recovery',
  'Wellness',
  'Productivity',
  'Fitness',
  'Learning',
]

export const routineColors = [
  { id: 'indigo', label: 'Indigo', bg: 'bg-indigo-500/10', text: 'text-indigo-500', border: 'border-indigo-500/30' },
  { id: 'violet', label: 'Violet', bg: 'bg-violet-500/10', text: 'text-violet-500', border: 'border-violet-500/30' },
  { id: 'emerald', label: 'Emerald', bg: 'bg-emerald-500/10', text: 'text-emerald-500', border: 'border-emerald-500/30' },
  { id: 'amber', label: 'Amber', bg: 'bg-amber-500/10', text: 'text-amber-500', border: 'border-amber-500/30' },
  { id: 'cyan', label: 'Cyan', bg: 'bg-cyan-500/10', text: 'text-cyan-500', border: 'border-cyan-500/30' },
  { id: 'rose', label: 'Rose', bg: 'bg-rose-500/10', text: 'text-rose-500', border: 'border-rose-500/30' },
]

export const routineIcons = [
  'Repeat',
  'Sun',
  'Moon',
  'Brain',
  'Zap',
  'Activity',
  'Coffee',
  'BookOpen',
  'Flame',
  'Shield',
  'Sparkles',
  'Target',
]

export const routineStepSchema = z.object({
  id: z.string().optional(),
  title: z.string().min(1, 'Step title cannot be empty').max(100, 'Title cannot exceed 100 characters'),
  durationMinutes: z.coerce.number().min(1, 'Duration must be at least 1 min').max(360, 'Duration cannot exceed 360 mins').default(10),
  description: z.string().max(300, 'Description cannot exceed 300 characters').optional().default(''),
  completed: z.boolean().default(false),
})

export const routineSchema = z.object({
  id: z.string().optional(),
  name: z
    .string()
    .min(2, 'Routine name must be at least 2 characters')
    .max(100, 'Routine name cannot exceed 100 characters'),
  description: z.string().max(500, 'Description cannot exceed 500 characters').optional().default(''),
  scheduledTime: z.string().min(1, 'Scheduled time is required'),
  period: z.enum(['Morning', 'Afternoon', 'Evening', 'Night', 'Anytime']).default('Morning'),
  category: z.enum([
    'Circadian',
    'Deep Work',
    'Execution',
    'Recovery',
    'Wellness',
    'Productivity',
    'Fitness',
    'Learning',
  ]).default('Productivity'),
  color: z.string().default('indigo'),
  icon: z.string().default('Repeat'),
  startDate: z.string().optional().default(''),
  endDate: z.string().optional().default(''),
  steps: z.array(routineStepSchema).min(1, 'At least one step is required'),
  status: z.enum(['Pending', 'In Progress', 'Completed', 'Paused', 'Inactive']).default('Pending'),
})
