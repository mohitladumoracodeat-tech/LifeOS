import { FinanceService } from '../services/finance.service.js'
import { asyncHandler } from '../utils/asyncHandler.js'

export const getTransactions = asyncHandler(async (req, res) => {
  const transactions = await FinanceService.getUserTransactions(req.user.uid, req.query)
  res.status(200).json({ status: 'success', results: transactions.length, data: { transactions } })
})

export const createTransaction = asyncHandler(async (req, res) => {
  const transaction = await FinanceService.createTransaction(req.user.uid, req.body)
  res.status(201).json({ status: 'success', data: { transaction } })
})

export const updateTransaction = asyncHandler(async (req, res) => {
  const transaction = await FinanceService.updateTransaction(req.user.uid, req.params.id, req.body)
  res.status(200).json({ status: 'success', data: { transaction } })
})

export const deleteTransaction = asyncHandler(async (req, res) => {
  await FinanceService.deleteTransaction(req.user.uid, req.params.id)
  res.status(200).json({ status: 'success', message: 'Transaction removed.' })
})

export const getBudgets = asyncHandler(async (req, res) => {
  const budgets = await FinanceService.getUserBudgets(req.user.uid)
  res.status(200).json({ status: 'success', results: budgets.length, data: { budgets } })
})

export const upsertBudget = asyncHandler(async (req, res) => {
  const budget = await FinanceService.upsertBudget(req.user.uid, req.body)
  res.status(200).json({ status: 'success', data: { budget } })
})

export const getFinancialSummary = asyncHandler(async (req, res) => {
  const summary = await FinanceService.getFinancialSummary(req.user.uid)
  res.status(200).json({ status: 'success', data: { summary } })
})

export const batchMigrateFinance = asyncHandler(async (req, res) => {
  const result = await FinanceService.batchMigrate(req.user.uid, req.body)
  res.status(200).json({ status: 'success', data: result })
})
