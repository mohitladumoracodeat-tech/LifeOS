import { useState, useMemo } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Calendar as CalendarIcon,
} from 'lucide-react'
import Card from '../../../components/ui/Card'
import Button from '../../../components/ui/Button'
import { habitService } from '../../../services/habitService'

const DAYS_OF_WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

export default function HabitCalendarView({ habit, onDayClick }) {
  const [currentYear, setCurrentYear] = useState(() => new Date().getFullYear())
  const [currentMonth, setCurrentMonth] = useState(() => new Date().getMonth()) // 0-indexed

  const monthLabel = useMemo(() => {
    return new Date(currentYear, currentMonth, 1).toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
    })
  }, [currentYear, currentMonth])

  // Previous & Next Month controls
  const handlePrevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11)
      setCurrentYear((prev) => prev - 1)
    } else {
      setCurrentMonth((prev) => prev - 1)
    }
  }

  const handleNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0)
      setCurrentYear((prev) => prev + 1)
    } else {
      setCurrentMonth((prev) => prev + 1)
    }
  }

  const handleResetToToday = () => {
    const today = new Date()
    setCurrentYear(today.getFullYear())
    setCurrentMonth(today.getMonth())
  }

  // Get calendar matrix from habitService
  const calendarDays = useMemo(() => {
    return habitService.getCalendarMatrix(habit, currentYear, currentMonth)
  }, [habit, currentYear, currentMonth])

  // Leading empty slots for proper Monday start alignment
  const leadingEmptySlots = useMemo(() => {
    const firstDay = new Date(currentYear, currentMonth, 1)
    const dayOfWeek = firstDay.getDay() // 0 = Sun
    return dayOfWeek === 0 ? 6 : dayOfWeek - 1 // Mon = 0 ... Sun = 6
  }, [currentYear, currentMonth])

  // Month Statistics
  const monthStats = useMemo(() => {
    const completedDays = calendarDays.filter((d) => d.state === 'completed').length
    const pastDays = calendarDays.filter((d) => !d.isFuture).length
    const rate = pastDays > 0 ? Math.round((completedDays / pastDays) * 100) : 0
    return {
      completedDays,
      pastDays,
      rate,
    }
  }, [calendarDays])

  return (
    <Card className="p-6 space-y-6">
      {/* Calendar Header with Navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-bold text-forest-900 dark:text-ivory-100 flex items-center gap-2">
            <CalendarIcon className="w-4 h-4 text-terracotta-600 dark:text-terracotta-400" />
            <span>Consistency Calendar</span>
          </h3>
          <p className="text-xs text-forest-700/70 dark:text-ivory-200/70 mt-0.5">
            Click any day to view details, log historical progress, or attach notes.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="ghost"
            onClick={handleResetToToday}
            className="text-xs font-mono"
          >
            Today
          </Button>

          <div className="flex items-center gap-1 bg-stone-100 dark:bg-forest-900/40 p-1 rounded-xl border border-stone-200/80 dark:border-forest-700/60">
            <button
              type="button"
              onClick={handlePrevMonth}
              className="p-1 rounded-lg text-forest-700 dark:text-ivory-200 hover:text-forest-900 dark:hover:text-ivory-100 hover:bg-white dark:hover:bg-forest-800 transition"
              title="Previous Month"
              aria-label="Previous Month"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="font-semibold text-xs px-2 min-w-[120px] text-center text-forest-900 dark:text-ivory-100 font-mono">
              {monthLabel}
            </span>
            <button
              type="button"
              onClick={handleNextMonth}
              className="p-1 rounded-lg text-forest-700 dark:text-ivory-200 hover:text-forest-900 dark:hover:text-ivory-100 hover:bg-white dark:hover:bg-forest-800 transition"
              title="Next Month"
              aria-label="Next Month"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Month Analytics Summary Bar */}
      <div className="grid grid-cols-3 gap-3 p-3 rounded-xl bg-stone-50/80 dark:bg-forest-900/30 border border-stone-200/80 dark:border-forest-700/60 text-center">
        <div>
          <span className="text-[10px] uppercase tracking-wider font-semibold text-forest-700/60 dark:text-ivory-200/60 font-mono">
            Monthly Yield
          </span>
          <p className="text-lg font-bold font-mono text-terracotta-600 dark:text-terracotta-400 mt-0.5">
            {monthStats.rate}%
          </p>
        </div>
        <div>
          <span className="text-[10px] uppercase tracking-wider font-semibold text-forest-700/60 dark:text-ivory-200/60 font-mono">
            Completed Days
          </span>
          <p className="text-lg font-bold font-mono text-sage-600 dark:text-sage-400 mt-0.5">
            {monthStats.completedDays} / {monthStats.pastDays}
          </p>
        </div>
        <div>
          <span className="text-[10px] uppercase tracking-wider font-semibold text-forest-700/60 dark:text-ivory-200/60 font-mono">
            Active Streak
          </span>
          <p className="text-lg font-bold font-mono text-amber-600 dark:text-amber-400 mt-0.5">
            🔥 {habit.streak || 0}d
          </p>
        </div>
      </div>

      {/* Days of Week Header */}
      <div className="grid grid-cols-7 gap-2 text-center text-xs font-mono font-semibold text-forest-700/60 dark:text-ivory-200/60 pb-1 border-b border-stone-200/60 dark:border-forest-700/40">
        {DAYS_OF_WEEK.map((d) => (
          <div key={d}>{d}</div>
        ))}
      </div>

      {/* Days Matrix */}
      <div className="grid grid-cols-7 gap-2">
        {/* Leading empty slots */}
        {Array.from({ length: leadingEmptySlots }).map((_, i) => (
          <div key={`empty-${i}`} className="min-h-[52px] rounded-xl bg-transparent" />
        ))}

        {/* Calendar Day Tiles */}
        {calendarDays.map((day) => {
          let tileStyle =
            'border-stone-200/80 dark:border-forest-700/60 bg-white dark:bg-forest-900/40 text-forest-800 dark:text-ivory-100'

          if (day.isToday) {
            tileStyle += ' ring-2 ring-terracotta-500 font-bold'
          }

          if (day.state === 'completed') {
            tileStyle =
              'border-sage-500/40 bg-sage-500/15 dark:bg-sage-500/20 text-sage-700 dark:text-sage-200 shadow-xs'
          } else if (day.state === 'partial') {
            tileStyle =
              'border-amber-500/40 bg-amber-500/15 text-amber-700 dark:text-amber-300 shadow-xs'
          } else if (day.state === 'paused') {
            tileStyle =
              'border-stone-300/40 dark:border-forest-700/40 bg-stone-100/50 dark:bg-forest-900/20 text-forest-700/50 dark:text-ivory-200/50'
          } else if (day.state === 'upcoming') {
            tileStyle =
              'border-dashed border-stone-200 dark:border-forest-800 bg-stone-50/40 dark:bg-forest-900/10 text-stone-400 dark:text-forest-600 cursor-default'
          } else {
            // missed
            tileStyle =
              'border-stone-200/60 dark:border-forest-700/40 bg-stone-50/60 dark:bg-forest-900/20 text-forest-700/40 dark:text-ivory-200/40 hover:border-stone-300 dark:hover:border-forest-600'
          }

          return (
            <button
              key={day.dateStr}
              type="button"
              onClick={() => onDayClick?.(day)}
              className={`p-2 rounded-xl border flex flex-col justify-between min-h-[58px] transition-all hover:scale-[1.03] text-left relative group ${tileStyle}`}
            >
              <div className="flex items-center justify-between w-full">
                <span className="font-mono text-xs font-semibold">{day.dayNumber}</span>
                {day.state === 'completed' && (
                  <CheckCircle2 className="w-3.5 h-3.5 text-sage-600 dark:text-sage-400 shrink-0" />
                )}
                {day.state === 'partial' && (
                  <span className="text-[10px] font-mono font-bold text-amber-600 dark:text-amber-400">
                    {day.value}
                  </span>
                )}
              </div>

              {day.note && (
                <div
                  className="w-1.5 h-1.5 rounded-full bg-terracotta-500 self-end mt-1"
                  title={`Note: ${day.note}`}
                />
              )}
            </button>
          )
        })}
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-stone-200/60 dark:border-forest-700/40 text-xs text-forest-700/70 dark:text-ivory-200/70">
        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-md bg-sage-500/20 border border-sage-500/40" />
            <span>Completed</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-md bg-amber-500/20 border border-amber-500/40" />
            <span>Partial</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-md bg-stone-100 dark:bg-forest-900 border border-stone-200 dark:border-forest-700" />
            <span>Missed</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-md border border-dashed border-stone-300 dark:border-forest-700" />
            <span>Upcoming</span>
          </div>
        </div>

        <span className="font-mono text-[11px] text-forest-700/60 dark:text-ivory-200/60">
          Target: {habit.targetValue || 1} {habit.unit || 'times'} / day
        </span>
      </div>
    </Card>
  )
}
