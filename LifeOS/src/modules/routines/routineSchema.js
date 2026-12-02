import { z } from 'zod'

export const routinePeriodEnum = ['Morning', 'Afternoon', 'Evening', 'Night', 'Anytime']
export const routineFrequencyEnum = ['Daily', 'Weekdays', 'Weekends', 'Weekly', 'Custom']
export const routineDaysEnum = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
export const routineStatusEnum = ['Pending', 'In Progress', 'Completed', 'Paused', 'Inactive']
export const routineCategoryEnum = [
  'Health',
  'Fitness',
  'Personal',
  'Learning',
  'Career',
  'Productivity',
  'Other',
  'Circadian',
  'Deep Work',
  'Execution',
  'Recovery',
  'Wellness',
]

export const routineColors = [
  { id: 'sage', label: 'Sage Green', bg: 'bg-sage-500/10 dark:bg-sage-500/20', text: 'text-sage-600 dark:text-sage-300', border: 'border-sage-500/30' },
  { id: 'terracotta', label: 'Terracotta', bg: 'bg-terracotta-500/10 dark:bg-terracotta-500/20', text: 'text-terracotta-600 dark:text-terracotta-300', border: 'border-terracotta-500/30' },
  { id: 'forest', label: 'Forest Green', bg: 'bg-forest-500/10 dark:bg-forest-500/20', text: 'text-forest-600 dark:text-forest-300', border: 'border-forest-500/30' },
  { id: 'slate', label: 'Slate Blue', bg: 'bg-slate-blue-500/10 dark:bg-slate-blue-500/20', text: 'text-slate-blue-600 dark:text-slate-blue-300', border: 'border-slate-blue-500/30' },
  { id: 'amber', label: 'Warm Amber', bg: 'bg-amber-500/10 dark:bg-amber-500/15', text: 'text-amber-600 dark:text-amber-400', border: 'border-amber-500/30' },
  { id: 'emerald', label: 'Emerald', bg: 'bg-emerald-500/10 dark:bg-emerald-500/15', text: 'text-emerald-600 dark:text-emerald-400', border: 'border-emerald-500/30' },
  { id: 'indigo', label: 'Indigo', bg: 'bg-indigo-500/10 dark:bg-indigo-500/15', text: 'text-indigo-600 dark:text-indigo-400', border: 'border-indigo-500/30' },
  { id: 'rose', label: 'Rose', bg: 'bg-rose-500/10 dark:bg-rose-500/15', text: 'text-rose-600 dark:text-rose-400', border: 'border-rose-500/30' },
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
  frequency: z.enum(['Daily', 'Weekdays', 'Weekends', 'Weekly', 'Custom']).default('Daily'),
  daysOfWeek: z.array(z.string()).optional().default([]),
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
  color: z.string().default('sage'),
  icon: z.string().default('Repeat'),
  startDate: z.string().optional().default(''),
  endDate: z.string().optional().default(''),
  steps: z.array(routineStepSchema).min(1, 'At least one step is required'),
  status: z.enum(['Pending', 'In Progress', 'Completed', 'Paused', 'Inactive']).default('Pending'),
})
