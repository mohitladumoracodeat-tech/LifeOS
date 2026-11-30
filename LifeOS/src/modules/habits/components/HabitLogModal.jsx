import { useState, useEffect } from 'react'
import { Plus, Minus, Check } from 'lucide-react'
import Modal from '../../../components/ui/Modal'
import Input from '../../../components/ui/Input'
import Textarea from '../../../components/ui/Textarea'
import Button from '../../../components/ui/Button'
import ProgressBar from '../../../components/ui/ProgressBar'
import { getLocalDateString } from '../../../services/habitService'

export default function HabitLogModal({
  isOpen,
  onClose,
  habit,
  initialDate = getLocalDateString(),
  onSubmit,
}) {
  const [date, setDate] = useState(initialDate)
  const targetVal = habit?.targetValue || 1
  const existingRecord = habit?.history?.[date]

  const [value, setValue] = useState(
    existingRecord ? Number(existingRecord.value) || 0 : (habit?.completedToday && date === getLocalDateString() ? targetVal : 0)
  )
  const [note, setNote] = useState(existingRecord?.note || '')
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    if (habit && isOpen) {
      const rec = habit.history?.[date]
      const currentToday = date === getLocalDateString()
      setValue(
        rec
          ? Number(rec.value) || 0
          : currentToday && habit.completedToday
          ? targetVal
          : 0
      )
      setNote(rec?.note || '')
    }
  }, [habit, date, isOpen, targetVal])

  if (!habit) return null

  const progressPct = targetVal > 0 ? Math.min(100, Math.round((value / targetVal) * 100)) : 0
  const isTargetMet = value >= targetVal

  const handleIncrement = () => setValue((prev) => prev + 1)
  const handleDecrement = () => setValue((prev) => Math.max(0, prev - 1))
  const handleSetMax = () => setValue(targetVal)
  const handleReset = () => setValue(0)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setIsSubmitting(true)
    try {
      await onSubmit(habit.id, date, value, true, note)
      onClose()
    } catch (err) {
      console.error(err)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Log Activity: ${habit.name}`}
      subtitle="Record quantitative telemetry, habit repetition counts, or qualitative notes."
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Date Selection */}
        <div>
          <Input
            label="Log Date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>

        {/* Value Controls */}
        <div className="p-4 rounded-xl bg-ivory-100/60 dark:bg-dark-surface/60 border border-forest-500/10 dark:border-dark-border space-y-4">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-forest-500/80 dark:text-dark-text-secondary">
              Progress Yield
            </span>
            <span className="font-mono text-brand-600 dark:text-brand-400 font-bold">
              {value} / {targetVal} {habit.unit} ({progressPct}%)
            </span>
          </div>

          <ProgressBar value={progressPct} color={isTargetMet ? 'emerald' : 'brand'} size="sm" />

          {/* Stepper Controls */}
          <div className="flex items-center justify-center gap-3 py-1">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              icon={Minus}
              disabled={value <= 0}
              onClick={handleDecrement}
              aria-label="Decrease value"
            />

            <input
              type="number"
              min="0"
              max="1000"
              value={value}
              onChange={(e) => setValue(Math.max(0, Number(e.target.value) || 0))}
              className="w-24 text-center font-mono text-2xl font-bold bg-white dark:bg-dark-card border border-forest-500/20 dark:border-dark-border rounded-xl py-1 text-forest-500 dark:text-white"
            />

            <Button
              type="button"
              variant="secondary"
              size="sm"
              icon={Plus}
              onClick={handleIncrement}
              aria-label="Increase value"
            />
          </div>

          <div className="flex items-center justify-center gap-2 pt-1 text-xs">
            <button
              type="button"
              onClick={handleSetMax}
              className="px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-medium hover:bg-emerald-500/20 transition"
            >
              Fill Target ({targetVal} {habit.unit})
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="px-2.5 py-1 rounded-lg bg-forest-500/10 dark:bg-dark-card text-forest-500/70 dark:text-dark-text-muted hover:bg-forest-500/20 dark:hover:bg-dark-hover transition"
            >
              Reset to 0
            </button>
          </div>
        </div>

        {/* Note / Reflection */}
        <div>
          <Textarea
            label="Daily Reflection / Qualitative Log (Optional)"
            placeholder="Record any resistance encountered, cognitive friction, or energy levels..."
            rows={3}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-dark-border/60">
          <Button type="button" variant="ghost" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" isLoading={isSubmitting} icon={Check}>
            Save Log Entry
          </Button>
        </div>
      </form>
    </Modal>
  )
}
