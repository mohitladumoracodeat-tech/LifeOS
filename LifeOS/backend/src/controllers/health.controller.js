import { env } from '../config/env.js'
import { getFirebaseDependencyStatus, testLiveFirestoreConnectivity } from '../config/firebaseAdmin.js'
import { asyncHandler } from '../utils/asyncHandler.js'

export const getHealth = asyncHandler(async (req, res) => {
  const firebaseStatus = getFirebaseDependencyStatus()

  // In test mode or when checking live cloud dependencies
  let cloudConnectivity = 'untested'
  if (env.NODE_ENV === 'test') {
    cloudConnectivity = 'mocked'
  } else if (firebaseStatus.credentialStatus === 'active') {
    const livePing = await testLiveFirestoreConnectivity()
    cloudConnectivity = livePing.ok ? 'connected' : 'error'
  } else {
    cloudConnectivity = 'blocked_no_credentials'
  }

  const isDegraded = cloudConnectivity === 'blocked_no_credentials' || cloudConnectivity === 'error'

  res.status(200).json({
    status: isDegraded ? 'degraded' : 'healthy',
    environment: env.NODE_ENV,
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    services: {
      api: {
        status: 'online',
      },
      firebase: {
        sdk: firebaseStatus.initialized ? 'initialized' : 'uninitialized',
        strategy: firebaseStatus.strategy,
        credentialStatus: firebaseStatus.credentialStatus,
        cloudConnectivity,
      },
    },
  })
})

export default { getHealth }
