import { TaskService } from '../services/task.service.js'
import { asyncHandler } from '../utils/asyncHandler.js'

export const getTasks = asyncHandler(async (req, res) => {
  const tasks = await TaskService.getUserTasks(req.user.uid, req.query)
  res.status(200).json({
    success: true,
    data: {
      tasks,
      count: tasks.length,
    },
  })
})

export const getTaskById = asyncHandler(async (req, res) => {
  const task = await TaskService.getUserTaskById(req.user.uid, req.params.id)
  res.status(200).json({
    success: true,
    data: {
      task,
    },
  })
})

export const createTask = asyncHandler(async (req, res) => {
  const task = await TaskService.createUserTask(req.user.uid, req.body)
  res.status(201).json({
    success: true,
    data: {
      task,
    },
  })
})

export const updateTask = asyncHandler(async (req, res) => {
  const task = await TaskService.updateUserTask(req.user.uid, req.params.id, req.body)
  res.status(200).json({
    success: true,
    data: {
      task,
    },
  })
})

export const deleteTask = asyncHandler(async (req, res) => {
  const result = await TaskService.deleteUserTask(req.user.uid, req.params.id)
  res.status(200).json({
    success: true,
    data: result,
  })
})

export const migrateTasks = asyncHandler(async (req, res) => {
  const result = await TaskService.migrateUserTasks(req.user.uid, req.body.tasks)
  res.status(200).json({
    success: true,
    data: result,
  })
})

export default {
  getTasks,
  getTaskById,
  createTask,
  updateTask,
  deleteTask,
  migrateTasks,
}
