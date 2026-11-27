import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  Activity,
  Droplets,
  Moon,
  Dumbbell,
  Heart,
  Plus,
  Minus,
} from 'lucide-react'
import { healthService } from '../../services/healthService'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { ProgressBar } from '../../components/ui/ProgressBar'
import { alertSuccess } from '../../utils/alert'

export default function HealthPage() {
  const [data, setData] = useState({
    waterGlasses: 6,
    waterGoal: 8,
    sleepHours: 7.5,
    sleepQuality: 'Good',
    exerciseMinutes: 45,
    workoutType: 'Functional Strength',
    steps: 8420,
  })

  const loadData = async () => {
    const summary = await healthService.getSummary()
    if (summary.today) setData(summary.today)
  }

  useEffect(() => {
    loadData()
    const handleChanged = () => loadData()
    window.addEventListener('lifeos-health-changed', handleChanged)
    return () => window.removeEventListener('lifeos-health-changed', handleChanged)
  }, [])

  const handleAdjustWater = async (delta) => {
    const newGlasses = Math.max(0, (data.waterGlasses || 0) + delta)
    const updated = await healthService.logMetrics({ waterGlasses: newGlasses })
    setData(updated)
  }

  const handleLogExercise = async (mins) => {
    const newMinutes = (data.exerciseMinutes || 0) + mins
    const updated = await healthService.logMetrics({ exerciseMinutes: newMinutes })
    setData(updated)
    alertSuccess('Workout Logged', `Added ${mins} minutes to training total.`)
  }

  return (
    <div className="space-y-8 animate-fade-in max-w-4xl mx-auto">
      {/* Header */}
      <div className="border-b border-border/40 pb-6">
        <div className="flex items-center gap-2 text-primary font-mono text-xs uppercase tracking-wider mb-1">
          <Activity className="w-4 h-4 text-emerald-500" />
          <span>Biometric & Lifestyle Telemetry</span>
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight text-foreground">
          Health & Wellness
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Holistic biometric dashboard integrating hydration, sleep architecture, recovery, and workouts.
        </p>
      </div>

      {/* Navigation Pills */}
      <div className="flex items-center gap-2 border-b border-border/40 pb-3">
        <Link to="/health" className="px-3 py-1.5 rounded-lg text-xs font-medium bg-primary text-primary-foreground">
          Telemetry Overview
        </Link>
        <Link to="/health/water" className="px-3 py-1.5 rounded-lg text-xs font-medium text-muted-foreground hover:bg-muted">
          Hydration
        </Link>
        <Link to="/health/sleep" className="px-3 py-1.5 rounded-lg text-xs font-medium text-muted-foreground hover:bg-muted">
          Sleep Architecture
        </Link>
        <Link to="/health/exercise" className="px-3 py-1.5 rounded-lg text-xs font-medium text-muted-foreground hover:bg-muted">
          Workouts
        </Link>
      </div>

      {/* Quick Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Hydration Card */}
        <Card className="p-6 bg-card/70 backdrop-blur-sm border-border/60">
          <div className="flex items-center justify-between mb-4">
            <span className="font-bold text-foreground flex items-center gap-2">
              <Droplets className="w-5 h-5 text-blue-500" />
              Hydration Intake
            </span>
            <span className="font-mono text-xs text-muted-foreground">
              {data.waterGlasses} / {data.waterGoal} glasses
            </span>
          </div>
          <ProgressBar
            value={Math.min(100, Math.round((data.waterGlasses / (data.waterGoal || 1)) * 100))}
            className="h-3 mb-4"
          />
          <div className="flex items-center justify-center gap-3">
            <Button size="sm" variant="outline" onClick={() => handleAdjustWater(-1)}>
              <Minus className="w-4 h-4" />
            </Button>
            <span className="font-mono text-lg font-bold text-foreground">
              {data.waterGlasses * 250} ml
            </span>
            <Button size="sm" variant="outline" onClick={() => handleAdjustWater(1)}>
              <Plus className="w-4 h-4" />
            </Button>
          </div>
        </Card>

        {/* Sleep Card */}
        <Card className="p-6 bg-card/70 backdrop-blur-sm border-border/60">
          <div className="flex items-center justify-between mb-4">
            <span className="font-bold text-foreground flex items-center gap-2">
              <Moon className="w-5 h-5 text-indigo-400" />
              Sleep Quality
            </span>
            <span className="font-mono text-xs text-indigo-400 font-bold">{data.sleepQuality}</span>
          </div>
          <div className="text-3xl font-black font-mono text-foreground mb-1">
            {data.sleepHours} hrs
          </div>
          <p className="text-xs text-muted-foreground mb-4">Target: 7.5 - 8.5 hours optimal</p>
          <ProgressBar value={Math.min(100, Math.round((data.sleepHours / 8) * 100))} className="h-3" />
        </Card>

        {/* Training Card */}
        <Card className="p-6 bg-card/70 backdrop-blur-sm border-border/60">
          <div className="flex items-center justify-between mb-4">
            <span className="font-bold text-foreground flex items-center gap-2">
              <Dumbbell className="w-5 h-5 text-emerald-500" />
              Daily Workout
            </span>
            <span className="font-mono text-xs text-emerald-500 font-bold">{data.workoutType}</span>
          </div>
          <div className="text-3xl font-black font-mono text-foreground mb-1">
            {data.exerciseMinutes} min
          </div>
          <p className="text-xs text-muted-foreground mb-4">{data.steps.toLocaleString()} daily steps</p>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={() => handleLogExercise(15)} className="text-xs flex-1">
              +15m
            </Button>
            <Button size="sm" variant="outline" onClick={() => handleLogExercise(30)} className="text-xs flex-1">
              +30m
            </Button>
          </div>
        </Card>
      </div>
    </div>
  )
}
