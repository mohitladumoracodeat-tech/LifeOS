import admin, { db, isFirebaseInitialized } from '../config/firebaseAdmin.js'
import { env } from '../config/env.js'
import { AppError } from '../utils/AppError.js'

const inMemoryTransactions = new Map()
const inMemoryBudgets = new Map()

export class FinanceService {
  static resetTestStore() {
    inMemoryTransactions.clear()
    inMemoryBudgets.clear()
  }

  static normalizeTimestamps(item) {
    if (!item) return null
    return {
      ...item,
      createdAt: item.createdAt?.toDate ? item.createdAt.toDate().toISOString() : item.createdAt || new Date().toISOString(),
      updatedAt: item.updatedAt?.toDate ? item.updatedAt.toDate().toISOString() : item.updatedAt || new Date().toISOString(),
    }
  }

  // --- Transactions (Income & Expenses) ---
  static async getUserTransactions(uid, query = {}) {
    if (env.NODE_ENV === 'test' || !isFirebaseInitialized || !db) {
      let txs = Array.from(inMemoryTransactions.values()).filter((t) => t.uid === uid)
      if (query.type) txs = txs.filter((t) => t.type === query.type)
      if (query.category) txs = txs.filter((t) => t.category === query.category)
      return txs.sort((a, b) => new Date(b.date || b.createdAt) - new Date(a.date || a.createdAt))
    }

    try {
      const snapshot = await db.collection('users').doc(uid).collection('transactions').get()
      let txs = snapshot.docs.map((doc) => this.normalizeTimestamps({ id: doc.id, ...doc.data() }))
      if (query.type) txs = txs.filter((t) => t.type === query.type)
      if (query.category) txs = txs.filter((t) => t.category === query.category)
      return txs.sort((a, b) => new Date(b.date || b.createdAt) - new Date(a.date || a.createdAt))
    } catch (error) {
      console.error(`[FinanceService] Failed to fetch transactions for ${uid}:`, error.message)
      throw new AppError('Unable to retrieve transactions from database.', 503)
    }
  }

  static async createTransaction(uid, data) {
    const nowIso = new Date().toISOString()
    const id = data.id || `tx-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 7)}`

    const txRecord = {
      id,
      uid,
      title: (data.title || 'Transaction').trim(),
      amount: Number(data.amount) || 0,
      type: data.type === 'income' ? 'income' : 'expense',
      category: data.category || (data.type === 'income' ? 'Salary' : 'General'),
      date: data.date || nowIso.split('T')[0],
      account: data.account || 'Checking',
      notes: data.notes || '',
      createdAt: data.createdAt || nowIso,
      updatedAt: nowIso,
    }

    if (env.NODE_ENV === 'test' || !isFirebaseInitialized || !db) {
      inMemoryTransactions.set(`${uid}:${id}`, txRecord)
      return txRecord
    }

    try {
      await db.collection('users').doc(uid).collection('transactions').doc(id).set({
        ...txRecord,
        createdAt: admin.firestore.Timestamp.fromDate(new Date(txRecord.createdAt)),
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      })
      return txRecord
    } catch (error) {
      console.error(`[FinanceService] Failed to create transaction:`, error.message)
      throw new AppError('Database write failed during transaction creation.', 503)
    }
  }

  static async updateTransaction(uid, txId, updates) {
    const nowIso = new Date().toISOString()
    let existing = null

    if (env.NODE_ENV === 'test' || !isFirebaseInitialized || !db) {
      existing = inMemoryTransactions.get(`${uid}:${txId}`)
      if (!existing) throw new AppError('Transaction not found.', 404)
      const updated = { ...existing, ...updates, updatedAt: nowIso }
      inMemoryTransactions.set(`${uid}:${txId}`, updated)
      return updated
    }

    try {
      const docRef = db.collection('users').doc(uid).collection('transactions').doc(txId)
      const doc = await docRef.get()
      if (!doc.exists) throw new AppError('Transaction not found.', 404)
      const updated = { ...doc.data(), id: doc.id, ...updates, updatedAt: nowIso }
      const firestoreUpdates = { ...updates, updatedAt: admin.firestore.FieldValue.serverTimestamp() }
      delete firestoreUpdates.id
      delete firestoreUpdates.uid
      await docRef.update(firestoreUpdates)
      return updated
    } catch (error) {
      if (error instanceof AppError) throw error
      throw new AppError('Database update failed.', 503)
    }
  }

  static async deleteTransaction(uid, txId) {
    if (env.NODE_ENV === 'test' || !isFirebaseInitialized || !db) {
      inMemoryTransactions.delete(`${uid}:${txId}`)
      return { success: true }
    }

    try {
      await db.collection('users').doc(uid).collection('transactions').doc(txId).delete()
      return { success: true }
    } catch (error) {
      throw new AppError('Database delete failed.', 503)
    }
  }

  // --- Budgets ---
  static async getUserBudgets(uid) {
    if (env.NODE_ENV === 'test' || !isFirebaseInitialized || !db) {
      return Array.from(inMemoryBudgets.values()).filter((b) => b.uid === uid)
    }

    try {
      const snapshot = await db.collection('users').doc(uid).collection('budgets').get()
      return snapshot.docs.map((doc) => this.normalizeTimestamps({ id: doc.id, ...doc.data() }))
    } catch (error) {
      throw new AppError('Failed to fetch budgets.', 503)
    }
  }

  static async upsertBudget(uid, data) {
    const nowIso = new Date().toISOString()
    const id = data.id || `bg-${data.category?.toLowerCase() || 'general'}`

    const budgetRecord = {
      id,
      uid,
      category: data.category || 'General',
      allocated: Number(data.allocated) || 0,
      spent: Number(data.spent) || 0,
      period: data.period || 'monthly',
      updatedAt: nowIso,
    }

    if (env.NODE_ENV === 'test' || !isFirebaseInitialized || !db) {
      inMemoryBudgets.set(`${uid}:${id}`, budgetRecord)
      return budgetRecord
    }

    try {
      await db.collection('users').doc(uid).collection('budgets').doc(id).set(budgetRecord, { merge: true })
      return budgetRecord
    } catch (error) {
      throw new AppError('Failed to save budget.', 503)
    }
  }

  static async getFinancialSummary(uid) {
    const txs = await this.getUserTransactions(uid)
    const budgets = await this.getUserBudgets(uid)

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
  }

  static async batchMigrate(uid, { transactions = [], budgets = [] }) {
    let tCount = 0
    let bCount = 0
    for (const t of transactions) {
      await this.createTransaction(uid, t)
      tCount++
    }
    for (const b of budgets) {
      await this.upsertBudget(uid, b)
      bCount++
    }
    return { migratedTransactions: tCount, migratedBudgets: bCount }
  }
}
