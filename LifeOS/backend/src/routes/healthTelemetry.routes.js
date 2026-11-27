import { Router } from 'express'
import { authenticate } from '../middleware/authenticate.js'
import { getHealthLogs, logDailyMetrics, getHealthSummary } from '../controllers/healthTelemetry.controller.js'

const router = Router()
router.use(authenticate)

router.get('/', getHealthLogs)
router.post('/', logDailyMetrics)
router.get('/summary', getHealthSummary)

export default router
