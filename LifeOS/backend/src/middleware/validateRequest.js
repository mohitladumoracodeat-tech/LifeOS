import { ZodError } from 'zod'
import { AppError } from '../utils/AppError.js'

export const validateRequest = (schema) => (req, res, next) => {
  try {
    if (schema.body && req.body) {
      req.body = schema.body.parse(req.body)
    }
    if (schema.query && req.query) {
      req.query = schema.query.parse(req.query)
    }
    if (schema.params && req.params) {
      req.params = schema.params.parse(req.params)
    }
    next()
  } catch (error) {
    if (error instanceof ZodError) {
      const formattedErrors = error.errors.map((e) => ({
        field: e.path.join('.'),
        message: e.message,
      }))
      return next(new AppError('Request validation failed.', 400, formattedErrors))
    }
    next(error)
  }
}

export default validateRequest
