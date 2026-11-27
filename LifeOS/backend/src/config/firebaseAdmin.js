import fs from 'node:fs'
import admin from 'firebase-admin'
import { env } from './env.js'

let isFirebaseInitialized = false
let initStrategy = 'none'
let credentialStatus = 'unconfigured'
let initErrorMessage = null

/**
 * Safely parses and validates Firebase service account credentials.
 * Supports:
 * - Direct JSON string (with escaped or unescaped newlines in private_key)
 * - Base64 encoded JSON string
 * Never exposes credentials, tokens, or private keys in logs/errors.
 */
export function parseServiceAccountCredentials(rawInput) {
  if (!rawInput || typeof rawInput !== 'string') {
    return { success: false, error: 'Service account credential input is empty or invalid.' }
  }

  const trimmed = rawInput.trim()
  let parsed = null

  // 1. Attempt parsing directly as JSON
  try {
    parsed = JSON.parse(trimmed)
  } catch {
    // 2. If direct JSON parse fails, attempt base64 decode
    try {
      const decoded = Buffer.from(trimmed, 'base64').toString('utf-8')
      parsed = JSON.parse(decoded)
    } catch {
      return {
        success: false,
        error: 'Failed to parse service account credentials. Input is neither valid JSON nor valid Base64 JSON.',
      }
    }
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { success: false, error: 'Parsed service account credentials must be a JSON object.' }
  }

  const { project_id, client_email, private_key } = parsed

  if (!project_id || typeof project_id !== 'string') {
    return { success: false, error: 'Service account is missing required field: project_id.' }
  }

  if (!client_email || typeof client_email !== 'string' || !client_email.includes('@')) {
    return { success: false, error: 'Service account is missing or has invalid required field: client_email.' }
  }

  if (!private_key || typeof private_key !== 'string' || !private_key.includes('BEGIN PRIVATE KEY')) {
    return { success: false, error: 'Service account is missing or has invalid required field: private_key.' }
  }

  if (project_id !== env.FIREBASE_PROJECT_ID) {
    return {
      success: false,
      error: `Service account project_id '${project_id}' does not match expected project '${env.FIREBASE_PROJECT_ID}'.`,
    }
  }

  // Normalize escaped newlines in private_key (common when configured in Vercel environment variables)
  const normalizedPrivateKey = private_key.replace(/\\n/g, '\n')

  return {
    success: true,
    credentials: {
      ...parsed,
      private_key: normalizedPrivateKey,
    },
  }
}

// Credential Strategy Selection
try {
  // Strategy 1: Prevent duplicate initialization in serverless environments (e.g. Vercel hot lambdas)
  if (admin.apps.length > 0) {
    isFirebaseInitialized = true
    initStrategy = 'existing_app'
    credentialStatus = 'active'
  } else {
    // Strategy 2: Server-side environment variable (Vercel Serverless Production)
    const envServiceAccountRaw = env.FIREBASE_SERVICE_ACCOUNT_KEY || env.FIREBASE_SERVICE_ACCOUNT_BASE64
    if (envServiceAccountRaw) {
      const parseResult = parseServiceAccountCredentials(envServiceAccountRaw)
      if (parseResult.success) {
        try {
          admin.initializeApp({
            credential: admin.credential.cert(parseResult.credentials),
            projectId: env.FIREBASE_PROJECT_ID,
          })
          isFirebaseInitialized = true
          initStrategy = 'service_account_env'
          credentialStatus = 'active'
          console.log(`[FirebaseAdmin] Initialized successfully with Service Account Key from environment variable for project: ${env.FIREBASE_PROJECT_ID}`)
        } catch (initErr) {
          initErrorMessage = initErr.message
          initStrategy = 'service_account_env'
          credentialStatus = 'initialization_error'
          console.warn(`[FirebaseAdmin Warning] Firebase Admin SDK initialization error from environment variable: ${initErr.message}`)
        }
      } else {
        initErrorMessage = parseResult.error
        initStrategy = 'service_account_env'
        credentialStatus = 'invalid_key_env'
        console.warn(`[FirebaseAdmin Warning] Invalid service account environment variable: ${parseResult.error}`)
      }
    } else if (env.FIREBASE_SERVICE_ACCOUNT_PATH) {
      // Strategy 3: Dedicated service-account JSON file outside repository (Local Development)
      if (fs.existsSync(env.FIREBASE_SERVICE_ACCOUNT_PATH)) {
        try {
          const rawKey = fs.readFileSync(env.FIREBASE_SERVICE_ACCOUNT_PATH, 'utf-8')
          const parseResult = parseServiceAccountCredentials(rawKey)
          if (parseResult.success) {
            admin.initializeApp({
              credential: admin.credential.cert(parseResult.credentials),
              projectId: env.FIREBASE_PROJECT_ID,
            })
            isFirebaseInitialized = true
            initStrategy = 'service_account_file'
            credentialStatus = 'active'
            console.log(`[FirebaseAdmin] Initialized successfully with Service Account Key from file for project: ${env.FIREBASE_PROJECT_ID}`)
          } else {
            initErrorMessage = parseResult.error
            initStrategy = 'service_account_file'
            credentialStatus = 'invalid_key_file'
            console.warn(`[FirebaseAdmin Warning] Service account file at ${env.FIREBASE_SERVICE_ACCOUNT_PATH} is invalid: ${parseResult.error}`)
          }
        } catch (fileErr) {
          initErrorMessage = fileErr.message
          initStrategy = 'service_account_file'
          credentialStatus = 'invalid_key_file'
          console.warn(`[FirebaseAdmin Warning] Failed to read service account file at ${env.FIREBASE_SERVICE_ACCOUNT_PATH}: ${fileErr.message}`)
        }
      } else {
        initStrategy = 'service_account_file'
        credentialStatus = 'path_not_found'
        initErrorMessage = `Configured FIREBASE_SERVICE_ACCOUNT_PATH does not exist: ${env.FIREBASE_SERVICE_ACCOUNT_PATH}`
        console.warn(`[FirebaseAdmin Warning] ${initErrorMessage}`)
      }
    } else if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
      // Strategy 4: Application Default Credentials via GOOGLE_APPLICATION_CREDENTIALS
      try {
        admin.initializeApp({
          projectId: env.FIREBASE_PROJECT_ID,
        })
        isFirebaseInitialized = true
        initStrategy = 'application_default_credentials'
        credentialStatus = 'active'
        console.log(`[FirebaseAdmin] Initialized with GOOGLE_APPLICATION_CREDENTIALS for project: ${env.FIREBASE_PROJECT_ID}`)
      } catch (adcErr) {
        initErrorMessage = adcErr.message
        initStrategy = 'application_default_credentials'
        credentialStatus = 'initialization_error'
        console.warn(`[FirebaseAdmin Warning] ADC initialization error: ${adcErr.message}`)
      }
    } else {
      // Strategy 5 Fallback: Project ID default (degraded mode without credentials)
      try {
        admin.initializeApp({
          projectId: env.FIREBASE_PROJECT_ID,
        })
        isFirebaseInitialized = true
        initStrategy = 'project_id_default'
        credentialStatus = 'unconfigured'
      } catch (fallbackErr) {
        initErrorMessage = fallbackErr.message
        credentialStatus = 'initialization_error'
        console.warn(`[FirebaseAdmin Warning] Fallback initialization error: ${fallbackErr.message}`)
      }
    }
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
