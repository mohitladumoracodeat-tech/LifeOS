process.env.NODE_ENV = 'test'

import { runUnitTests } from './unit.test.js'
import { runIntegrationTests } from './integration.test.js'
import { runCloudConnectivityTest } from './cloud-connectivity.test.js'
import './all-modules.test.js'

async function runAll() {
  console.log('====================================================')
  console.log('🧪 LIFEOS PHASE 5.1.1 — BACKEND VERIFICATION SUITE')
  console.log('====================================================')

  // A. Unit Tests
  const unitResults = await runUnitTests()

  // B. Integration Tests
  const integrationResults = await runIntegrationTests()

  // C. Emulator Tests
  console.log('\n--- [TEST CATEGORY C: FIREBASE EMULATOR TESTS] ---')
  console.log('  ℹ️ Status: NOT CONFIGURED (Direct Cloud/ADC Architecture selected)')

  // D. Real Cloud Connectivity Tests
  const cloudResult = await runCloudConnectivityTest()

  console.log('\n====================================================')
  console.log('🏁 FINAL TEST EXECUTION SUMMARY')
  console.log('====================================================')
  console.log(`  Category A (Unit Tests):              ${unitResults.passed} PASSED, ${unitResults.failed} FAILED`)
  console.log(`  Category B (Integration Tests):       ${integrationResults.passed} PASSED, ${integrationResults.failed} FAILED`)
  console.log(`  Category C (Emulator Tests):          NOT CONFIGURED`)
  console.log(`  Category D (Real Cloud Connectivity): ${cloudResult.status} (${cloudResult.reason || 'Verified'})`)
  console.log('====================================================')

  if (unitResults.failed > 0 || integrationResults.failed > 0) {
    process.exit(1)
  }
}

runAll().catch((err) => {
  console.error('Fatal test runner execution failure:', err)
  process.exit(1)
})
