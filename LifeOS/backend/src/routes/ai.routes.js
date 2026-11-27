import { Router } from 'express'
import { authenticate } from '../middleware/authenticate.js'
import { queryAssistant } from '../controllers/ai.controller.js'

const router = Router()
router.use(authenticate)

router.post('/query', queryAssistant)

export default router
