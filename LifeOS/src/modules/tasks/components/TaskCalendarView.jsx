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
  const todayStr = useMemo(() => getLocalDateString(new Date()), [])
  const [selectedDate, setSelectedDate] = useState(todayStr)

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
    const now = new Date()
    setCurrentDate(now)
    setSelectedDate(getLocalDateString(now))
  }

  // Format YYYY-MM-DD
  const formatCellDate = (dayNumber) => {
    const d = String(dayNumber).padStart(2, '0')
    const m = String(month + 1).padStart(2, '0')
    return `${year}-${m}-${d}`
  }

  const selectedDateTasks = useMemo(() => {
    return tasks.filter((t) => t.dueDate === selectedDate)
  }, [tasks, selectedDate])

  return (
    <div className="space-y-4">
      {/* Calendar Navigation Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-card border border-border shadow-subtle">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-sage-500/10 text-sage-600 dark:text-sage-400 border border-sage-500/20 flex items-center justify-center shadow-glow-sm">
            <CalendarIcon className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-foreground">
              {monthNames[month]} {year}
            </h3>
            <p className="text-xs text-muted-foreground">Scheduled task deadlines and timelines</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button size="sm" variant="secondary" onClick={goToToday}>
            Today
          </Button>
          <div className="flex items-center border border-border rounded-xl bg-muted/70 p-0.5">
            <button
              type="button"
              onClick={prevMonth}
              className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground dark:hover:text-white transition-colors"
              title="Previous Month"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={nextMonth}
              className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground dark:hover:text-white transition-colors"
              title="Next Month"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Grid & Selected Date Panel Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 items-start">
        {/* Calendar Grid (3 cols on desktop) */}
        <div className="lg:col-span-3 rounded-3xl border border-border bg-card overflow-hidden shadow-subtle">
          {/* Days of week header */}
          <div className="grid grid-cols-7 border-b border-border bg-muted/70 text-center text-xs font-semibold py-3 text-muted-foreground uppercase tracking-wider">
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
              <div key={`empty-${idx}`} className="min-h-[95px] p-2 bg-muted/70 opacity-40" />
            ))}

            {/* Month Day Cells */}
            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const dayNum = idx + 1
              const dateStr = formatCellDate(dayNum)
              const isToday = dateStr === todayStr
              const isSelected = dateStr === selectedDate
              const dayTasks = tasks.filter((t) => t.dueDate === dateStr)

              return (
                <div
                  key={dateStr}
                  onClick={() => setSelectedDate(dateStr)}
                  className={`min-h-[95px] p-2 flex flex-col justify-between transition-colors hover:bg-muted/60 dark:hover:bg-dark-surface/40 cursor-pointer group relative ${
                    isSelected
                      ? 'ring-2 ring-inset ring-sage-500 bg-sage-500/5 dark:bg-sage-500/10'
                      : isToday
                      ? 'bg-brand-500/5 dark:bg-brand-500/10'
                      : ''
                  }`}
                >
                  {/* Day Header */}
                  <div className="flex items-center justify-between mb-1">
                    <span
                      className={`text-xs font-bold font-mono w-6 h-6 rounded-full flex items-center justify-center transition-all ${
                        isSelected
                          ? 'bg-sage-600 text-white font-extrabold shadow-sm'
                          : isToday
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
                      className="opacity-0 group-hover:opacity-100 p-0.5 rounded text-muted-foreground hover:text-sage-600 transition-opacity"
                      title="Add task on this date"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Tasks Pill List for this day */}
                  <div className="space-y-1 overflow-y-auto max-h-16 custom-scroll pr-0.5">
                    {dayTasks.slice(0, 3).map((t) => {
                      const catClasses = getCategoryColor(t.category)
                      return (
                        <div
                          key={t.id}
                          className={`text-[9px] font-semibold px-1 py-0.5 rounded truncate border ${catClasses} ${
                            t.status === 'Completed' ? 'line-through opacity-60' : ''
                          }`}
                          title={t.title}
                        >
                          {t.title}
                        </div>
                      )
                    })}
                    {dayTasks.length > 3 && (
                      <span className="text-[9px] font-mono text-muted-foreground block px-1">
                        +{dayTasks.length - 3} more
                      </span>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Selected Date Agenda Panel (1 col on desktop) */}
        <div className="lg:col-span-1 rounded-3xl border border-border bg-card p-4 shadow-subtle space-y-3.5">
          <div className="flex items-center justify-between pb-3 border-b border-border">
            <div>
              <span className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground block">Selected Date</span>
              <h4 className="text-sm font-bold text-foreground">
                {selectedDate || 'No Date Selected'}
              </h4>
            </div>
            <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-full bg-muted/70 border border-border text-slate-700 dark:text-dark-text-primary">
              {selectedDateTasks.length} {selectedDateTasks.length === 1 ? 'task' : 'tasks'}
            </span>
          </div>

          <Button
            size="sm"
            variant="outline"
            className="w-full text-xs"
            icon={Plus}
            onClick={() => onCreateForDate?.(selectedDate)}
          >
            Add Task for {selectedDate}
          </Button>

          <div className="space-y-2 max-h-[380px] overflow-y-auto custom-scroll pr-1">
            {selectedDateTasks.length === 0 ? (
              <div className="p-6 text-center border border-dashed border-border rounded-2xl">
                <CalendarIcon className="w-8 h-8 text-slate-300 dark:text-dark-text-muted mx-auto mb-2 opacity-50" />
                <p className="text-xs font-medium text-muted-foreground">
                  No tasks scheduled for this date.
                </p>
                <p className="text-[10px] text-muted-foreground mt-1">
                  Click above to schedule a new task.
                </p>
              </div>
            ) : (
              selectedDateTasks.map((t) => {
                const catClasses = getCategoryColor(t.category)
                return (
                  <Link
                    key={t.id}
                    to={`/tasks/${t.id}`}
                    className="block p-3 rounded-2xl border border-border bg-muted/70 hover:border-sage-500/50 hover:shadow-subtle transition-all"
                  >
                    <div className="flex items-center justify-between gap-1 mb-1">
                      <span className={`text-[9px] font-semibold px-1.5 py-0.2 rounded border ${catClasses}`}>
                        {t.category}
                      </span>
                      <span className="text-[10px] font-mono text-muted-foreground">
                        {t.priority}
                      </span>
                    </div>
                    <h5 className={`text-xs font-bold ${t.status === 'Completed' ? 'line-through text-muted-foreground' : 'text-foreground'}`}>
                      {t.title}
                    </h5>
                    {t.startTime && (
                      <p className="text-[10px] text-muted-foreground mt-1">
                        Time: {t.startTime}
                      </p>
                    )}
                  </Link>
                )
              })
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
