import { Router } from 'express'
import { authenticate } from '../middleware/authenticate.js'
import {
  getJournalEntries,
  getJournalById,
  createJournalEntry,
  updateJournalEntry,
  deleteJournalEntry,
  batchMigrateJournal,
} from '../controllers/journal.controller.js'

const router = Router()

router.use(authenticate)

router.route('/')
  .get(getJournalEntries)
  .post(createJournalEntry)

router.post('/migrate', batchMigrateJournal)

router.route('/:id')
  .get(getJournalById)
  .patch(updateJournalEntry)
  .put(updateJournalEntry)
  .delete(deleteJournalEntry)

export default router
