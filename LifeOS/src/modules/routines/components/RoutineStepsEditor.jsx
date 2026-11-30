import { useState } from 'react'
import {
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Clock,
} from 'lucide-react'
import Button from '../../../components/ui/Button'
import Input from '../../../components/ui/Input'

export default function RoutineStepsEditor({ steps = [], onChange }) {
  const [newTitle, setNewTitle] = useState('')
  const [newDuration, setNewDuration] = useState(10)
  const [newDescription, setNewDescription] = useState('')

  const handleAddStep = (e) => {
    e.preventDefault()
    if (!newTitle.trim()) return

    const newStep = {
      id: `st-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 6)}`,
      title: newTitle.trim(),
      durationMinutes: Number(newDuration) || 10,
      description: newDescription.trim(),
      completed: false,
    }

    onChange([...steps, newStep])
    setNewTitle('')
    setNewDuration(10)
    setNewDescription('')
  }

  const handleRemoveStep = (id) => {
    onChange(steps.filter((s) => s.id !== id))
  }

  const handleMoveUp = (index) => {
    if (index <= 0) return
    const updated = [...steps]
    const temp = updated[index - 1]
    updated[index - 1] = updated[index]
    updated[index] = temp
    onChange(updated)
  }

  const handleMoveDown = (index) => {
    if (index >= steps.length - 1) return
    const updated = [...steps]
    const temp = updated[index + 1]
    updated[index + 1] = updated[index]
    updated[index] = temp
    onChange(updated)
  }

  const handleStepFieldChange = (index, field, value) => {
    const updated = [...steps]
    updated[index] = {
      ...updated[index],
      [field]: field === 'durationMinutes' ? Number(value) || 1 : value,
    }
    onChange(updated)
  }

  const totalCalculatedMinutes = steps.reduce(
    (sum, s) => sum + (Number(s.durationMinutes) || 10),
    0
  )

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h4 className="text-sm font-semibold text-forest-900 dark:text-ivory-100">
            Ordered Execution Steps ({steps.length})
          </h4>
          <p className="text-xs text-forest-700/70 dark:text-ivory-300/70">
            Configure step sequence, custom durations, and cues.
          </p>
        </div>
        <div className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-sage-500/10 text-sage-700 dark:text-sage-300 font-mono text-xs font-semibold border border-sage-500/20">
          <Clock className="w-3.5 h-3.5" />
          <span>Total: {totalCalculatedMinutes} mins</span>
        </div>
      </div>

      {/* Steps List */}
      <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
        {steps.map((step, index) => (
          <div
            key={step.id || index}
            className="p-3.5 rounded-xl bg-white dark:bg-[#1a2824] border border-stone-200/80 dark:border-forest-700/60 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs hover:border-sage-500/40 transition-all"
          >
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <span className="w-7 h-7 rounded-lg bg-stone-100 dark:bg-forest-800/80 border border-stone-200 dark:border-forest-700/60 flex items-center justify-center font-mono text-xs font-bold text-forest-800 dark:text-ivory-200 shrink-0">
                {index + 1}
              </span>

              <div className="min-w-0 flex-1 space-y-1">
                <input
                  type="text"
                  value={step.title}
                  onChange={(e) => handleStepFieldChange(index, 'title', e.target.value)}
                  placeholder="Step title"
                  className="w-full text-xs font-semibold text-forest-900 dark:text-ivory-100 bg-transparent focus:outline-none focus:border-b focus:border-sage-500 pb-0.5"
                />
                <input
                  type="text"
                  value={step.description || ''}
                  onChange={(e) => handleStepFieldChange(index, 'description', e.target.value)}
                  placeholder="Brief instructions (optional)"
                  className="w-full text-[11px] text-forest-700/70 dark:text-ivory-300/70 bg-transparent focus:outline-none focus:border-b focus:border-sage-500/60 pb-0.5"
                />
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  min="1"
                  max="360"
                  value={step.durationMinutes}
                  onChange={(e) => handleStepFieldChange(index, 'durationMinutes', e.target.value)}
                  className="w-14 px-2 py-1 text-center font-mono text-xs font-semibold rounded-lg bg-stone-50 dark:bg-forest-800/80 border border-stone-200 dark:border-forest-700/60 text-forest-900 dark:text-ivory-100"
                  title="Duration in minutes"
                />
                <span className="text-[11px] text-stone-400 font-mono">min</span>
              </div>

              {/* Reorder Buttons */}
              <div className="flex items-center border border-stone-200 dark:border-forest-700/60 rounded-lg overflow-hidden">
                <button
                  type="button"
                  onClick={() => handleMoveUp(index)}
                  disabled={index === 0}
                  className="p-1.5 text-stone-400 hover:text-forest-900 dark:hover:text-ivory-100 hover:bg-stone-100 dark:hover:bg-forest-800/60 disabled:opacity-30 disabled:pointer-events-none transition"
                  title="Move Up"
                  aria-label="Move Step Up"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleMoveDown(index)}
                  disabled={index === steps.length - 1}
                  className="p-1.5 text-stone-400 hover:text-forest-900 dark:hover:text-ivory-100 hover:bg-stone-100 dark:hover:bg-forest-800/60 disabled:opacity-30 disabled:pointer-events-none transition border-l border-stone-200 dark:border-forest-700/60"
                  title="Move Down"
                  aria-label="Move Step Down"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Remove Step */}
              <button
                type="button"
                onClick={() => handleRemoveStep(step.id)}
                className="p-1.5 text-stone-400 hover:text-rose-500 hover:bg-rose-500/10 rounded-lg transition"
                title="Remove Step"
                aria-label="Remove Step"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Add New Step Form */}
      <div className="p-3.5 rounded-xl bg-stone-50/70 dark:bg-forest-800/40 border border-dashed border-stone-300 dark:border-forest-700/60 space-y-3">
        <span className="text-xs font-semibold text-forest-800 dark:text-ivory-200 flex items-center gap-1.5">
          <Plus className="w-3.5 h-3.5 text-sage-600 dark:text-sage-400" /> Append New Protocol Step
        </span>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
          <div className="sm:col-span-2">
            <Input
              placeholder="e.g. Cold Shower & Thermal Shock"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              className="text-xs"
            />
          </div>
          <div>
            <Input
              type="number"
              min="1"
              max="240"
              placeholder="Duration (m)"
              value={newDuration}
              onChange={(e) => setNewDuration(e.target.value)}
              className="text-xs font-mono"
            />
          </div>
          <div>
            <Button
              type="button"
              variant="secondary"
              onClick={handleAddStep}
              className="w-full h-10 text-xs"
              icon={Plus}
            >
              Add Step
            </Button>
          </div>
        </div>

        <Input
          placeholder="Brief execution notes / trigger cue (optional)"
          value={newDescription}
          onChange={(e) => setNewDescription(e.target.value)}
          className="text-xs"
        />
      </div>
    </div>
  )
}
