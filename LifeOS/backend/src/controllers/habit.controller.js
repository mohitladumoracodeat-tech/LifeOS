import { HabitService } from '../services/habit.service.js'
import { asyncHandler } from '../utils/asyncHandler.js'

export const getHabits = asyncHandler(async (req, res) => {
  const habits = await HabitService.getUserHabits(req.user.uid, req.query)
  res.status(200).json({ success: true, data: { habits, count: habits.length } })
})

export const getHabitById = asyncHandler(async (req, res) => {
  const habit = await HabitService.getUserHabitById(req.user.uid, req.params.id)
  res.status(200).json({ success: true, data: { habit } })
})

export const createHabit = asyncHandler(async (req, res) => {
  const habit = await HabitService.createUserHabit(req.user.uid, req.body)
  res.status(201).json({ success: true, data: { habit } })
})

export const updateHabit = asyncHandler(async (req, res) => {
  const habit = await HabitService.updateUserHabit(req.user.uid, req.params.id, req.body)
  res.status(200).json({ success: true, data: { habit } })
})

export const deleteHabit = asyncHandler(async (req, res) => {
  const result = await HabitService.deleteUserHabit(req.user.uid, req.params.id)
  res.status(200).json({ success: true, data: result })
})

export const migrateHabits = asyncHandler(async (req, res) => {
  const result = await HabitService.migrateUserHabits(req.user.uid, req.body.habits)
  res.status(200).json({ success: true, data: result })
})
