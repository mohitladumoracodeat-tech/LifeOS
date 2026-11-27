import { GoalService } from '../services/goal.service.js'
import { asyncHandler } from '../utils/asyncHandler.js'

export const getGoals = asyncHandler(async (req, res) => {
  const goals = await GoalService.getUserGoals(req.user.uid, req.query)
  res.status(200).json({ status: 'success', results: goals.length, data: { goals } })
})

export const getGoalById = asyncHandler(async (req, res) => {
  const goal = await GoalService.getUserGoalById(req.user.uid, req.params.id)
  res.status(200).json({ status: 'success', data: { goal } })
})

export const createGoal = asyncHandler(async (req, res) => {
  const goal = await GoalService.createGoal(req.user.uid, req.body)
  res.status(201).json({ status: 'success', data: { goal } })
})

export const updateGoal = asyncHandler(async (req, res) => {
  const goal = await GoalService.updateGoal(req.user.uid, req.params.id, req.body)
  res.status(200).json({ status: 'success', data: { goal } })
})

export const deleteGoal = asyncHandler(async (req, res) => {
  await GoalService.deleteGoal(req.user.uid, req.params.id)
  res.status(200).json({ status: 'success', message: 'Goal successfully removed.' })
})

export const batchMigrateGoals = asyncHandler(async (req, res) => {
  const result = await GoalService.batchMigrate(req.user.uid, req.body.goals || [])
  res.status(200).json({ status: 'success', data: result })
})
