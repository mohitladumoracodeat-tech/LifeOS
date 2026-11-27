# LifeOS — Phase 5.3: Tasks Module Implementation Plan

**Scope:** React Frontend + Express Backend + Firebase Authentication + Cloud Firestore (`users/{uid}/tasks/{taskId}`)

---

## 1. Architectural Overview & System Boundaries

The Tasks module in LifeOS currently manages tasks through `src/services/taskService.js` backed by LocalStorage (`lifeos_tasks_db`). The module provides rich interfaces including List, Kanban, Calendar, and Priority views, along with subtasks, notes, activity history, and archiving.

In Phase 5.3, we will upgrade the data tier to a hybrid cloud architecture:
1. **Authenticated Users:** Data persists directly in Cloud Firestore under private subcollections (`users/{uid}/tasks/{taskId}`).
2. **Backend API Gateway:** Express backend at `/api/v1/tasks` validates all input with Zod, enforces authorization tokens, and derives UID cryptographically.
3. **Safe LocalStorage Migration:** Existing local tasks under `lifeos_tasks_db` will be securely migrated to Firestore for the authenticated user without ever deleting the local store.
4. **Resilient Offline/Guest Fallback:** If the user is unauthenticated or the server is unavailable, `taskService.js` safely operates in LocalStorage mode, maintaining 100% uptime.

---

## 2. Firestore Document Architecture

### 2.1 Collection Path
```
users/{uid}/tasks/{taskId}
```
- **Document ID:** Preserves existing task ID (e.g. `task-101`, `task-m1a2b3...`) when valid and unique, or generates standard IDs for new tasks.
- **Isolation:** Because tasks reside inside the user's document subcollection, queries naturally guarantee complete tenant isolation. User B cannot see or manipulate User A's tasks.

### 2.2 Schema Definition
```json
{
  "id": "task-101",
  "uid": "verifiedAuthUid",
  "title": "Architect LifeOS Distributed Event Pipeline",
  "description": "Design the micro-service event architecture...",
  "priority": "Urgent",
  "status": "In Progress",
  "category": "Work",
  "startDate": "2026-11-20",
  "dueDate": "2026-11-28",
  "startTime": "09:00",
  "endTime": "12:30",
  "tags": ["Architecture", "System", "High-Priority"],
  "subtasks": [
    { "id": "sub-1", "title": "Define event bus contract schemas", "completed": true }
  ],
  "recurrence": "None",
  "reminder": "1h Before",
  "notes": "Must ensure compliance with ISO-27001 requirements.",
  "isArchived": false,
  "activities": [
    {
      "id": "act-1",
      "timestamp": "2026-11-20T08:30:00.000Z",
      "type": "created",
      "description": "Task initialized"
    }
  ],
  "createdAt": "Timestamp",
  "updatedAt": "Timestamp"
}
```

### 2.3 Indexing Assessment
- Subcollection queries on `users/{uid}/tasks` filtering by `isArchived` and sorting by `createdAt` descending can use standard single-field indexing. If compound queries with multiple equality/inequality filters are required, composite indexes will be documented and evaluated.

---

## 3. Backend REST API Design (`/api/v1/tasks`)

### 3.1 Endpoints
| Verb | Route | Description |
| :--- | :--- | :--- |
| `GET` | `/api/v1/tasks` | Retrieves user's tasks with query filters (`status`, `priority`, `category`, `isArchived`, `search`). |
| `GET` | `/api/v1/tasks/:id` | Retrieves a single task by ID with ownership verification. |
| `POST` | `/api/v1/tasks` | Creates a new task with strict Zod validation and server timestamping. |
| `PATCH` | `/api/v1/tasks/:id` | Updates task parameters (including status, subtasks, notes, archive). |
| `DELETE` | `/api/v1/tasks/:id` | Permanently deletes a task. |
| `POST` | `/api/v1/tasks/migrate` | Batch migrates an array of local tasks into Firestore for the user. |

### 3.2 Zod Schemas
- Strict validation mirroring the client `taskSchema`:
  - `title`: min 2, max 120 chars.
  - `description`: max 500 chars.
  - `priority`: enum `['Urgent', 'High', 'Medium', 'Low']`.
  - `status`: enum `['Pending', 'In Progress', 'Completed', 'Cancelled']`.
  - `category`: enum `['Work', 'Personal', 'Health', 'Finance', 'Learning', 'System']`.
  - `dueDate`: string (YYYY-MM-DD).
  - `subtasks`: array of `{ id, title, completed }`.
  - `recurrence`: enum `['None', 'Daily', 'Weekly', 'Monthly', 'Custom']`.
  - `reminder`: enum `['None', '15m Before', '1h Before', '1d Before', 'At Event Time']`.
  - `notes`: string max 2000 chars.
  - `isArchived`: boolean.
- Request schemas use `.strict()` to reject unauthorized or unknown fields.

---

## 4. Safe LocalStorage Migration Strategy

### 4.1 Non-Destructive Principles
1. **Preserve LocalStorage:** Never call `localStorage.removeItem(STORAGE_KEY)` or wipe local records.
2. **User-Scoped Migration Flag:** Maintain `lifeos_tasks_migrated_${uid}` in LocalStorage.
3. **Idempotent Batch Endpoint:** `POST /api/v1/tasks/migrate` takes an array of local tasks, checks whether each task already exists in `users/{uid}/tasks`, and only adds new tasks without overwriting user-edited cloud tasks.
4. **Verification & Fail-Safe:** If migration fails or is interrupted by network failure, the application remains functional using LocalStorage and retries safely on the next authenticated session.

---

## 5. Frontend Integration Plan

### 5.1 `src/services/taskService.js` Refactoring
- Keep identical exported method signatures:
  - `getTasks()`
  - `getTaskById(id)`
  - `createTask(data)`
  - `updateTask(id, updates)`
  - `deleteTask(id)`
  - `duplicateTask(id)`
  - `toggleTaskCompletion(id)`
  - `toggleSubtask(taskId, subtaskId)`
  - `archiveTask(id)`
  - `restoreTask(id)`
  - `bulkUpdateStatus(ids, status)`
  - `bulkArchive(ids)`
  - `bulkDelete(ids)`
- When authenticated with Firebase, dispatch HTTP requests to `/api/v1/tasks` via `api.js`.
- If an API call fails or when running unauthenticated, seamlessly fall back to local storage.
- Trigger `emitTasksChanged()` so Dashboard and other listeners update in real time.

---

## 6. Security & Testing Plan

### 6.1 Security Checks
- Disallow requests lacking a valid Bearer token.
- Verify that User B cannot read, update, or delete User A's tasks by crafting manual requests with User A's task ID.
- Reject requests containing malicious or unpermitted fields with 400.
- Strip any incoming client `uid` to prevent identity spoofing.

### 6.2 Test Matrix
1. **Category A: Unit Tests:** Backend task schema validation, subtask validation, date ordering rules.
2. **Category B: Integration Tests:** CRUD endpoints, ownership isolation, invalid ID rejection, batch migration endpoint.
3. **Category D: Cloud Tests:** Real Cloud Firestore probe for `users/{uid}/tasks` subcollection.
4. **Regression Tests:** Phase 4 Automated Audit (32/32 tests) and Profile Module verification.
5. **Production Build:** Vite production bundle verification.
