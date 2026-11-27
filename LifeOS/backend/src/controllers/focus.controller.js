import { FocusService } from '../services/focus.service.js'
import { asyncHandler } from '../utils/asyncHandler.js'

export const getFocusSessions = asyncHandler(async (req, res) => {
  const sessions = await FocusService.getUserSessions(req.user.uid)
  res.status(200).json({ status: 'success', results: sessions.length, data: { sessions } })
})

export const logFocusSession = asyncHandler(async (req, res) => {
  const session = await FocusService.logSession(req.user.uid, req.body)
  res.status(201).json({ status: 'success', data: { session } })
})

export const getFocusStats = asyncHandler(async (req, res) => {
  const stats = await FocusService.getFocusStats(req.user.uid)
  res.status(200).json({ status: 'success', data: { stats } })
})
