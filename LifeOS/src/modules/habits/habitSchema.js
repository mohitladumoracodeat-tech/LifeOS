import { z } from 'zod'

export const habitCategoryEnum = [
  'Health',
  'Mindfulness',
  'Productivity',
  'Fitness',
  'Sleep',
  'Learning',
  'Discipline',
]

export const habitFrequencyEnum = ['Daily', 'Weekly', 'Custom']

export const habitColors = [
  { id: 'amber', label: 'Amber Flame', bg: 'bg-amber-500/10', text: 'text-amber-500', border: 'border-amber-500/30' },
  { id: 'cyan', label: 'Cyan Water', bg: 'bg-cyan-500/10', text: 'text-cyan-500', border: 'border-cyan-500/30' },
  { id: 'violet', label: 'Violet Aura', bg: 'bg-violet-500/10', text: 'text-violet-500', border: 'border-violet-500/30' },
  { id: 'emerald', label: 'Emerald Energy', bg: 'bg-emerald-500/10', text: 'text-emerald-500', border: 'border-emerald-500/30' },
  { id: 'indigo', label: 'Indigo Focus', bg: 'bg-indigo-500/10', text: 'text-indigo-500', border: 'border-indigo-500/30' },
  { id: 'rose', label: 'Rose Vitality', bg: 'bg-rose-500/10', text: 'text-rose-500', border: 'border-rose-500/30' },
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

export const habitSchema = z.object({
  id: z.string().optional(),
  name: z
    .string()
    .min(2, 'Habit title must be at least 2 characters')
    .max(100, 'Habit title cannot exceed 100 characters'),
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
  color: z.string().default('amber'),
  isPaused: z.boolean().default(false),
})
