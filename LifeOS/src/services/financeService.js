import { api } from './api.js'
import { auth } from './firebase.js'

const TX_STORAGE_KEY = 'lifeos_finance_txs_db'
const BG_STORAGE_KEY = 'lifeos_finance_budgets_db'

const INITIAL_TXS = [
  { id: 'tx-1', title: 'Consulting Retainer & Engineering Equity', amount: 8500, type: 'income', category: 'Consulting', date: '2026-11-20', account: 'Business Vault' },
  { id: 'tx-2', title: 'LifeOS Cloud Infrastructure & Hosting', amount: 240, type: 'expense', category: 'Technology', date: '2026-11-22', account: 'Corporate Card' },
  { id: 'tx-3', title: 'High-Performance Nutrition & Supplements', amount: 380, type: 'expense', category: 'Health', date: '2026-11-23', account: 'Checking' },
  { id: 'tx-4', title: 'Software Subscriptions & Developer Tooling', amount: 150, type: 'expense', category: 'Software', date: '2026-11-25', account: 'Corporate Card' },
  { id: 'tx-5', title: 'Dividend Distribution & Yield', amount: 1250, type: 'income', category: 'Investments', date: '2026-11-26', account: 'Investment Portfolio' },
]

const INITIAL_BUDGETS = [
  { id: 'bg-tech', category: 'Technology', allocated: 500, spent: 240, period: 'monthly' },
  { id: 'bg-health', category: 'Health', allocated: 600, spent: 380, period: 'monthly' },
  { id: 'bg-software', category: 'Software', allocated: 300, spent: 150, period: 'monthly' },
  { id: 'bg-lifestyle', category: 'Lifestyle', allocated: 1000, spent: 420, period: 'monthly' },
]

function getStoredTxs() {
  try {
    const raw = localStorage.getItem(TX_STORAGE_KEY)
    if (!raw) {
      localStorage.setItem(TX_STORAGE_KEY, JSON.stringify(INITIAL_TXS))
      return INITIAL_TXS
    }
    return JSON.parse(raw)
  } catch {
    return INITIAL_TXS
  }
}

function getStoredBudgets() {
  try {
    const raw = localStorage.getItem(BG_STORAGE_KEY)
    if (!raw) {
      localStorage.setItem(BG_STORAGE_KEY, JSON.stringify(INITIAL_BUDGETS))
      return INITIAL_BUDGETS
    }
    return JSON.parse(raw)
  } catch {
    return INITIAL_BUDGETS
  }
}

export const financeService = {
  async getTransactions(params = {}) {
    const local = getStoredTxs()
    if (auth.currentUser) {
      try {
        const res = await api.get('/finance/transactions', { params })
        if (res.data?.status === 'success' && Array.isArray(res.data?.data?.transactions)) {
          localStorage.setItem(TX_STORAGE_KEY, JSON.stringify(res.data.data.transactions))
          return res.data.data.transactions
        }
      } catch {}
    }
    return local
  },

  async createTransaction(data) {
    const local = getStoredTxs()
    const newTx = {
      id: `tx-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 6)}`,
      title: data.title || 'Transaction',
      amount: Number(data.amount) || 0,
      type: data.type === 'income' ? 'income' : 'expense',
      category: data.category || 'General',
      date: data.date || new Date().toISOString().split('T')[0],
      account: data.account || 'Checking',
      notes: data.notes || '',
      createdAt: new Date().toISOString(),
    }
    const updated = [newTx, ...local]
    localStorage.setItem(TX_STORAGE_KEY, JSON.stringify(updated))
    window.dispatchEvent(new CustomEvent('lifeos-finance-changed'))

    if (auth.currentUser) {
      try {
        const res = await api.post('/finance/transactions', newTx)
        if (res.data?.data?.transaction) return res.data.data.transaction
      } catch {}
    }
    return newTx
  },

  async deleteTransaction(id) {
    const local = getStoredTxs()
    const filtered = local.filter((t) => t.id !== id)
    localStorage.setItem(TX_STORAGE_KEY, JSON.stringify(filtered))
    window.dispatchEvent(new CustomEvent('lifeos-finance-changed'))

    if (auth.currentUser) {
      try {
        await api.delete(`/finance/transactions/${id}`)
      } catch {}
    }
    return true
  },

  async getBudgets() {
    const local = getStoredBudgets()
    if (auth.currentUser) {
      try {
        const res = await api.get('/finance/budgets')
        if (res.data?.status === 'success' && Array.isArray(res.data?.data?.budgets)) {
          localStorage.setItem(BG_STORAGE_KEY, JSON.stringify(res.data.data.budgets))
          return res.data.data.budgets
        }
      } catch {}
    }
    return local
  },

  async upsertBudget(budget) {
    const local = getStoredBudgets()
    const id = budget.id || `bg-${budget.category.toLowerCase()}`
    const updated = local.filter((b) => b.id !== id)
    const newBudget = { ...budget, id }
    updated.push(newBudget)
    localStorage.setItem(BG_STORAGE_KEY, JSON.stringify(updated))

    if (auth.currentUser) {
      try {
        await api.post('/finance/budgets', newBudget)
      } catch {}
    }
    return newBudget
  },

  async getSummary() {
    const txs = await this.getTransactions()
    const budgets = await this.getBudgets()
    const totalIncome = txs.filter((t) => t.type === 'income').reduce((sum, t) => sum + (Number(t.amount) || 0), 0)
    const totalExpenses = txs.filter((t) => t.type === 'expense').reduce((sum, t) => sum + (Number(t.amount) || 0), 0)
    const netBalance = totalIncome - totalExpenses
    const savingsRate = totalIncome > 0 ? Math.round(((totalIncome - totalExpenses) / totalIncome) * 100) : 0

    return {
      totalIncome,
      totalExpenses,
      netBalance,
      savingsRate,
      transactionCount: txs.length,
      budgets,
    }
  },
}
