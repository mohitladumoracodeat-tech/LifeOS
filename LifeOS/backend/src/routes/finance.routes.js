import { Router } from 'express'
import { authenticate } from '../middleware/authenticate.js'
import {
  getTransactions,
  createTransaction,
  updateTransaction,
  deleteTransaction,
  getBudgets,
  upsertBudget,
  getFinancialSummary,
  batchMigrateFinance,
} from '../controllers/finance.controller.js'

const router = Router()

router.use(authenticate)

router.get('/summary', getFinancialSummary)
router.get('/budgets', getBudgets)
router.post('/budgets', upsertBudget)
router.post('/migrate', batchMigrateFinance)

router.route('/transactions')
  .get(getTransactions)
  .post(createTransaction)

router.route('/transactions/:id')
  .patch(updateTransaction)
  .put(updateTransaction)
  .delete(deleteTransaction)

export default router
