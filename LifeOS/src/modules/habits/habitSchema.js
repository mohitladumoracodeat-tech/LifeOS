import { z } from 'zod'

export const habitCategoryEnum = [
  'Health',
  'Fitness',
  'Personal',
  'Learning',
  'Career',
  'Productivity',
  'Other',
  'Mindfulness',
  'Sleep',
  'Discipline',
]

export const habitFrequencyEnum = ['Daily', 'Weekly', 'Custom']

export const habitColors = [
  { id: 'terracotta', label: 'Terracotta', bg: 'bg-terracotta-500/10 dark:bg-terracotta-500/20', text: 'text-terracotta-600 dark:text-terracotta-400', border: 'border-terracotta-500/30' },
  { id: 'forest', label: 'Forest Green', bg: 'bg-forest-500/10 dark:bg-forest-500/20', text: 'text-forest-600 dark:text-forest-300', border: 'border-forest-500/30' },
  { id: 'sage', label: 'Sage Green', bg: 'bg-sage-500/10 dark:bg-sage-500/20', text: 'text-sage-600 dark:text-sage-300', border: 'border-sage-500/30' },
  { id: 'slate', label: 'Slate Blue', bg: 'bg-slate-blue-500/10 dark:bg-slate-blue-500/20', text: 'text-slate-blue-600 dark:text-slate-blue-300', border: 'border-slate-blue-500/30' },
  { id: 'amber', label: 'Warm Amber', bg: 'bg-amber-500/10 dark:bg-amber-500/20', text: 'text-amber-600 dark:text-amber-400', border: 'border-amber-500/30' },
  { id: 'emerald', label: 'Emerald Energy', bg: 'bg-emerald-500/10 dark:bg-emerald-500/20', text: 'text-emerald-600 dark:text-emerald-400', border: 'border-emerald-500/30' },
  { id: 'cyan', label: 'Cyan Flow', bg: 'bg-cyan-500/10 dark:bg-cyan-500/20', text: 'text-cyan-600 dark:text-cyan-400', border: 'border-cyan-500/30' },
  { id: 'violet', label: 'Violet Mind', bg: 'bg-violet-500/10 dark:bg-violet-500/20', text: 'text-violet-600 dark:text-violet-400', border: 'border-violet-500/30' },
]

export const habitIcons = [
  'Flame',
  'Droplets',
  'Sparkles',
  'Brain',
  'Activity',
  'Moon',
  'BookOpen',
  'Zap',
  'Heart',
  'Coffee',
  'Sun',
  'Target',
]

export const habitDaysOfWeek = [
  { id: 1, label: 'Mon', short: 'M' },
  { id: 2, label: 'Tue', short: 'T' },
  { id: 3, label: 'Wed', short: 'W' },
  { id: 4, label: 'Thu', short: 'T' },
  { id: 5, label: 'Fri', short: 'F' },
  { id: 6, label: 'Sat', short: 'S' },
  { id: 7, label: 'Sun', short: 'S' },
]

export const habitSchema = z
  .object({
    id: z.string().optional(),
    name: z
      .string()
      .min(2, 'Habit title must be at least 2 characters')
      .max(100, 'Habit title cannot exceed 100 characters')
      .optional(),
    title: z
      .string()
      .min(2, 'Habit title must be at least 2 characters')
      .max(100, 'Habit title cannot exceed 100 characters')
      .optional(),
    description: z.string().max(500, 'Description cannot exceed 500 characters').optional().default(''),
    category: z.enum([
      'Health',
      'Mindfulness',
      'Productivity',
      'Fitness',
      'Sleep',
      'Learning',
      'Discipline',
    ]).default('Productivity'),
    targetValue: z.coerce.number().min(1, 'Target value must be at least 1').max(1000, 'Target value too high').default(1),
    unit: z.string().min(1, 'Unit is required').max(20).default('times'),
    frequency: z.enum(['Daily', 'Weekly', 'Custom']).default('Daily'),
    customDays: z.array(z.number()).default([1, 2, 3, 4, 5, 6, 7]),
    icon: z.string().default('Flame'),
    color: z.string().default('terracotta'),
    isPaused: z.boolean().default(false),
    isArchived: z.boolean().default(false),
  })
  .refine((data) => Boolean(data.name || data.title), {
    message: 'Habit title must be provided with at least 2 characters.',
    path: ['name'],
  })
