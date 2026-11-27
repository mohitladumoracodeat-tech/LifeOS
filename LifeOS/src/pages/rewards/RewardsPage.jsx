import { Award, Zap, Trophy, Shield, Star, Sparkles } from 'lucide-react'
import { Card } from '../../components/ui/Card'
import { Badge } from '../../components/ui/Badge'
import { ProgressBar } from '../../components/ui/ProgressBar'

export default function RewardsPage() {
  const level = 12
  const currentXP = 2840
  const nextLevelXP = 3500
  const progressPct = Math.round((currentXP / nextLevelXP) * 100)

  const badges = [
    {
      id: 'b-1',
      title: 'Circadian Master',
      desc: 'Executed morning routine 14 days in a row without disruption.',
      unlocked: true,
      xp: '+500 XP',
      icon: Award,
      color: 'text-amber-500 bg-amber-500/10',
    },
    {
      id: 'b-2',
      title: 'Deep Matrix Focus',
      desc: 'Accumulated over 20 hours of distraction-free Pomodoro sprints.',
      unlocked: true,
      xp: '+400 XP',
      icon: Zap,
      color: 'text-indigo-400 bg-indigo-500/10',
    },
    {
      id: 'b-3',
      title: 'High-Impact Closer',
      desc: 'Cleared 50 high-priority tasks in under 30 days.',
      unlocked: true,
      xp: '+600 XP',
      icon: Trophy,
      color: 'text-emerald-500 bg-emerald-500/10',
    },
    {
      id: 'b-4',
      title: 'Financial Sentinel',
      desc: 'Sustained greater than 40% monthly savings rate for 3 consecutive months.',
      unlocked: false,
      xp: '+800 XP',
      icon: Shield,
      color: 'text-muted-foreground bg-muted',
    },
  ]

  return (
    <div className="space-y-8 animate-fade-in max-w-4xl mx-auto">
      {/* Header */}
      <div className="border-b border-border/40 pb-6">
        <div className="flex items-center gap-2 text-primary font-mono text-xs uppercase tracking-wider mb-1">
          <Trophy className="w-4 h-4 text-amber-500" />
          <span>Gamification & Performance Milestones</span>
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight text-foreground">
          Matrix XP & Gamification
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Experience points, level progression, and system achievement badges.
        </p>
      </div>

      {/* Level Progression Card */}
      <Card className="p-8 bg-card/70 backdrop-blur-sm border-border/60">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <div>
            <span className="text-xs font-mono uppercase text-primary font-bold">Current Operator Tier</span>
            <div className="text-4xl font-black text-foreground mt-1">Level {level} Architect</div>
          </div>
          <Badge className="bg-primary/10 text-primary border-primary/20 text-sm px-3 py-1 font-mono">
            {currentXP} / {nextLevelXP} XP
          </Badge>
        </div>
        <ProgressBar value={progressPct} className="h-4 rounded-full" />
        <div className="flex justify-between items-center text-xs text-muted-foreground mt-3 font-mono">
          <span>{progressPct}% towards Level {level + 1}</span>
          <span>{nextLevelXP - currentXP} XP remaining</span>
        </div>
      </Card>

      {/* Badges Grid */}
      <div className="space-y-4">
        <h2 className="text-lg font-bold text-foreground">Unlocked Achievements & Badges</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {badges.map((b) => {
            const Icon = b.icon
            return (
              <Card
                key={b.id}
                className={`p-5 backdrop-blur-sm border transition-all ${
                  b.unlocked
                    ? 'bg-card/70 border-border/60 hover:border-primary/40'
                    : 'bg-muted/20 border-dashed border-border/40 opacity-60'
                }`}
              >
                <div className="flex items-start gap-4">
                  <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${b.color}`}>
                    <Icon className="w-6 h-6" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <h4 className="text-base font-bold text-foreground">{b.title}</h4>
                      <span className="text-xs font-mono font-bold text-primary">{b.xp}</span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{b.desc}</p>
                    <div className="mt-3">
                      <span
                        className={`text-[10px] font-mono px-2 py-0.5 rounded-full ${
                          b.unlocked
                            ? 'bg-emerald-500/10 text-emerald-500 font-bold'
                            : 'bg-muted text-muted-foreground'
                        }`}
                      >
                        {b.unlocked ? 'UNLOCKED' : 'IN PROGRESS'}
                      </span>
                    </div>
                  </div>
                </div>
              </Card>
            )
          })}
        </div>
      </div>
    </div>
  )
}
