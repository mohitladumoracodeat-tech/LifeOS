import { Router } from 'express'
import { authenticate } from '../middleware/authenticate.js'
import { getFocusSessions, logFocusSession, getFocusStats } from '../controllers/focus.controller.js'

const router = Router()
router.use(authenticate)

router.get('/', getFocusSessions)
router.post('/', logFocusSession)
router.get('/stats', getFocusStats)

export default router
