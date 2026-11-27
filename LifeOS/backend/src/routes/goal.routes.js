import { Router } from 'express'
import { authenticate } from '../middleware/authenticate.js'
import {
  getGoals,
  getGoalById,
  createGoal,
  updateGoal,
  deleteGoal,
  batchMigrateGoals,
} from '../controllers/goal.controller.js'

const router = Router()

router.use(authenticate)

router.route('/')
  .get(getGoals)
  .post(createGoal)

router.post('/migrate', batchMigrateGoals)

router.route('/:id')
  .get(getGoalById)
  .patch(updateGoal)
  .put(updateGoal)
  .delete(deleteGoal)

export default router
