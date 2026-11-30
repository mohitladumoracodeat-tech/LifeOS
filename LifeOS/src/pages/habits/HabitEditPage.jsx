import { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { ArrowLeft, Flame } from 'lucide-react'
import { useForm } from 'react-hook-form'
import Card from '../../components/ui/Card'
import Input from '../../components/ui/Input'
import Select from '../../components/ui/Select'
import Textarea from '../../components/ui/Textarea'
import Button from '../../components/ui/Button'
import { LoadingState } from '../../components/ui/LoadingState'
import {
  habitCategoryEnum,
  habitFrequencyEnum,
  habitColors,
  habitIcons,
  habitDaysOfWeek,
  habitSchema,
} from '../../modules/habits/habitSchema'
import { getHabitIconComponent } from '../../modules/habits/habitUtils'
import { habitService } from '../../services/habitService'
import { alertSuccess, alertError } from '../../utils/alert'

export default function HabitEditPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [habit, setHabit] = useState(null)
  const [loading, setLoading] = useState(true)

  const [selectedColor, setSelectedColor] = useState('amber')
  const [selectedIcon, setSelectedIcon] = useState('Flame')
  const [customDays, setCustomDays] = useState([1, 2, 3, 4, 5, 6, 7])
  const [frequency, setFrequency] = useState('Daily')
  const [formErrors, setFormErrors] = useState({})
  const [isSubmitting, setIsSubmitting] = useState(false)

  const { register, handleSubmit, reset } = useForm()

  useEffect(() => {
    const fetchHabit = async () => {
      try {
        setLoading(true)
        const data = await habitService.getHabitById(id)
        setHabit(data)
        reset({
          name: data.name || '',
          description: data.description || '',
          category: data.category || 'Productivity',
          targetValue: data.targetValue || 1,
          unit: data.unit || 'times',
          frequency: data.frequency || 'Daily',
        })
        setSelectedColor(data.color || 'amber')
        setSelectedIcon(data.icon || 'Flame')
        setCustomDays(Array.isArray(data.customDays) ? data.customDays : [1, 2, 3, 4, 5, 6, 7])
        setFrequency(data.frequency || 'Daily')
      } catch (err) {
        alertError({ text: err.message })
        navigate('/habits')
      } finally {
        setLoading(false)
      }
    }
    fetchHabit()
  }, [id, reset, navigate])

  const toggleDay = (dayId) => {
    if (customDays.includes(dayId)) {
      if (customDays.length > 1) {
        setCustomDays(customDays.filter((d) => d !== dayId))
      }
    } else {
      setCustomDays([...customDays, dayId].sort())
    }
  }

  const handleFormSubmit = async (data) => {
    const fullPayload = {
      ...data,
      frequency,
      customDays,
      icon: selectedIcon,
      color: selectedColor,
      target: `${data.targetValue} ${data.unit}`,
      isPaused: habit.isPaused,
    }

    try {
      const validated = habitSchema.parse(fullPayload)
      setIsSubmitting(true)
      const updated = await habitService.updateHabit(habit.id, validated)
      alertSuccess({ title: 'Habit Updated! 🔥', text: `Saved "${updated.name}"` })
      navigate(`/habits/${updated.id}`)
    } catch (err) {
      if (err.errors) {
        const errorMap = {}
        err.errors.forEach((e) => {
          errorMap[e.path[0]] = e.message
        })
        setFormErrors(errorMap)
        alertError({
          title: 'Validation Failed',
          text: err.errors[0]?.message || 'Please check the highlighted fields.',
        })
      } else {
        alertError({ text: err.message })
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  if (loading || !habit) {
    return <LoadingState message="Loading Habit Configuration..." />
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between pb-3 border-b border-slate-200/80 dark:border-white/10">
        <div className="flex items-center gap-3">
          <Link
            to={`/habits/${habit.id}`}
            className="p-2 rounded-xl text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-dark-surface transition"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-dark-text-primary tracking-tight">
              Edit Habit Pattern: {habit.name}
            </h1>
            <p className="text-xs text-slate-500 dark:text-dark-text-muted">
              Modify targets, units, schedule frequency, and color cues.
            </p>
          </div>
        </div>
      </div>

      <Card className="p-6 sm:p-8">
        <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-6">
          <div className="space-y-4">
            <Input
              label="Habit Identity / Name *"
              error={formErrors.name}
              {...register('name')}
            />

            <Textarea
              label="Habit Behavioral Loop & Context"
              rows={2}
              {...register('description')}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Select
              label="Category *"
              options={habitCategoryEnum.map((c) => ({ value: c, label: c }))}
              {...register('category')}
            />

            <Input
              label="Target Quantity *"
              type="number"
              min="1"
              max="1000"
              error={formErrors.targetValue}
              {...register('targetValue')}
            />

            <Input
              label="Unit *"
              error={formErrors.unit}
              {...register('unit')}
            />
          </div>

          <div className="space-y-3 p-4 rounded-xl bg-ivory-100/50 dark:bg-dark-surface/50 border border-forest-500/10 dark:border-dark-border">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <label className="block text-xs font-semibold text-forest-500 dark:text-dark-text-secondary">
                  Recurrence Frequency
                </label>
                <p className="text-[11px] text-forest-500/60 dark:text-dark-text-muted">
                  Daily consistency, weekly quota, or specific active days.
                </p>
              </div>

              <div className="flex items-center gap-1.5 bg-white dark:bg-dark-card p-1 rounded-xl border border-forest-500/15 dark:border-dark-border">
                {habitFrequencyEnum.map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setFrequency(f)}
                    className={`px-3 py-1 text-xs font-semibold rounded-lg transition ${
                      frequency === f
                        ? 'bg-forest-500 text-white shadow-xs'
                        : 'text-forest-500/70 hover:text-forest-500 dark:text-dark-text-muted dark:hover:text-white'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            {frequency === 'Custom' && (
              <div className="pt-2 border-t border-forest-500/10 dark:border-dark-border/40">
                <label className="block text-xs font-semibold text-forest-500 dark:text-dark-text-secondary mb-2">
                  Active Weekdays
                </label>
                <div className="flex items-center gap-2 flex-wrap">
                  {habitDaysOfWeek.map((day) => {
                    const isSelected = customDays.includes(day.id)
                    return (
                      <button
                        key={day.id}
                        type="button"
                        onClick={() => toggleDay(day.id)}
                        className={`w-9 h-9 rounded-xl text-xs font-bold border transition ${
                          isSelected
                            ? 'bg-forest-500 text-white border-forest-500 shadow-xs'
                            : 'bg-white dark:bg-dark-card text-forest-500/70 dark:text-dark-text-muted border-forest-500/15 dark:border-dark-border hover:border-forest-500/30'
                        }`}
                      >
                        {day.label}
                      </button>
                    )
                  })}
                </div>
              </div>
            )}
          </div>

          <div className="p-4 rounded-xl bg-ivory-100/50 dark:bg-dark-surface/50 border border-forest-500/10 dark:border-dark-border space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-dark-text-secondary mb-2">
                Color Accent
              </label>
              <div className="flex flex-wrap gap-2.5">
                {habitColors.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setSelectedColor(c.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition flex items-center gap-1.5 ${
                      selectedColor === c.id
                        ? 'border-brand-500 bg-brand-500/15 text-brand-600 dark:text-brand-300 ring-2 ring-brand-500/30'
                        : 'border-slate-200 dark:border-dark-border bg-white dark:bg-dark-card text-slate-600 dark:text-dark-text-muted hover:border-slate-300'
                    }`}
                  >
                    <span className={`w-2.5 h-2.5 rounded-full ${c.text.replace('text-', 'bg-')}`} />
                    {c.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-dark-text-secondary mb-2">
                Symbol Icon
              </label>
              <div className="flex flex-wrap gap-2">
                {habitIcons.map((iconName) => {
                  const IconComponent = getHabitIconComponent(iconName)
                  const isSelected = selectedIcon === iconName
                  return (
                    <button
                      key={iconName}
                      type="button"
                      onClick={() => setSelectedIcon(iconName)}
                      className={`p-2.5 rounded-xl border transition ${
                        isSelected
                          ? 'border-brand-500 bg-brand-500/15 text-brand-600 dark:text-brand-300 ring-2 ring-brand-500/30'
                          : 'border-slate-200 dark:border-dark-border bg-white dark:bg-dark-card text-slate-500 hover:text-slate-800 dark:hover:text-white'
                      }`}
                      title={iconName}
                    >
                      {IconComponent ? (
                        <IconComponent className="w-4 h-4" />
                      ) : (
                        <span className="text-sm">{iconName}</span>
                      )}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-dark-border/60">
            <Button type="button" variant="ghost" onClick={() => navigate(`/habits/${habit.id}`)} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={isSubmitting} icon={Flame}>
              Save Changes
            </Button>
          </div>
        </form>
      </Card>
    </div>
  )
}
