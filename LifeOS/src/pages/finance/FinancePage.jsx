import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  DollarSign,
  TrendingUp,
  TrendingDown,
  Wallet,
  Plus,
  ArrowUpRight,
  ArrowDownLeft,
  PieChart,
  Trash2,
} from 'lucide-react'
import { financeService } from '../../services/financeService'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Badge } from '../../components/ui/Badge'
import { ProgressBar } from '../../components/ui/ProgressBar'
import { Modal } from '../../components/ui/Modal'
import { Input } from '../../components/ui/Input'
import { alertConfirm, alertSuccess, alertError } from '../../utils/alert'

export default function FinancePage({ filterType = null }) {
  const [summary, setSummary] = useState(null)
  const [transactions, setTransactions] = useState([])
  const [loading, setLoading] = useState(true)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [newTx, setNewTx] = useState({
    title: '',
    amount: '',
    type: filterType || 'expense',
    category: 'General',
    account: 'Checking',
    date: new Date().toISOString().split('T')[0],
  })

  const loadData = async () => {
    try {
      setLoading(true)
      const [sum, txs] = await Promise.all([
        financeService.getSummary(),
        financeService.getTransactions(),
      ])
      setSummary(sum)
      setTransactions(txs)
    } catch {
      alertError('Failed to load financial telemetry.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
    const handleChanged = () => loadData()
    window.addEventListener('lifeos-finance-changed', handleChanged)
    return () => window.removeEventListener('lifeos-finance-changed', handleChanged)
  }, [])

  const handleCreateTx = async (e) => {
    e.preventDefault()
    if (!newTx.title.trim() || !newTx.amount) return
    try {
      await financeService.createTransaction(newTx)
      setIsModalOpen(false)
      setNewTx({
        title: '',
        amount: '',
        type: filterType || 'expense',
        category: 'General',
        account: 'Checking',
        date: new Date().toISOString().split('T')[0],
      })
      alertSuccess('Transaction Recorded', 'Financial ledger updated.')
      loadData()
    } catch (err) {
      alertError('Failed to record', err.message)
    }
  }

  const handleDelete = async (id, title) => {
    const confirmed = await alertConfirm('Delete Transaction?', `Remove "${title}" from ledger?`)
    if (confirmed) {
      await financeService.deleteTransaction(id)
      alertSuccess('Deleted', 'Ledger entry removed.')
      loadData()
    }
  }

  const displayedTxs = filterType
    ? transactions.filter((t) => t.type === filterType)
    : transactions

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border/40 pb-6">
        <div>
          <div className="flex items-center gap-2 text-primary font-mono text-xs uppercase tracking-wider mb-1">
            <DollarSign className="w-4 h-4" />
            <span>Financial Telemetry & Capital Allocation</span>
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-foreground">
            {filterType === 'income'
              ? 'Income Streams'
              : filterType === 'expense'
              ? 'Operational Expenses'
              : 'Financial Overview'}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Real-time cashflow radar, capital burn rates, envelope budgets, and automated savings targets.
          </p>
        </div>
        <Button
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-2 bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg shadow-primary/20"
        >
          <Plus className="w-4 h-4" />
          <span>Record Transaction</span>
        </Button>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-5 bg-card/70 backdrop-blur-sm border-border/60">
          <div className="flex items-center justify-between text-muted-foreground text-xs">
            <span>Net Liquid Balance</span>
            <Wallet className="w-4 h-4 text-primary" />
          </div>
          <div className="text-2xl font-black mt-2 text-foreground font-mono">
            ${summary?.netBalance?.toLocaleString() || '0.00'}
          </div>
          <span className="text-[10px] text-muted-foreground mt-1 block">Live aggregated assets</span>
        </Card>

        <Card className="p-5 bg-card/70 backdrop-blur-sm border-border/60">
          <div className="flex items-center justify-between text-muted-foreground text-xs">
            <span>Monthly Inflow</span>
            <TrendingUp className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-black mt-2 text-emerald-500 font-mono">
            +${summary?.totalIncome?.toLocaleString() || '0.00'}
          </div>
          <span className="text-[10px] text-muted-foreground mt-1 block">Active & passive yield</span>
        </Card>

        <Card className="p-5 bg-card/70 backdrop-blur-sm border-border/60">
          <div className="flex items-center justify-between text-muted-foreground text-xs">
            <span>Operational Burn</span>
            <TrendingDown className="w-4 h-4 text-rose-500" />
          </div>
          <div className="text-2xl font-black mt-2 text-rose-500 font-mono">
            -${summary?.totalExpenses?.toLocaleString() || '0.00'}
          </div>
          <span className="text-[10px] text-muted-foreground mt-1 block">Categorized expenditure</span>
        </Card>

        <Card className="p-5 bg-card/70 backdrop-blur-sm border-border/60">
          <div className="flex items-center justify-between text-muted-foreground text-xs">
            <span>Savings Efficiency</span>
            <PieChart className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-black mt-2 text-amber-500 font-mono">
            {summary?.savingsRate || 0}%
          </div>
          <span className="text-[10px] text-muted-foreground mt-1 block">Target threshold: &gt; 40%</span>
        </Card>
      </div>

      {/* Quick Nav Pills */}
      <div className="flex items-center gap-2 border-b border-border/40 pb-3 overflow-x-auto">
        <Link
          to="/finance"
          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
            !filterType ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted'
          }`}
        >
          All Activity
        </Link>
        <Link
          to="/finance/income"
          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
            filterType === 'income' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted'
          }`}
        >
          Income Streams
        </Link>
        <Link
          to="/finance/expenses"
          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
            filterType === 'expense' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted'
          }`}
        >
          Expenses
        </Link>
        <Link
          to="/finance/budget"
          className="px-3 py-1.5 rounded-lg text-xs font-medium text-muted-foreground hover:bg-muted transition-all"
        >
          Budget Allocations
        </Link>
        <Link
          to="/finance/savings"
          className="px-3 py-1.5 rounded-lg text-xs font-medium text-muted-foreground hover:bg-muted transition-all"
        >
          Savings Vaults
        </Link>
      </div>

      {/* Ledger Feed & Budgets Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Transactions Table */}
        <Card className="lg:col-span-2 p-6 bg-card/70 backdrop-blur-sm border-border/60">
          <h3 className="text-lg font-bold text-foreground mb-4">Transaction Ledger</h3>
          <div className="space-y-3">
            {displayedTxs.map((tx) => (
              <div
                key={tx.id}
                className="flex items-center justify-between p-3.5 rounded-xl border border-border/40 hover:border-primary/40 bg-card/50 transition-all group"
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      tx.type === 'income' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-rose-500/10 text-rose-500'
                    }`}
                  >
                    {tx.type === 'income' ? (
                      <ArrowDownLeft className="w-4 h-4" />
                    ) : (
                      <ArrowUpRight className="w-4 h-4" />
                    )}
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-foreground">{tx.title}</h4>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
                      <span className="font-mono">{tx.date}</span>
                      <span>•</span>
                      <span>{tx.account}</span>
                      <span>•</span>
                      <Badge variant="outline" className="text-[10px] py-0 px-1.5">
                        {tx.category}
                      </Badge>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <span
                    className={`font-mono text-sm font-bold ${
                      tx.type === 'income' ? 'text-emerald-500' : 'text-foreground'
                    }`}
                  >
                    {tx.type === 'income' ? '+' : '-'}${Number(tx.amount).toLocaleString()}
                  </span>
                  <button
                    onClick={() => handleDelete(tx.id, tx.title)}
                    className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive transition-all p-1"
                    title="Delete transaction"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}

            {displayedTxs.length === 0 && (
              <div className="text-center py-12 text-xs text-muted-foreground border border-dashed border-border/60 rounded-xl">
                No transactions recorded in this view.
              </div>
            )}
          </div>
        </Card>

        {/* Budget Envelopes */}
        <div className="space-y-4">
          <h3 className="text-lg font-bold text-foreground">Envelope Budgets</h3>
          <div className="space-y-3">
            {(summary?.budgets || []).map((bg) => {
              const pct = Math.min(100, Math.round((bg.spent / (bg.allocated || 1)) * 100))
              return (
                <Card key={bg.id} className="p-4 bg-card/70 backdrop-blur-sm border-border/60">
                  <div className="flex items-center justify-between text-xs font-semibold mb-1">
                    <span className="text-foreground">{bg.category}</span>
                    <span className="font-mono text-muted-foreground">
                      ${bg.spent} / ${bg.allocated}
                    </span>
                  </div>
                  <ProgressBar value={pct} className="h-2 mt-2" />
                  <div className="flex justify-between items-center text-[10px] text-muted-foreground mt-2">
                    <span>{pct}% utilized</span>
                    <span>${Math.max(0, bg.allocated - bg.spent)} remaining</span>
                  </div>
                </Card>
              )
            })}
          </div>
        </div>
      </div>

      {/* New Transaction Modal */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Record Ledger Transaction">
        <form onSubmit={handleCreateTx} className="space-y-4">
          <div>
            <label className="text-xs font-medium text-foreground block mb-1">Transaction Description</label>
            <Input
              required
              value={newTx.title}
              onChange={(e) => setNewTx({ ...newTx, title: e.target.value })}
              placeholder="e.g. AWS Cloud Infrastructure Billing"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium text-foreground block mb-1">Type</label>
              <select
                className="w-full bg-background border border-border/60 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                value={newTx.type}
                onChange={(e) => setNewTx({ ...newTx, type: e.target.value })}
              >
                <option value="expense">Expense</option>
                <option value="income">Income</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-foreground block mb-1">Amount ($)</label>
              <Input
                required
                type="number"
                min="0"
                step="0.01"
                value={newTx.amount}
                onChange={(e) => setNewTx({ ...newTx, amount: e.target.value })}
                placeholder="150.00"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium text-foreground block mb-1">Category</label>
              <Input
                value={newTx.category}
                onChange={(e) => setNewTx({ ...newTx, category: e.target.value })}
                placeholder="Technology / Health / Salary"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-foreground block mb-1">Account</label>
              <Input
                value={newTx.account}
                onChange={(e) => setNewTx({ ...newTx, account: e.target.value })}
                placeholder="Checking / Corporate Card"
              />
            </div>
          </div>
          <div>
            <label className="text-xs font-medium text-foreground block mb-1">Date</label>
            <Input
              type="date"
              value={newTx.date}
              onChange={(e) => setNewTx({ ...newTx, date: e.target.value })}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" className="bg-primary text-primary-foreground">
              Save Transaction
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
