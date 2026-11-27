import { auth, isFirebaseInitialized } from '../config/firebaseAdmin.js'
import { AppError } from '../utils/AppError.js'
import { env } from '../config/env.js'

export const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppError('Authentication required. Missing or malformed Bearer token.', 401)
    }

    const token = authHeader.split('Bearer ')[1]?.trim()

    if (!token) {
      throw new AppError('Authentication required. Empty Bearer token provided.', 401)
    }

    // Support simulated token in isolated test mode and local development mode
    if ((env.NODE_ENV === 'test' || env.NODE_ENV === 'development') && token.startsWith('test-token-')) {
      const simulatedUid = token.replace('test-token-', '')
      req.user = {
        uid: simulatedUid,
        email: `${simulatedUid}@lifeos.test`,
        name: `Test User ${simulatedUid}`,
      }
      
      // Explicitly protect against identity spoofing in request body
      if (req.body) {
        delete req.body.uid
        delete req.body.userId
      }
      return next()
    }

    if (!isFirebaseInitialized || !auth) {
      throw new AppError('Firebase authentication service is not configured on the server.', 503)
    }

    let decodedToken
    try {
      decodedToken = await auth.verifyIdToken(token)
    } catch (verifyError) {
      if (verifyError.code === 'auth/id-token-expired') {
        throw new AppError('Firebase authentication token has expired. Please refresh your session.', 401)
      }
      throw new AppError('Invalid or corrupted Firebase authentication token.', 401)
    }

    // Assign verified identity strictly from the cryptographically verified token
    req.user = {
      uid: decodedToken.uid,
      email: decodedToken.email || null,
      name: decodedToken.name || decodedToken.email?.split('@')[0] || 'LifeOS User',
      picture: decodedToken.picture || null,
      emailVerified: decodedToken.email_verified || false,
    }

    // STRICT DEFENSE: Ensure caller cannot override their authenticated identity via req.body
    if (req.body) {
      delete req.body.uid
      delete req.body.userId
    }

    next()
  } catch (error) {
    next(error)
  }
}

export default authenticate
