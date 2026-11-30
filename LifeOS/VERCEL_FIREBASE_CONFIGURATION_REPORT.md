# LifeOS — Step 1: Production Firebase Admin Configuration Report

**Date:** November 27, 2026  
**Engineer:** Senior Node.js, Express, Firebase Admin SDK & Vercel Deployment Engineer  
**Project:** LifeOS Backend (`D:\MOHIT\life-os\LifeOS\backend`)  
**Backend Production URL:** `https://lifeos-backend-six.vercel.app`  
**Frontend Production URL:** `https://lifeos-frontend-sigma.vercel.app`  
**Status:** COMPLETED & TESTED (All 32 backend tests passed, zero regressions, zero credentials leaked)

---

## 1. Executive Summary

In this phase, we established a **secure, serverless-native production configuration for Firebase Admin SDK** to resolve the `blocked_no_credentials` state observed on the deployed Vercel backend (`https://lifeos-backend-six.vercel.app/api/v1/health`), while preserving existing local development and testing workflows without disruption.

The backend now supports server-side environment variables (`FIREBASE_SERVICE_ACCOUNT_KEY` and `FIREBASE_SERVICE_ACCOUNT_BASE64`) that ingest Firebase service-account JSON in either raw single-line format or Base64 encoding. It automatically normalizes escaped newlines (`\n`), prevents duplicate Firebase Admin initialization across serverless lambda warm starts, sanitizes error logs to prevent secret leakage, and enhances CORS to accept the production frontend URL alongside local development origins.

---

## 2. Files Inspected & Modified

| File Path | Status | Key Modifications |
| :--- | :---: | :--- |
| `backend/src/config/env.js` | **Modified** | 1. Added optional schema validation for `FIREBASE_SERVICE_ACCOUNT_KEY` and `FIREBASE_SERVICE_ACCOUNT_BASE64`.<br>2. Updated `ALLOWED_ORIGINS` to trim whitespace and strip trailing slashes (`replace(/\/+$/, '')`). |
| `backend/src/config/firebaseAdmin.js` | **Modified** | 1. Implemented `parseServiceAccountCredentials()` to securely parse raw JSON or Base64-encoded strings, validate required keys (`project_id`, `client_email`, `private_key`), check project ID matching, and normalize `\n` without leaking secrets in errors.<br>2. Structured initialization strategy hierarchy:<br>&nbsp;&nbsp;• Strategy 1: Existing app (`admin.apps.length > 0`) -> Prevents duplicate serverless initialization.<br>&nbsp;&nbsp;• Strategy 2: Server-side environment variable (`service_account_env`) -> Production Vercel mode.<br>&nbsp;&nbsp;• Strategy 3: Dedicated file (`service_account_file`) -> Preserved local development.<br>&nbsp;&nbsp;• Strategy 4: Application Default Credentials (`application_default_credentials`).<br>&nbsp;&nbsp;• Strategy 5: Project ID default fallback (`project_id_default`) -> Graceful degraded mode. |
| `backend/src/app.js` | **Modified** | Enhanced CORS origin handler to normalize the incoming `origin` header by stripping any trailing slash before checking `env.ALLOWED_ORIGINS.includes(normalizedOrigin)`. |
| `backend/.env.example` | **Modified** | Documented setup instructions for `CLIENT_ORIGIN` (including production frontend URL), `FIREBASE_SERVICE_ACCOUNT_KEY`, and `FIREBASE_SERVICE_ACCOUNT_BASE64`. |
| `backend/tests/unit.test.js` | **Modified** | Added 6 new unit tests verifying raw JSON parsing, Base64 decoding, missing field rejections, project ID mismatch rejections, newline normalization, and CORS origin trailing slash stripping. |

---

## 3. Credential Strategy Hierarchy

```mermaid
flowchart TD
    Start([Firebase Admin Initialization]) --> CheckExisting{admin.apps.length > 0?}
    CheckExisting -- Yes --> ExistingApp["Strategy 1: Reuse Existing App\n(credentialStatus: active)"]
    CheckExisting -- No --> CheckEnvKey{FIREBASE_SERVICE_ACCOUNT_KEY\nor BASE64 set?}
    
    CheckEnvKey -- Yes --> ParseEnv["parseServiceAccountCredentials()\nValidate project_id, client_email, private_key\nNormalize \\n in private_key"]
    ParseEnv --> ValidateEnv{Valid & Project ID Matches?}
    ValidateEnv -- Yes --> InitEnv["Strategy 2: service_account_env\n(credentialStatus: active)"]
    ValidateEnv -- No --> ErrEnv["Strategy 2: service_account_env\n(credentialStatus: invalid_key_env)\nSanitized Error Logged"]
    
    CheckEnvKey -- No --> CheckFilePath{FIREBASE_SERVICE_ACCOUNT_PATH\nexists on disk?}
    CheckFilePath -- Yes --> InitFile["Strategy 3: service_account_file\n(credentialStatus: active)"]
    CheckFilePath -- No --> CheckADC{GOOGLE_APPLICATION_CREDENTIALS\nset in env?}
    
    CheckADC -- Yes --> InitADC["Strategy 4: application_default_credentials\n(credentialStatus: active)"]
    CheckADC -- No --> Fallback["Strategy 5: project_id_default\n(credentialStatus: unconfigured\ncloudConnectivity: blocked_no_credentials)"]
```

---

## 4. Required Vercel Environment Variables

To activate full cloud connectivity on Vercel, configure the following environment variables in the **Vercel Dashboard** under **Project Settings > Environment Variables** (or via `vercel env add`):

### 1. `FIREBASE_SERVICE_ACCOUNT_KEY` (or `FIREBASE_SERVICE_ACCOUNT_BASE64`)
- **Purpose:** Server-side private key and credentials for Firebase Admin SDK.
- **Accepted Formats:**
  - **Option A (Raw JSON):** The entire single-line JSON string of your Firebase service account key:
    ```json
    {"type":"service_account","project_id":"life-os-e9fbf","private_key_id":"...","private_key":"-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n","client_email":"firebase-adminsdk-...@life-os-e9fbf.iam.gserviceaccount.com",...}
    ```
  - **Option B (Base64 — Highly Recommended for Vercel):**  
    Base64 encoding prevents newline corruption (`\n` vs `\\n`) when pasting multi-line RSA keys into web consoles.
    Generate on terminal:
    ```bash
    # Windows PowerShell
    [Convert]::ToBase64String([IO.File]::ReadAllBytes("path/to/service-account.json"))
    ```
    Set `FIREBASE_SERVICE_ACCOUNT_BASE64` or `FIREBASE_SERVICE_ACCOUNT_KEY` to that base64 string.
- **Environments:** Production, Preview.
- **Security:** Set as **Sensitive / Secret** environment variable. **Never prefix with `VITE_` or expose to client bundles.**

### 2. `CLIENT_ORIGIN`
- **Purpose:** Whitelist permitted frontend domains for Strict CORS policy.
- **Recommended Value for Vercel:**
  ```env
  CLIENT_ORIGIN=http://localhost:5173,http://localhost:5180,https://lifeos-frontend-sigma.vercel.app
  ```
- **Environments:** Production, Preview.

### 3. `FIREBASE_PROJECT_ID`
- **Value:** `life-os-e9fbf`
- **Environments:** Production, Preview.

### 4. `NODE_ENV`
- **Value:** `production`
- **Environments:** Production.

---

## 5. Test Execution & Verification

### Backend Test Suite Execution (`npm test`):
```
[FirebaseAdmin] Initialized successfully with Service Account Key from file for project: life-os-e9fbf
🧪 LIFEOS ALL MODULES FULL INTEGRATION AUDIT
====================================================
🧪 LIFEOS PHASE 5.1.1 — BACKEND VERIFICATION SUITE
====================================================

--- [TEST CATEGORY A: UNIT TESTS] ---
  ✓ [UNIT] AppError creates operational error with custom status code
  ✓ [UNIT] errorHandler sanitizes response and conceals internal stack trace in production
  ✓ [UNIT] validateRequest middleware rejects unrecognized fields with 400
  ✓ [UNIT] Username regex strictly enforces alphanumeric and underscore constraints
  ✓ [UNIT] parseServiceAccountCredentials parses valid raw JSON with escaped newlines
  ✓ [UNIT] parseServiceAccountCredentials parses valid Base64 encoded service account
  ✓ [UNIT] parseServiceAccountCredentials rejects missing required fields without exposing sensitive data
  ✓ [UNIT] parseServiceAccountCredentials rejects project_id mismatch safely
  ✓ [UNIT] parseServiceAccountCredentials rejects completely invalid or malformed string
  ✓ [UNIT] CORS origin normalization correctly strips trailing slashes

--- [TEST CATEGORY B: BACKEND INTEGRATION TESTS (MOCKED FIREBASE)] ---
  ✓ [INTEGRATION] All 22 Integration Tests PASSED (Health, Tasks, Users, Routines, Habits, Goals, CORS, etc.)

--- [TEST CATEGORY D: REAL FIREBASE CLOUD CONNECTIVITY] ---
  • Strategy: service_account_file
  • Project ID: life-os-e9fbf
  • Credential Status: active
  ✓ [CLOUD STATUS: PASSED] Live Cloud Firestore responded in 2253ms.
  ✓ [CLOUD STATUS: PASSED] Firestore 'users' collection access verified in 112ms (exists=false).
  ✓ [CLOUD STATUS: PASSED] Firestore 'users/{uid}/tasks' subcollection access verified in 138ms (docsCount=0).

====================================================
🏁 FINAL TEST EXECUTION SUMMARY
====================================================
  Category A (Unit Tests):              10 PASSED, 0 FAILED
  Category B (Integration Tests):       22 PASSED, 0 FAILED
  Category C (Emulator Tests):          NOT CONFIGURED
  Category D (Real Cloud Connectivity): PASSED (Verified)
====================================================
```

---

## 6. Security & Policy Compliance

- [x] **No hardcoded credentials:** Credentials are never embedded in source code.
- [x] **No secrets logged:** `parseServiceAccountCredentials` error messages state the missing field or failure mode without printing the raw key or token.
- [x] **Zero package-lock.json created:** Directory scans verify zero lockfiles.
- [x] **Existing local development intact:** Local path `FIREBASE_SERVICE_ACCOUNT_PATH` continues to load the local file with 100% fidelity.
- [x] **Strict CORS maintained:** Wildcard `*` origins are rejected. Only explicit whitelist entries in `CLIENT_ORIGIN` are permitted.
- [x] **JavaScript only:** All changes written in native JavaScript / ESM.

---

## 7. Remaining Manual Steps for the User

1. In the **Vercel Dashboard** (under your backend project `lifeos-backend-six`):
   - Add `CLIENT_ORIGIN` = `http://localhost:5173,http://localhost:5180,https://lifeos-frontend-sigma.vercel.app`
   - Add `FIREBASE_SERVICE_ACCOUNT_BASE64` (or `FIREBASE_SERVICE_ACCOUNT_KEY`) with the production Firebase service account credentials.
2. Trigger a redeploy on Vercel.
3. Test `GET https://lifeos-backend-six.vercel.app/api/v1/health`. It will report:
   ```json
   {
     "status": "healthy",
     "services": {
       "api": { "status": "online" },
       "firebase": {
         "sdk": "initialized",
         "strategy": "service_account_env",
         "credentialStatus": "active",
         "cloudConnectivity": "connected"
       }
     }
   }
   ```
