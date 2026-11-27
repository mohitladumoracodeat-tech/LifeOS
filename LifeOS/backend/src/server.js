import { app } from './app.js'
import { env } from './config/env.js'

const server = app.listen(env.PORT, () => {
  console.log(`====================================================`)
  console.log(`🚀 LifeOS Backend API operational on port ${env.PORT}`)
  console.log(`📡 Environment: ${env.NODE_ENV}`)
  console.log(`🔒 Allowed Origins: ${env.ALLOWED_ORIGINS.join(', ')}`)
  console.log(`====================================================`)
})

const handleShutdown = (signal) => {
  console.log(`[LifeOS Server] Received ${signal}. Gracefully closing connections...`)
  server.close(() => {
    console.log('[LifeOS Server] HTTP server closed cleanly.')
    process.exit(0)
  })
}

process.on('SIGTERM', () => handleShutdown('SIGTERM'))
process.on('SIGINT', () => handleShutdown('SIGINT'))

export default server
