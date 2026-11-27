import { RoutineService } from '../services/routine.service.js'
import { asyncHandler } from '../utils/asyncHandler.js'

export const getRoutines = asyncHandler(async (req, res) => {
  const routines = await RoutineService.getUserRoutines(req.user.uid, req.query)
  res.status(200).json({ success: true, data: { routines, count: routines.length } })
})

export const getRoutineById = asyncHandler(async (req, res) => {
  const routine = await RoutineService.getUserRoutineById(req.user.uid, req.params.id)
  res.status(200).json({ success: true, data: { routine } })
})

export const createRoutine = asyncHandler(async (req, res) => {
  const routine = await RoutineService.createUserRoutine(req.user.uid, req.body)
  res.status(201).json({ success: true, data: { routine } })
})

export const updateRoutine = asyncHandler(async (req, res) => {
  const routine = await RoutineService.updateUserRoutine(req.user.uid, req.params.id, req.body)
  res.status(200).json({ success: true, data: { routine } })
})

export const deleteRoutine = asyncHandler(async (req, res) => {
  const result = await RoutineService.deleteUserRoutine(req.user.uid, req.params.id)
  res.status(200).json({ success: true, data: result })
})

export const migrateRoutines = asyncHandler(async (req, res) => {
  const result = await RoutineService.migrateUserRoutines(req.user.uid, req.body.routines)
  res.status(200).json({ success: true, data: result })
})
