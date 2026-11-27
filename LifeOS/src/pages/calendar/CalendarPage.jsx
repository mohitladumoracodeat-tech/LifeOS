import { useState, useEffect } from 'react'
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Plus,
  Clock,
  MapPin,
  Tag,
  CheckCircle2,
  Trash2,
} from 'lucide-react'
import { eventService } from '../../services/eventService'
import { taskService } from '../../services/taskService'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Badge } from '../../components/ui/Badge'
import { Modal } from '../../components/ui/Modal'
import { Input } from '../../components/ui/Input'
import { alertConfirm, alertSuccess, alertError } from '../../utils/alert'

export default function CalendarPage() {
  const [events, setEvents] = useState([])
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [currentDate, setCurrentDate] = useState(new Date())
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [newEvent, setNewEvent] = useState({
    title: '',
    time: '10:00 AM',
    date: new Date().toISOString().split('T')[0],
    duration: '45m',
    type: 'Work',
    location: 'Virtual Matrix',
    description: '',
  })

  const loadData = async () => {
    try {
      setLoading(true)
      const [eventsData, tasksData] = await Promise.all([
        eventService.getEvents(),
        taskService.getTasks(),
      ])
      setEvents(eventsData)
      setTasks(tasksData)
    } catch {
      alertError('Failed to synchronize calendar telemetry.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
    const handleEventsChanged = () => loadData()
    window.addEventListener('lifeos-events-changed', handleEventsChanged)
    return () => window.removeEventListener('lifeos-events-changed', handleEventsChanged)
  }, [])

  const handleCreate = async (e) => {
    e.preventDefault()
    if (!newEvent.title.trim()) return
    try {
      await eventService.createEvent(newEvent)
      setIsModalOpen(false)
      setNewEvent({
        title: '',
        time: '10:00 AM',
        date: new Date().toISOString().split('T')[0],
        duration: '45m',
        type: 'Work',
        location: 'Virtual Matrix',
        description: '',
      })
      alertSuccess('Event Scheduled', 'Added to chronological timeline.')
      loadData()
    } catch (err) {
      alertError('Failed to schedule', err.message)
    }
  }

  const handleDelete = async (id, title) => {
    const confirmed = await alertConfirm('Cancel Event?', `Remove "${title}" from schedule?`)
    if (confirmed) {
      await eventService.deleteEvent(id)
      alertSuccess('Event Cancelled', 'Timeline updated.')
      loadData()
    }
  }

  const nextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1))
  }

  const prevMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1))
  }

  const year = currentDate.getFullYear()
  const month = currentDate.getMonth()
  const monthName = currentDate.toLocaleString('default', { month: 'long' })
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const firstDayIndex = new Date(year, month, 1).getDay()

  const days = []
  for (let i = 0; i < firstDayIndex; i++) {
    days.push(null)
  }
  for (let d = 1; d <= daysInMonth; d++) {
    days.push(d)
  }

  const todayDate = new Date().getDate()
  const isCurrentMonth = new Date().getMonth() === month && new Date().getFullYear() === year

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border/40 pb-6">
        <div>
          <div className="flex items-center gap-2 text-primary font-mono text-xs uppercase tracking-wider mb-1">
            <CalendarIcon className="w-4 h-4" />
            <span>Chronological Execution Timeline</span>
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-foreground">
            Calendar & Schedule
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Consolidated timeline integrating meetings, focus blocks, routines, and task deadlines.
          </p>
        </div>
        <Button
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-2 bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg shadow-primary/20"
        >
          <Plus className="w-4 h-4" />
          <span>Schedule Event</span>
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Calendar Grid Section */}
        <Card className="lg:col-span-2 p-6 bg-card/70 backdrop-blur-sm border-border/60">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-foreground">
              {monthName} <span className="font-mono text-primary">{year}</span>
            </h2>
            <div className="flex items-center gap-1">
              <Button variant="outline" size="sm" onClick={prevMonth} className="h-8 w-8 p-0">
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <Button variant="outline" size="sm" onClick={nextMonth} className="h-8 w-8 p-0">
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {/* Weekday headers */}
          <div className="grid grid-cols-7 gap-1 text-center font-mono text-xs text-muted-foreground font-semibold mb-2">
            <div>SUN</div>
            <div>MON</div>
            <div>TUE</div>
            <div>WED</div>
            <div>THU</div>
            <div>FRI</div>
            <div>SAT</div>
          </div>

          {/* Month grid */}
          <div className="grid grid-cols-7 gap-2">
            {days.map((day, idx) => {
              const isToday = isCurrentMonth && day === todayDate
              return (
                <div
                  key={idx}
                  className={`min-h-[72px] sm:min-h-[88px] p-2 rounded-xl border transition-all flex flex-col justify-between ${
                    day === null
                      ? 'border-transparent bg-transparent'
                      : isToday
                      ? 'bg-primary/10 border-primary text-foreground font-bold shadow-sm'
                      : 'bg-card/40 border-border/40 hover:border-primary/30 text-foreground'
                  }`}
                >
                  {day && (
                    <>
                      <span className={`text-xs font-mono ${isToday ? 'text-primary font-bold' : 'text-muted-foreground'}`}>
                        {day}
                      </span>
                      {isToday && (
                        <div className="mt-1">
                          <span className="text-[10px] bg-primary text-primary-foreground font-semibold px-1.5 py-0.5 rounded-full inline-block">
                            Today
                          </span>
                        </div>
                      )}
                    </>
                  )}
                </div>
              )
            })}
          </div>
        </Card>

        {/* Upcoming Events Feed */}
        <div className="space-y-4">
          <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
            <Clock className="w-4 h-4 text-primary" />
            <span>Scheduled Blocks ({events.length})</span>
          </h2>

          <div className="space-y-3">
            {events.map((ev) => (
              <Card
                key={ev.id}
                className="p-4 bg-card/70 backdrop-blur-sm border-border/60 hover:border-primary/40 transition-all group"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <Badge variant="outline" className="text-[10px] bg-primary/10 text-primary border-primary/20">
                        {ev.type}
                      </Badge>
                      <span className="text-xs font-mono text-primary font-semibold">{ev.time}</span>
                      <span className="text-xs text-muted-foreground font-mono">({ev.duration})</span>
                    </div>
                    <h4 className="text-sm font-bold text-foreground">{ev.title}</h4>
                    {ev.location && (
                      <div className="flex items-center gap-1 text-xs text-muted-foreground mt-1.5">
                        <MapPin className="w-3.5 h-3.5 text-muted-foreground" />
                        <span>{ev.location}</span>
                      </div>
                    )}
                  </div>
                  <button
                    onClick={() => handleDelete(ev.id, ev.title)}
                    className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive transition-all p-1"
                    title="Cancel event"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </Card>
            ))}

            {events.length === 0 && (
              <div className="text-center py-8 border border-dashed border-border/60 rounded-xl text-muted-foreground text-xs">
                No events scheduled. Click "Schedule Event" above.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Schedule Event Modal */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Schedule New Chronological Block">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="text-xs font-medium text-foreground block mb-1">Event Title</label>
            <Input
              required
              value={newEvent.title}
              onChange={(e) => setNewEvent({ ...newEvent, title: e.target.value })}
              placeholder="e.g. Deep Work Architecture Sprint"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium text-foreground block mb-1">Scheduled Time</label>
              <Input
                value={newEvent.time}
                onChange={(e) => setNewEvent({ ...newEvent, time: e.target.value })}
                placeholder="10:00 AM"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-foreground block mb-1">Duration</label>
              <Input
                value={newEvent.duration}
                onChange={(e) => setNewEvent({ ...newEvent, duration: e.target.value })}
                placeholder="45m"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium text-foreground block mb-1">Category Type</label>
              <select
                className="w-full bg-background border border-border/60 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                value={newEvent.type}
                onChange={(e) => setNewEvent({ ...newEvent, type: e.target.value })}
              >
                <option value="Work">Work</option>
                <option value="Health">Health</option>
                <option value="Learning">Learning</option>
                <option value="Strategy">Strategy</option>
                <option value="Personal">Personal</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-foreground block mb-1">Location / Context</label>
              <Input
                value={newEvent.location}
                onChange={(e) => setNewEvent({ ...newEvent, location: e.target.value })}
                placeholder="Virtual Matrix / Office"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" className="bg-primary text-primary-foreground">
              Confirm Schedule
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
