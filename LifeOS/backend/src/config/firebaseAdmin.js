import fs from 'node:fs'
import admin from 'firebase-admin'
import { env } from './env.js'

let isFirebaseInitialized = false
let initStrategy = 'none'
let credentialStatus = 'unconfigured'
let initErrorMessage = null

// Credential Strategy Selection
try {
  if (admin.apps.length > 0) {
    isFirebaseInitialized = true
    initStrategy = 'existing_app'
    credentialStatus = 'active'
  } else if (env.FIREBASE_SERVICE_ACCOUNT_PATH) {
    // Strategy B: Dedicated service-account JSON file outside repository
    if (fs.existsSync(env.FIREBASE_SERVICE_ACCOUNT_PATH)) {
      try {
        const rawKey = fs.readFileSync(env.FIREBASE_SERVICE_ACCOUNT_PATH, 'utf-8')
        const serviceAccount = JSON.parse(rawKey)
        if (!serviceAccount.project_id || !serviceAccount.private_key || !serviceAccount.client_email) {
          throw new Error('Service account JSON is missing required fields (project_id, private_key, client_email).')
        }
        if (serviceAccount.project_id !== env.FIREBASE_PROJECT_ID) {
          throw new Error(`Service account project_id '${serviceAccount.project_id}' does not match expected project '${env.FIREBASE_PROJECT_ID}'.`)
        }
        admin.initializeApp({
          credential: admin.credential.cert(serviceAccount),
          projectId: env.FIREBASE_PROJECT_ID,
        })
        isFirebaseInitialized = true
        initStrategy = 'service_account_file'
        credentialStatus = 'active'
        console.log(`[FirebaseAdmin] Initialized successfully with Service Account Key for project: ${env.FIREBASE_PROJECT_ID}`)
      } catch (parseErr) {
        initErrorMessage = parseErr.message
        initStrategy = 'service_account_file'
        credentialStatus = 'invalid_key_file'
        console.warn(`[FirebaseAdmin Warning] Service account file at ${env.FIREBASE_SERVICE_ACCOUNT_PATH} is invalid: ${parseErr.message}`)
      }
    } else {
      initStrategy = 'service_account_file'
      credentialStatus = 'path_not_found'
      initErrorMessage = `Configured FIREBASE_SERVICE_ACCOUNT_PATH does not exist: ${env.FIREBASE_SERVICE_ACCOUNT_PATH}`
      console.warn(`[FirebaseAdmin Warning] ${initErrorMessage}`)
    }
  } else if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    // Strategy A: Application Default Credentials via GOOGLE_APPLICATION_CREDENTIALS
    admin.initializeApp({
      projectId: env.FIREBASE_PROJECT_ID,
    })
    isFirebaseInitialized = true
    initStrategy = 'application_default_credentials'
    credentialStatus = 'active'
    console.log(`[FirebaseAdmin] Initialized with GOOGLE_APPLICATION_CREDENTIALS for project: ${env.FIREBASE_PROJECT_ID}`)
  } else {
    // Strategy Fallback: Project ID with lazy ADC resolution
    admin.initializeApp({
      projectId: env.FIREBASE_PROJECT_ID,
    })
    isFirebaseInitialized = true
    initStrategy = 'project_id_default'
    credentialStatus = 'unconfigured' // ADC not explicitly confirmed
  }
} catch (error) {
  initErrorMessage = error.message
  credentialStatus = 'initialization_error'
  console.warn(`[FirebaseAdmin Warning] Firebase Admin SDK initialization error: ${error.message}`)
}

export const auth = isFirebaseInitialized ? admin.auth() : null
export const db = isFirebaseInitialized ? admin.firestore() : null

/**
 * Returns safe diagnostic dependency metadata without leaking paths or secrets.
 */
export function getFirebaseDependencyStatus() {
  return {
    initialized: isFirebaseInitialized,
    strategy: initStrategy,
    credentialStatus,
    projectId: env.FIREBASE_PROJECT_ID,
    hasError: Boolean(initErrorMessage),
  }
}

/**
 * Performs a safe, non-destructive read check to test live Firestore connectivity.
 */
export async function testLiveFirestoreConnectivity() {
  if (!isFirebaseInitialized || !db) {
    return { ok: false, reason: 'Firebase Admin SDK is not initialized.' }
  }
  const startTime = Date.now()
  try {
    // Read non-existent diagnostic doc to test connectivity with zero write side effects
    await db.collection('_system_health_probe').doc('connectivity_ping').get()
    return { ok: true, latencyMs: Date.now() - startTime }
  } catch (error) {
    const isCredentialError = error.message?.includes('Could not load the default credentials')
    return {
      ok: false,
      reason: isCredentialError
        ? 'Application Default Credentials are not configured on this machine.'
        : 'Cloud Firestore is unreachable or returned an error.',
      code: error.code || 'UNAVAILABLE',
    }
  }
}

export { admin, isFirebaseInitialized, initErrorMessage }
export default admin
