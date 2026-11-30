import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { Repeat } from 'lucide-react'
import Modal from '../../../components/ui/Modal'
import Input from '../../../components/ui/Input'
import Select from '../../../components/ui/Select'
import Textarea from '../../../components/ui/Textarea'
import Button from '../../../components/ui/Button'
import RoutineStepsEditor from './RoutineStepsEditor'
import {
  routinePeriodEnum,
  routineCategoryEnum,
  routineFrequencyEnum,
  routineColors,
  routineIcons,
  routineSchema,
} from '../routineSchema'
import { getRoutineIconComponent } from '../routineUtils'
import { alertError } from '../../../utils/alert'

export default function RoutineFormModal({
  isOpen,
  onClose,
  onSubmit,
  initialData = null,
  isSubmitting = false,
}) {
  const isEditing = Boolean(initialData && initialData.id)

  const [steps, setSteps] = useState(
    initialData?.steps || [
      { id: 'st-1', title: 'Preparation & Prime', durationMinutes: 5, description: '', completed: false },
      { id: 'st-2', title: 'Core Procedural Action', durationMinutes: 20, description: '', completed: false },
      { id: 'st-3', title: 'Debrief & Transition', durationMinutes: 5, description: '', completed: false },
    ]
  )
  const [selectedColor, setSelectedColor] = useState(initialData?.color || 'sage')
  const [selectedIcon, setSelectedIcon] = useState(initialData?.icon || 'Repeat')
  const [formErrors, setFormErrors] = useState({})

  const { register, handleSubmit, reset } = useForm({
    defaultValues: {
      name: initialData?.name || '',
      description: initialData?.description || '',
      scheduledTime: initialData?.scheduledTime || '07:00 AM',
      period: initialData?.period || 'Morning',
      frequency: initialData?.frequency || 'Daily',
      category: initialData?.category || 'Productivity',
      startDate: initialData?.startDate || new Date().toISOString().split('T')[0],
      endDate: initialData?.endDate || '',
    },
  })

  useEffect(() => {
    if (initialData) {
      reset({
        name: initialData.name || '',
        description: initialData.description || '',
        scheduledTime: initialData.scheduledTime || '07:00 AM',
        period: initialData.period || 'Morning',
        frequency: initialData.frequency || 'Daily',
        category: initialData.category || 'Productivity',
        startDate: initialData.startDate || new Date().toISOString().split('T')[0],
        endDate: initialData.endDate || '',
      })
      setSteps(
        initialData.steps && initialData.steps.length > 0
          ? initialData.steps
          : [
              { id: 'st-1', title: 'Preparation & Prime', durationMinutes: 5, description: '', completed: false },
              { id: 'st-2', title: 'Core Procedural Action', durationMinutes: 20, description: '', completed: false },
              { id: 'st-3', title: 'Debrief & Transition', durationMinutes: 5, description: '', completed: false },
            ]
      )
      setSelectedColor(initialData.color || 'sage')
      setSelectedIcon(initialData.icon || 'Repeat')
      setFormErrors({})
    } else {
      reset({
        name: '',
        description: '',
        scheduledTime: '07:00 AM',
        period: 'Morning',
        frequency: 'Daily',
        category: 'Productivity',
        startDate: new Date().toISOString().split('T')[0],
        endDate: '',
      })
      setSteps([
        { id: 'st-1', title: 'Preparation & Prime', durationMinutes: 5, description: '', completed: false },
        { id: 'st-2', title: 'Core Procedural Action', durationMinutes: 20, description: '', completed: false },
        { id: 'st-3', title: 'Debrief & Transition', durationMinutes: 5, description: '', completed: false },
      ])
      setSelectedColor('sage')
      setSelectedIcon('Repeat')
      setFormErrors({})
    }
  }, [initialData, reset, isOpen])

  const handleFormSubmit = (data) => {
    if (steps.length === 0) {
      alertError({ title: 'Validation Error', text: 'Please add at least one execution step.' })
      return
    }

    const totalDurationMinutes = steps.reduce((sum, s) => sum + (Number(s.durationMinutes) || 10), 0)

    const fullPayload = {
      ...data,
      color: selectedColor,
      icon: selectedIcon,
      steps,
      totalSteps: steps.length,
      durationMinutes: totalDurationMinutes,
      duration: `${totalDurationMinutes}m`,
      status: initialData?.status || 'Pending',
    }

    try {
      const validated = routineSchema.parse(fullPayload)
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
      title={isEditing ? 'Configure Routine Protocol' : 'Create New Routine Protocol'}
      subtitle="Establish recurring sequences, target times, and structured execution steps."
      size="xl"
    >
      <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-6">
        {/* Name & Description */}
        <div className="space-y-4">
          <Input
            label="Protocol Name *"
            placeholder="e.g. Circadian Morning Priming"
            error={formErrors.name}
            {...register('name')}
            autoFocus
          />

          <Textarea
            label="Protocol Objective / Context"
            placeholder="Describe the cognitive, physiological, or productivity intent behind this routine..."
            rows={2}
            {...register('description')}
          />
        </div>

        {/* Schedule Period, Frequency, Category & Target Time */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Input
            label="Target Time *"
            placeholder="e.g. 06:30 AM"
            error={formErrors.scheduledTime}
            {...register('scheduledTime')}
          />

          <Select
            label="Circadian Period *"
            options={routinePeriodEnum.map((p) => ({ value: p, label: p }))}
            {...register('period')}
          />

          <Select
            label="Frequency *"
            options={routineFrequencyEnum.map((f) => ({ value: f, label: f }))}
            {...register('frequency')}
          />

          <Select
            label="Category *"
            options={routineCategoryEnum.map((c) => ({ value: c, label: c }))}
            {...register('category')}
          />
        </div>

        {/* Date Scope */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Start Date"
            type="date"
            {...register('startDate')}
          />
          <Input
            label="End Date (Optional)"
            type="date"
            {...register('endDate')}
          />
        </div>

        {/* Color & Icon Selector */}
        <div className="p-4 rounded-xl bg-stone-50 dark:bg-forest-800/40 border border-stone-200/80 dark:border-forest-700/60 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-forest-800 dark:text-ivory-200 mb-2">
              Color Accent (ALTERRA)
            </label>
            <div className="flex flex-wrap gap-2.5">
              {routineColors.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedColor(c.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition flex items-center gap-1.5 ${
                    selectedColor === c.id
                      ? 'border-sage-500 bg-sage-500/15 text-sage-700 dark:text-sage-300 ring-2 ring-sage-500/30'
                      : 'border-stone-200 dark:border-forest-700/60 bg-white dark:bg-[#1a2824] text-forest-700 dark:text-ivory-300 hover:border-stone-300'
                  }`}
                >
                  <span className={`w-2.5 h-2.5 rounded-full ${c.text.replace('text-', 'bg-')}`} />
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-forest-800 dark:text-ivory-200 mb-2">
              Protocol Icon
            </label>
            <div className="flex flex-wrap gap-2">
              {routineIcons.map((iconName) => {
                const IconComponent = getRoutineIconComponent(iconName)
                const isSelected = selectedIcon === iconName
                return (
                  <button
                    key={iconName}
                    type="button"
                    onClick={() => setSelectedIcon(iconName)}
                    className={`p-2.5 rounded-xl border transition ${
                      isSelected
                        ? 'border-sage-500 bg-sage-500/15 text-sage-700 dark:text-sage-300 ring-2 ring-sage-500/30'
                        : 'border-stone-200 dark:border-forest-700/60 bg-white dark:bg-[#1a2824] text-stone-500 hover:text-forest-900 dark:hover:text-white'
                    }`}
                    title={iconName}
                  >
                    <IconComponent className="w-4 h-4" />
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        {/* Steps Editor */}
        <RoutineStepsEditor steps={steps} onChange={setSteps} />

        {/* Footer Buttons */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-stone-100 dark:border-forest-700/60">
          <Button type="button" variant="ghost" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" isLoading={isSubmitting} icon={Repeat}>
            {isEditing ? 'Save Changes' : 'Initialize Protocol'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
