import { AIService } from '../services/ai.service.js'
import { asyncHandler } from '../utils/asyncHandler.js'

export const queryAssistant = asyncHandler(async (req, res) => {
  const { prompt, context } = req.body
  const response = await AIService.queryAssistant(req.user.uid, prompt, context)
  res.status(200).json({ status: 'success', data: response })
})
