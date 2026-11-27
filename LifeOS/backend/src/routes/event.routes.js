import { Router } from 'express'
import { authenticate } from '../middleware/authenticate.js'
import {
  getEvents,
  getEventById,
  createEvent,
  updateEvent,
  deleteEvent,
  batchMigrateEvents,
} from '../controllers/event.controller.js'

const router = Router()

router.use(authenticate)

router.route('/')
  .get(getEvents)
  .post(createEvent)

router.post('/migrate', batchMigrateEvents)

router.route('/:id')
  .get(getEventById)
  .patch(updateEvent)
  .put(updateEvent)
  .delete(deleteEvent)

export default router
