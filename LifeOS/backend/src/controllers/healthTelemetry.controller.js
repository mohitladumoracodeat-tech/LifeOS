import { HealthTelemetryService } from '../services/health.service.js'
import { asyncHandler } from '../utils/asyncHandler.js'

export const getHealthLogs = asyncHandler(async (req, res) => {
  const logs = await HealthTelemetryService.getDailyLogs(req.user.uid)
  res.status(200).json({ status: 'success', results: logs.length, data: { logs } })
})

export const logDailyMetrics = asyncHandler(async (req, res) => {
  const log = await HealthTelemetryService.logDailyMetrics(req.user.uid, req.body)
  res.status(200).json({ status: 'success', data: { log } })
})

export const getHealthSummary = asyncHandler(async (req, res) => {
  const summary = await HealthTelemetryService.getHealthSummary(req.user.uid)
  res.status(200).json({ status: 'success', data: { summary } })
})
