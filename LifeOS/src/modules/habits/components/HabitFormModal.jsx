import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { Flame } from 'lucide-react'
import Modal from '../../../components/ui/Modal'
import Input from '../../../components/ui/Input'
import Select from '../../../components/ui/Select'
import Textarea from '../../../components/ui/Textarea'
import Button from '../../../components/ui/Button'
import {
  habitCategoryEnum,
  habitFrequencyEnum,
  habitColors,
  habitIcons,
  habitDaysOfWeek,
  habitSchema,
} from '../habitSchema'
import { getHabitIconComponent } from '../habitUtils'
import { alertError } from '../../../utils/alert'

export default function HabitFormModal({
  isOpen,
  onClose,
  onSubmit,
  initialData = null,
  isSubmitting = false,
}) {
  const isEditing = Boolean(initialData && initialData.id)

  const [selectedColor, setSelectedColor] = useState(initialData?.color || 'amber')
  const [selectedIcon, setSelectedIcon] = useState(initialData?.icon || 'Flame')
  const [customDays, setCustomDays] = useState(
    Array.isArray(initialData?.customDays) && initialData.customDays.length > 0
      ? initialData.customDays
      : [1, 2, 3, 4, 5, 6, 7]
  )
  const [frequency, setFrequency] = useState(initialData?.frequency || 'Daily')
  const [formErrors, setFormErrors] = useState({})

  const { register, handleSubmit, reset } = useForm({
    defaultValues: {
      name: initialData?.name || '',
      description: initialData?.description || '',
      category: initialData?.category || 'Productivity',
      targetValue: initialData?.targetValue || 1,
      unit: initialData?.unit || 'times',
      frequency: initialData?.frequency || 'Daily',
    },
  })

  useEffect(() => {
    if (initialData) {
      reset({
        name: initialData.name || '',
        description: initialData.description || '',
        category: initialData.category || 'Productivity',
        targetValue: initialData.targetValue || 1,
        unit: initialData.unit || 'times',
        frequency: initialData.frequency || 'Daily',
      })
      setSelectedColor(initialData.color || 'amber')
      setSelectedIcon(initialData.icon || 'Flame')
      setCustomDays(
        Array.isArray(initialData.customDays) && initialData.customDays.length > 0
          ? initialData.customDays
          : [1, 2, 3, 4, 5, 6, 7]
      )
      setFrequency(initialData.frequency || 'Daily')
      setFormErrors({})
    } else {
      reset({
        name: '',
        description: '',
        category: 'Productivity',
        targetValue: 1,
        unit: 'times',
        frequency: 'Daily',
      })
      setSelectedColor('amber')
      setSelectedIcon('Flame')
      setCustomDays([1, 2, 3, 4, 5, 6, 7])
      setFrequency('Daily')
      setFormErrors({})
    }
  }, [initialData, reset, isOpen])

  const toggleDay = (dayId) => {
    if (customDays.includes(dayId)) {
      if (customDays.length > 1) {
        setCustomDays(customDays.filter((d) => d !== dayId))
      }
    } else {
      setCustomDays([...customDays, dayId].sort())
    }
  }

  const handleFormSubmit = (data) => {
    const fullPayload = {
      ...data,
      frequency,
      customDays,
      icon: selectedIcon,
      color: selectedColor,
      target: `${data.targetValue} ${data.unit}`,
      isPaused: initialData?.isPaused || false,
    }

    try {
      const validated = habitSchema.parse(fullPayload)
      setFormErrors({})
      onSubmit(validated)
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
      }
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Configure Habit Matrix' : 'Establish New Habit Pattern'}
      subtitle="Define target frequency, quantitative metrics, and circadian behavioral triggers."
      size="lg"
    >
      <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-6">
        {/* Title & Description */}
        <div className="space-y-4">
          <Input
            label="Habit Identity / Name *"
            placeholder="e.g. Deep Work Architecture Block"
            error={formErrors.name}
            {...register('name')}
            autoFocus
          />

          <Textarea
            label="Habit Behavioral Loop & Context"
            placeholder="Describe the cue, routine, and neural reward reinforcing this habit..."
            rows={2}
            {...register('description')}
          />
        </div>

        {/* Category, Target Value & Metric Unit */}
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
            placeholder="e.g. times, mins, glasses, pages"
            error={formErrors.unit}
            {...register('unit')}
          />
        </div>

        {/* Frequency & Custom Schedule Days */}
        <div className="space-y-3 p-4 rounded-xl bg-stone-50/80 dark:bg-forest-900/30 border border-stone-200/80 dark:border-forest-700/60">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <label className="block text-xs font-semibold text-forest-800 dark:text-ivory-100">
                Recurrence Frequency
              </label>
              <p className="text-[11px] text-forest-700/60 dark:text-ivory-200/60 font-mono">
                Choose daily consistency, weekly quota, or specific active days.
              </p>
            </div>

            <div className="flex items-center gap-1.5 bg-white dark:bg-forest-900/60 p-1 rounded-xl border border-stone-200 dark:border-forest-700/60">
              {habitFrequencyEnum.map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFrequency(f)}
                  className={`px-3 py-1 text-xs font-semibold rounded-lg transition font-mono ${
                    frequency === f
                      ? 'bg-terracotta-500 text-white shadow-xs'
                      : 'text-forest-700/70 hover:text-forest-900 dark:text-ivory-200/70 dark:hover:text-white'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          {frequency === 'Custom' && (
            <div className="pt-2 border-t border-stone-200/60 dark:border-forest-700/40">
              <label className="block text-xs font-semibold text-forest-800 dark:text-ivory-100 mb-2">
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
                      className={`w-9 h-9 rounded-xl text-xs font-bold border transition font-mono ${
                        isSelected
                          ? 'bg-terracotta-500 text-white border-terracotta-500 shadow-xs'
                          : 'bg-white dark:bg-forest-900/60 text-forest-700 dark:text-ivory-200 border-stone-200 dark:border-forest-700 hover:border-stone-300'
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

        {/* Color & Icon Selector */}
        <div className="p-4 rounded-xl bg-stone-50/80 dark:bg-forest-900/30 border border-stone-200/80 dark:border-forest-700/60 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-forest-800 dark:text-ivory-100 mb-2">
              Color Hue (ALTERRA Palette)
            </label>
            <div className="flex flex-wrap gap-2.5">
              {habitColors.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedColor(c.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition flex items-center gap-1.5 ${
                    selectedColor === c.id
                      ? 'border-terracotta-500 bg-terracotta-500/15 text-terracotta-700 dark:text-terracotta-300 ring-2 ring-terracotta-500/30'
                      : 'border-stone-200 dark:border-forest-700 bg-white dark:bg-forest-900/60 text-forest-700 dark:text-ivory-200 hover:border-stone-300'
                  }`}
                >
                  <span className={`w-2.5 h-2.5 rounded-full ${c.text.replace('text-', 'bg-')}`} />
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-forest-800 dark:text-ivory-100 mb-2">
              Icon Symbol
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
                        ? 'border-terracotta-500 bg-terracotta-500/15 text-terracotta-700 dark:text-terracotta-300 ring-2 ring-terracotta-500/30'
                        : 'border-stone-200 dark:border-forest-700 bg-white dark:bg-forest-900/60 text-forest-700 dark:text-ivory-200 hover:text-forest-900 dark:hover:text-white'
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

        {/* Modal Action Buttons */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-stone-200/60 dark:border-forest-700/60">
          <Button type="button" variant="ghost" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" isLoading={isSubmitting} icon={Flame}>
            {isEditing ? 'Save Changes' : 'Initialize Habit'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
