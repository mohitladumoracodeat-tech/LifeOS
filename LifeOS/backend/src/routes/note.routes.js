import { Router } from 'express'
import { authenticate } from '../middleware/authenticate.js'
import {
  getNotes,
  getNoteById,
  createNote,
  updateNote,
  deleteNote,
  batchMigrateNotes,
} from '../controllers/note.controller.js'

const router = Router()

router.use(authenticate)

router.route('/')
  .get(getNotes)
  .post(createNote)

router.post('/migrate', batchMigrateNotes)

router.route('/:id')
  .get(getNoteById)
  .patch(updateNote)
  .put(updateNote)
  .delete(deleteNote)

export default router
