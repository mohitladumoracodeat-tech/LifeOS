import { env } from '../config/env.js'

export const errorHandler = (err, req, res, _next) => {
  const statusCode = err.statusCode || (err.status ? Number(err.status) : 500)
  const isClientError = statusCode >= 400 && statusCode < 500

  // Log error details on server side
  if (statusCode >= 500) {
    console.error(`[Unhandled Server Error] ${req.method} ${req.originalUrl}:`, err)
  }

  // Construct secure client response
  const response = {
    success: false,
    error: {
      message: isClientError || err.isOperational
        ? err.message
        : 'An internal server error occurred. Please try again later.',
      statusCode,
      details: err.details || undefined,
    },
  }

  // Include sanitized debug info strictly in non-production environments
  const isProduction = process.env.NODE_ENV === 'production' || env.NODE_ENV === 'production'
  if (!isProduction && err.stack) {
    response.error.stack = err.stack.split('\n').slice(0, 3).join('\n')
  }

  res.status(statusCode).json(response)
}

export default errorHandler
