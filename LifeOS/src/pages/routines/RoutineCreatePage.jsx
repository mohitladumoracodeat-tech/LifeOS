import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { ArrowLeft, Repeat } from 'lucide-react'
import { useForm } from 'react-hook-form'
import Card from '../../components/ui/Card'
import Input from '../../components/ui/Input'
import Select from '../../components/ui/Select'
import Textarea from '../../components/ui/Textarea'
import Button from '../../components/ui/Button'
import RoutineStepsEditor from '../../modules/routines/components/RoutineStepsEditor'
import {
  routinePeriodEnum,
  routineCategoryEnum,
  routineColors,
  routineIcons,
  routineSchema,
} from '../../modules/routines/routineSchema'
import { getRoutineIconComponent } from '../../modules/routines/routineUtils'
import { routineService } from '../../services/routineService'
import { alertSuccess, alertError } from '../../utils/alert'

export default function RoutineCreatePage() {
  const navigate = useNavigate()
  const [steps, setSteps] = useState([
    { id: 'st-1', title: 'Preparation & Trigger Cue', durationMinutes: 5, description: '', completed: false },
    { id: 'st-2', title: 'Core Execution Action', durationMinutes: 20, description: '', completed: false },
    { id: 'st-3', title: 'Session Debrief & Transition', durationMinutes: 5, description: '', completed: false },
  ])
  const [selectedColor, setSelectedColor] = useState('indigo')
  const [selectedIcon, setSelectedIcon] = useState('Repeat')
  const [formErrors, setFormErrors] = useState({})
  const [isSubmitting, setIsSubmitting] = useState(false)

  const { register, handleSubmit } = useForm({
    defaultValues: {
      name: '',
      description: '',
      scheduledTime: '07:00 AM',
      period: 'Morning',
      category: 'Productivity',
      startDate: new Date().toISOString().split('T')[0],
      endDate: '',
    },
  })

  const handleFormSubmit = async (data) => {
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
      status: 'Pending',
    }

    try {
      const validated = routineSchema.parse(fullPayload)
      setIsSubmitting(true)
      const created = await routineService.createRoutine(validated)
      alertSuccess({ title: 'Protocol Initialized!', text: `Created "${created.name}"` })
      navigate(`/routines/${created.id}`)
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

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between pb-3 border-b border-slate-200/80 dark:border-white/10">
        <div className="flex items-center gap-3">
          <Link
            to="/routines"
            className="p-2 rounded-xl text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-dark-surface transition"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-dark-text-primary tracking-tight">
              Create Routine Protocol
            </h1>
            <p className="text-xs text-slate-500 dark:text-dark-text-muted">
              Configure scheduled trigger timing, circadian period, and step roadmap.
            </p>
          </div>
        </div>
      </div>

      <Card className="p-6 sm:p-8">
        <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-6">
          <div className="space-y-4">
            <Input
              label="Protocol Name *"
              placeholder="e.g. Circadian Morning Priming"
              error={formErrors.name}
              {...register('name')}
              autoFocus
            />

            <Textarea
              label="Protocol Context / Mental Blueprint"
              placeholder="Describe the cognitive, physiological, or productivity intent behind this routine..."
              rows={2}
              {...register('description')}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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
              label="Category *"
              options={routineCategoryEnum.map((c) => ({ value: c, label: c }))}
              {...register('category')}
            />
          </div>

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
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-dark-surface/50 border border-slate-200/80 dark:border-dark-border space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-dark-text-secondary mb-2">
                Color Accent
              </label>
              <div className="flex flex-wrap gap-2.5">
                {routineColors.map((c) => (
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
                Lucide Protocol Icon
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
                          ? 'border-brand-500 bg-brand-500/15 text-brand-600 dark:text-brand-300 ring-2 ring-brand-500/30'
                          : 'border-slate-200 dark:border-dark-border bg-white dark:bg-dark-card text-slate-500 hover:text-slate-800 dark:hover:text-white'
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

          <RoutineStepsEditor steps={steps} onChange={setSteps} />

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-dark-border/60">
            <Button type="button" variant="ghost" onClick={() => navigate('/routines')} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={isSubmitting} icon={Repeat}>
              Initialize Protocol
            </Button>
          </div>
        </form>
      </Card>
    </div>
  )
}
