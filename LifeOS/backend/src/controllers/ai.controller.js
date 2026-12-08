import { AIService } from '../services/ai.service.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { AppError } from '../utils/AppError.js'

export const queryAssistant = asyncHandler(async (req, res) => {
  const { prompt, context } = req.body || {}
  if (typeof prompt !== 'string' || !prompt.trim()) {
    throw new AppError('Prompt is required and must be a non-empty string.', 400)
  }
  if (prompt.length > 4000) {
    throw new AppError('Prompt exceeds maximum length of 4000 characters.', 400)
  }
  const safeContext = context && typeof context === 'object' && !Array.isArray(context) ? context : {}
  const response = await AIService.queryAssistant(req.user.uid, prompt.trim(), safeContext)
  res.status(200).json({ status: 'success', data: response })
})
