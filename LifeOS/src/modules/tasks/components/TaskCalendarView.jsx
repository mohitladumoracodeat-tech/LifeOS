import { useState, useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  Plus,
} from 'lucide-react'
import Button from '../../../components/ui/Button'
import { getCategoryColor, getLocalDateString } from '../taskUtils'

export default function TaskCalendarView({
  tasks = [],
  onCreateForDate,
}) {
  const [currentDate, setCurrentDate] = useState(() => new Date())

  const year = currentDate.getFullYear()
  const month = currentDate.getMonth()

  const firstDayIndex = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ]

  const prevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1))
  }

  const nextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1))
  }

  const goToToday = () => {
    setCurrentDate(new Date())
  }

  // Format YYYY-MM-DD
  const formatCellDate = (dayNumber) => {
    const d = String(dayNumber).padStart(2, '0')
    const m = String(month + 1).padStart(2, '0')
    return `${year}-${m}-${d}`
  }

  const todayStr = useMemo(() => getLocalDateString(new Date()), [])

  return (
    <div className="space-y-4">
      {/* Calendar Navigation Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-white dark:bg-dark-card border border-slate-200/80 dark:border-dark-border shadow-subtle">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-brand-500/10 text-brand-500 border border-brand-500/20 flex items-center justify-center shadow-glow-sm">
            <CalendarIcon className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-dark-text-primary">
              {monthNames[month]} {year}
            </h3>
            <p className="text-xs text-slate-400">Scheduled task deadlines and timelines</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button size="sm" variant="secondary" onClick={goToToday}>
            Today
          </Button>
          <div className="flex items-center border border-slate-200 dark:border-dark-border rounded-xl bg-slate-50 dark:bg-dark-surface p-0.5">
            <button
              type="button"
              onClick={prevMonth}
              className="p-1.5 rounded-lg text-slate-600 dark:text-dark-text-secondary hover:text-slate-900 dark:hover:text-white transition-colors"
              title="Previous Month"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={nextMonth}
              className="p-1.5 rounded-lg text-slate-600 dark:text-dark-text-secondary hover:text-slate-900 dark:hover:text-white transition-colors"
              title="Next Month"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Calendar Grid */}
      <div className="rounded-3xl border border-slate-200/80 dark:border-dark-border bg-white dark:bg-dark-card overflow-hidden shadow-subtle">
        {/* Days of week header */}
        <div className="grid grid-cols-7 border-b border-slate-200/80 dark:border-dark-border bg-slate-50/70 dark:bg-dark-surface/60 text-center text-xs font-semibold py-3 text-slate-500 dark:text-dark-text-secondary uppercase tracking-wider">
          <span>Sun</span>
          <span>Mon</span>
          <span>Tue</span>
          <span>Wed</span>
          <span>Thu</span>
          <span>Fri</span>
          <span>Sat</span>
        </div>

        {/* Days grid */}
        <div className="grid grid-cols-7 auto-rows-fr divide-x divide-y divide-slate-100 dark:divide-dark-border/40">
          {/* Empty cells before 1st day */}
          {Array.from({ length: firstDayIndex }).map((_, idx) => (
            <div key={`empty-${idx}`} className="min-h-[110px] p-2 bg-slate-50/30 dark:bg-dark-surface/10 opacity-40" />
          ))}

          {/* Month Day Cells */}
          {Array.from({ length: daysInMonth }).map((_, idx) => {
            const dayNum = idx + 1
            const dateStr = formatCellDate(dayNum)
            const isToday = dateStr === todayStr
            const dayTasks = tasks.filter((t) => t.dueDate === dateStr)

            return (
              <div
                key={dateStr}
                onClick={() => onCreateForDate?.(dateStr)}
                className={`min-h-[110px] p-2 flex flex-col justify-between transition-colors hover:bg-slate-50 dark:hover:bg-dark-surface/30 cursor-pointer group relative ${
                  isToday ? 'bg-brand-500/5 dark:bg-brand-500/10' : ''
                }`}
              >
                {/* Day Header */}
                <div className="flex items-center justify-between mb-1.5">
                  <span
                    className={`text-xs font-bold font-mono w-6 h-6 rounded-full flex items-center justify-center ${
                      isToday
                        ? 'bg-brand-500 text-white shadow-glow-sm'
                        : 'text-slate-700 dark:text-dark-text-primary'
                    }`}
                  >
                    {dayNum}
                  </span>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      onCreateForDate?.(dateStr)
                    }}
                    className="opacity-0 group-hover:opacity-100 p-0.5 rounded text-slate-400 hover:text-brand-500 transition-opacity"
                    title="Add task on this date"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Tasks Pill List for this day */}
                <div className="space-y-1 overflow-y-auto max-h-20 custom-scroll pr-0.5">
                  {dayTasks.map((t) => {
                    const catClasses = getCategoryColor(t.category)
                    return (
                      <Link
                        key={t.id}
                        to={`/tasks/${t.id}`}
                        onClick={(e) => e.stopPropagation()}
                        className={`block text-[10px] font-semibold px-1.5 py-0.5 rounded truncate border transition-transform hover:scale-[1.02] ${catClasses} ${
                          t.status === 'Completed' ? 'line-through opacity-60' : ''
                        }`}
                        title={t.title}
                      >
                        {t.startTime && `${t.startTime} `}
                        {t.title}
                      </Link>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
