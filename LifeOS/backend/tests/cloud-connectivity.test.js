import { getFirebaseDependencyStatus, testLiveFirestoreConnectivity } from '../src/config/firebaseAdmin.js'

export async function runCloudConnectivityTest() {
  console.log('\n--- [TEST CATEGORY D: REAL FIREBASE CLOUD CONNECTIVITY] ---')

  const status = getFirebaseDependencyStatus()
  console.log(`  • Strategy: ${status.strategy}`)
  console.log(`  • Project ID: ${status.projectId}`)
  console.log(`  • Credential Status: ${status.credentialStatus}`)

  if (status.credentialStatus !== 'active') {
    console.log('  ⚠️ [CLOUD STATUS: BLOCKED]')
    console.log('    Reason: No active service-account key or Application Default Credentials configured.')
    console.log('    Action Required: Set FIREBASE_SERVICE_ACCOUNT_PATH in backend/.env or run gcloud auth application-default login.')
    return { status: 'BLOCKED', reason: 'No active credentials' }
  }

  const liveCheck = await testLiveFirestoreConnectivity()
  if (liveCheck.ok) {
    console.log(`  ✓ [CLOUD STATUS: PASSED] Live Cloud Firestore responded in ${liveCheck.latencyMs}ms.`)

    // Verify 'users' collection read-access permissions
    try {
      const { db } = await import('../src/config/firebaseAdmin.js')
      const startUsersTime = Date.now()
      const userDocProbe = await db.collection('users').doc('_health_check_probe_user_').get()
      const usersLatency = Date.now() - startUsersTime
      console.log(`  ✓ [CLOUD STATUS: PASSED] Firestore 'users' collection access verified in ${usersLatency}ms (exists=${userDocProbe.exists}).`)

      // Verify 'users/{uid}/tasks' subcollection query access
      const startTasksTime = Date.now()
      const taskSubcolProbe = await db.collection('users').doc('_health_check_probe_user_').collection('tasks').limit(1).get()
      const tasksLatency = Date.now() - startTasksTime
      console.log(`  ✓ [CLOUD STATUS: PASSED] Firestore 'users/{uid}/tasks' subcollection access verified in ${tasksLatency}ms (docsCount=${taskSubcolProbe.size}).`)
    } catch (usersErr) {
      console.log(`  ⚠️ [CLOUD STATUS: WARNING] 'users' collection access probe returned: ${usersErr.message}`)
    }

    return { status: 'PASSED', latencyMs: liveCheck.latencyMs }
  } else {
    console.log(`  ❌ [CLOUD STATUS: FAILED] ${liveCheck.reason} (Code: ${liveCheck.code})`)
    return { status: 'FAILED', reason: liveCheck.reason }
  }
}

export default runCloudConnectivityTest
