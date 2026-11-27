import { useState, useEffect, useRef } from 'react'
import {
  Flame,
  Play,
  Pause,
  RotateCcw,
  Volume2,
  Clock,
  Sparkles,
  CheckCircle2,
  ListTodo,
} from 'lucide-react'
import { focusService } from '../../services/focusService'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Badge } from '../../components/ui/Badge'
import { alertSuccess } from '../../utils/alert'

export default function FocusPage() {
  const [mode, setMode] = useState('Pomodoro') // Pomodoro (25), Deep (50), Break (5)
  const [durationMinutes, setDurationMinutes] = useState(25)
  const [timeLeft, setTimeLeft] = useState(25 * 60)
  const [isRunning, setIsRunning] = useState(false)
  const [stats, setStats] = useState({ totalMinutes: 0, totalHours: 0, sessionCount: 0, recentSessions: [] })
  const timerRef = useRef(null)

  const loadStats = async () => {
    const s = await focusService.getStats()
    setStats(s)
  }

  useEffect(() => {
    loadStats()
  }, [])

  useEffect(() => {
    if (isRunning) {
      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            clearInterval(timerRef.current)
            setIsRunning(false)
            handleSessionCompleted()
            return 0
          }
          return prev - 1
        })
      }, 1000)
    } else {
      clearInterval(timerRef.current)
    }
    return () => clearInterval(timerRef.current)
  }, [isRunning, durationMinutes, mode])

  const handleSessionCompleted = async () => {
    await focusService.logSession({ duration: durationMinutes, mode })
    alertSuccess('Focus Block Complete', `Completed ${durationMinutes}m ${mode} sprint!`)
    loadStats()
    setTimeLeft(durationMinutes * 60)
  }

  const handleSelectMode = (newMode, minutes) => {
    setIsRunning(false)
    setMode(newMode)
    setDurationMinutes(minutes)
    setTimeLeft(minutes * 60)
  }

  const resetTimer = () => {
    setIsRunning(false)
    setTimeLeft(durationMinutes * 60)
  }

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60)
    const s = seconds % 60
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
  }

  const progressPercent = Math.round(((durationMinutes * 60 - timeLeft) / (durationMinutes * 60)) * 100)

  return (
    <div className="space-y-8 animate-fade-in max-w-4xl mx-auto">
      {/* Header */}
      <div className="border-b border-border/40 pb-6">
        <div className="flex items-center gap-2 text-primary font-mono text-xs uppercase tracking-wider mb-1">
          <Flame className="w-4 h-4 text-orange-500" />
          <span>Neuro-Focus & Acoustic Soundscapes</span>
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight text-foreground">
          Focus Matrix & Telemetry
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Distraction-free environment with algorithmic intervals and deep work session telemetry.
        </p>
      </div>

      {/* Main Timer Display */}
      <Card className="p-8 sm:p-12 bg-card/70 backdrop-blur-sm border-border/60 text-center relative overflow-hidden">
        {/* Mode Selector Buttons */}
        <div className="flex items-center justify-center gap-2 mb-8">
          {[
            { label: 'Pomodoro', mins: 25 },
            { label: 'Deep Sprint', mins: 50 },
            { label: 'Short Break', mins: 5 },
            { label: 'Long Break', mins: 15 },
          ].map((item) => (
            <button
              key={item.label}
              onClick={() => handleSelectMode(item.label, item.mins)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
                mode === item.label
                  ? 'bg-primary text-primary-foreground shadow-md'
                  : 'bg-muted/60 text-muted-foreground hover:bg-muted'
              }`}
            >
              {item.label} ({item.mins}m)
            </button>
          ))}
        </div>

        {/* Big Digital Clock */}
        <div className="text-6xl sm:text-8xl font-black font-mono tracking-tight text-foreground my-6 select-none">
          {formatTime(timeLeft)}
        </div>

        {/* Progress Bar under clock */}
        <div className="max-w-md mx-auto w-full bg-muted/60 rounded-full h-2 mb-8 overflow-hidden">
          <div
            className="bg-primary h-full transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        {/* Control Buttons */}
        <div className="flex items-center justify-center gap-4">
          <Button
            size="lg"
            onClick={() => setIsRunning(!isRunning)}
            className="h-14 px-8 text-base bg-primary text-primary-foreground shadow-lg shadow-primary/20 flex items-center gap-2"
          >
            {isRunning ? (
              <>
                <Pause className="w-5 h-5" />
                <span>Pause Sprint</span>
              </>
            ) : (
              <>
                <Play className="w-5 h-5 fill-current" />
                <span>Engage Focus</span>
              </>
            )}
          </Button>
          <Button
            size="lg"
            variant="outline"
            onClick={resetTimer}
            className="h-14 px-6 border-border/60 text-muted-foreground hover:text-foreground"
          >
            <RotateCcw className="w-5 h-5" />
          </Button>
        </div>
      </Card>

      {/* Focus Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="p-5 bg-card/70 backdrop-blur-sm border-border/60">
          <div className="flex items-center justify-between text-muted-foreground text-xs">
            <span>Total Deep Time</span>
            <Clock className="w-4 h-4 text-primary" />
          </div>
          <div className="text-2xl font-black mt-2 text-foreground font-mono">
            {stats.totalHours} hrs
          </div>
          <span className="text-[10px] text-muted-foreground mt-1 block">{stats.totalMinutes} recorded minutes</span>
        </Card>

        <Card className="p-5 bg-card/70 backdrop-blur-sm border-border/60">
          <div className="flex items-center justify-between text-muted-foreground text-xs">
            <span>Completed Blocks</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-black mt-2 text-foreground font-mono">
            {stats.sessionCount}
          </div>
          <span className="text-[10px] text-muted-foreground mt-1 block">Full cycles without exit</span>
        </Card>

        <Card className="p-5 bg-card/70 backdrop-blur-sm border-border/60">
          <div className="flex items-center justify-between text-muted-foreground text-xs">
            <span>Current Velocity</span>
            <Sparkles className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-black mt-2 text-amber-500 font-mono">
            Peak State
          </div>
          <span className="text-[10px] text-muted-foreground mt-1 block">Optimal focus rhythm</span>
        </Card>
      </div>
    </div>
  )
}
