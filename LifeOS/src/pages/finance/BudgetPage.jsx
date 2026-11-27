import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { PieChart, Plus, DollarSign } from 'lucide-react'
import { financeService } from '../../services/financeService'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { ProgressBar } from '../../components/ui/ProgressBar'
import { Modal } from '../../components/ui/Modal'
import { Input } from '../../components/ui/Input'
import { alertSuccess, alertError } from '../../utils/alert'

export default function BudgetPage() {
  const [budgets, setBudgets] = useState([])
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [newBudget, setNewBudget] = useState({ category: '', allocated: '', period: 'monthly' })

  const loadBudgets = async () => {
    const data = await financeService.getBudgets()
    setBudgets(data)
  }

  useEffect(() => {
    loadBudgets()
  }, [])

  const handleSave = async (e) => {
    e.preventDefault()
    if (!newBudget.category || !newBudget.allocated) return
    try {
      await financeService.upsertBudget({
        category: newBudget.category,
        allocated: Number(newBudget.allocated),
        spent: 0,
        period: newBudget.period,
      })
      setIsModalOpen(false)
      setNewBudget({ category: '', allocated: '', period: 'monthly' })
      alertSuccess('Budget Created', 'Envelope budget activated.')
      loadBudgets()
    } catch {
      alertError('Failed to create budget.')
    }
  }

  return (
    <div className="space-y-8 animate-fade-in max-w-4xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border/40 pb-6">
        <div>
          <div className="flex items-center gap-2 text-primary font-mono text-xs uppercase tracking-wider mb-1">
            <PieChart className="w-4 h-4" />
            <span>Budget Allocations</span>
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-foreground">
            Envelope Budgets
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Categorical spending ceilings, discretionary envelopes, and variance monitors.
          </p>
        </div>
        <Button onClick={() => setIsModalOpen(true)} className="bg-primary text-primary-foreground">
          <Plus className="w-4 h-4 mr-1.5" />
          <span>New Budget</span>
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {budgets.map((b) => {
          const pct = Math.min(100, Math.round((b.spent / (b.allocated || 1)) * 100))
          return (
            <Card key={b.id} className="p-6 bg-card/70 backdrop-blur-sm border-border/60">
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-bold text-foreground text-base">{b.category}</h3>
                <span className="text-xs font-mono text-muted-foreground uppercase">{b.period}</span>
              </div>
              <div className="flex items-baseline gap-2 mb-4">
                <span className="text-2xl font-black font-mono text-foreground">${b.spent}</span>
                <span className="text-xs text-muted-foreground font-mono">of ${b.allocated} allocated</span>
              </div>
              <ProgressBar value={pct} className="h-2.5" />
              <div className="flex justify-between items-center text-xs text-muted-foreground mt-3">
                <span>{pct}% utilized</span>
                <span className="font-semibold text-foreground">${Math.max(0, b.allocated - b.spent)} remaining</span>
              </div>
            </Card>
          )
        })}
      </div>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Create Budget Allocation">
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="text-xs font-medium text-foreground block mb-1">Category</label>
            <Input
              required
              value={newBudget.category}
              onChange={(e) => setNewBudget({ ...newBudget, category: e.target.value })}
              placeholder="e.g. Health & Nutrition"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-foreground block mb-1">Monthly Ceiling ($)</label>
            <Input
              required
              type="number"
              value={newBudget.allocated}
              onChange={(e) => setNewBudget({ ...newBudget, allocated: e.target.value })}
              placeholder="600"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" className="bg-primary text-primary-foreground">
              Save Envelope
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
