import { Shield, Sparkles, TrendingUp, Lock } from 'lucide-react'
import { Card } from '../../components/ui/Card'
import { ProgressBar } from '../../components/ui/ProgressBar'

export default function SavingsPage() {
  const vaults = [
    { id: 'v-1', name: 'Emergency Liquidity Reserve (6 Months)', target: 35000, current: 28400, apy: '4.8%' },
    { id: 'v-2', name: 'High-Yield Investment Seed Vault', target: 50000, current: 36200, apy: '8.2%' },
    { id: 'v-3', name: 'Hardware & Systems Upgrade Vault', target: 6000, current: 4800, apy: '4.5%' },
  ]

  return (
    <div className="space-y-8 animate-fade-in max-w-4xl mx-auto">
      <div className="border-b border-border/40 pb-6">
        <div className="flex items-center gap-2 text-primary font-mono text-xs uppercase tracking-wider mb-1">
          <Shield className="w-4 h-4" />
          <span>Capital Preservation & Liquidity</span>
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight text-foreground">
          Vaults & Emergency Savings
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Automated compound growth targets, emergency liquidity reserves, and high-yield allocations.
        </p>
      </div>

      <div className="space-y-4">
        {vaults.map((vault) => {
          const pct = Math.round((vault.current / vault.target) * 100)
          return (
            <Card key={vault.id} className="p-6 bg-card/70 backdrop-blur-sm border-border/60">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2">
                  <Lock className="w-4 h-4 text-primary" />
                  <h3 className="font-bold text-foreground text-base">{vault.name}</h3>
                </div>
                <span className="text-xs font-mono bg-emerald-500/10 text-emerald-500 px-2 py-0.5 rounded-full font-bold">
                  {vault.apy} APY
                </span>
              </div>
              <div className="flex items-baseline gap-2 mb-4">
                <span className="text-2xl font-black font-mono text-foreground">${vault.current.toLocaleString()}</span>
                <span className="text-xs text-muted-foreground font-mono">/ ${vault.target.toLocaleString()} target</span>
              </div>
              <ProgressBar value={pct} className="h-3" />
              <div className="flex justify-between items-center text-xs text-muted-foreground mt-3">
                <span>{pct}% funded</span>
                <span className="font-semibold text-primary font-mono">${(vault.target - vault.current).toLocaleString()} to reach target</span>
              </div>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
