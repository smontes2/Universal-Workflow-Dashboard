# Application workflow

Handoff is a prototype for coordinating dermatology referrals and diagnostic requests. It tracks who owns a request, its target date, its current stage, and whether an external report has been received and reviewed. Both request types use the same workflow.

For installation and step-by-step instructions, see the [user guide](user-guide.md).

## Request lifecycle

```text
New → Scheduled → Awaiting report → Ready for review → Closed
```

| Stage | Meaning | Normal next action |
| --- | --- | --- |
| New | A referral or diagnostic request has been entered. | Assign an owner, set a target date, and coordinate scheduling. |
| Scheduled | The external appointment or service has been arranged. | Track completion and move to Awaiting report. |
| Awaiting report | The team is waiting for external results. | Follow up with the facility and record report receipt. |
| Ready for review | The report is available for clinician review. | Record completion of clinician review. |
| Closed | The handoff is recorded as complete. | Reopen through the checklist if a correction is needed. |

These stages are updated manually. Moving a request does not contact a facility, schedule an appointment, retrieve a report, or perform a clinical review.

### 1. Create and assign

The coordinator creates a request with a case reference, request type, and external facility. Owner, target date, priority, and an initial note can also be supplied.

The API assigns an identifier beginning with `RF-` for referrals or `DG-` for diagnostics. New requests start with status `New`, report receipt and review both unchecked, and today's update date. The defaults are `Unassigned`, `Routine`, and no target date.

After creation, the interface clears the search, switches to All items, and opens the new request's details.

### 2. Triage the queue

The dashboard summarizes the full loaded dataset. Summary counts do not shrink when a search or queue filter is applied.

| View | Inclusion rule |
| --- | --- |
| All items | Every request, including closed requests. |
| Open requests | Any status other than Closed. |
| Needs attention | Open requests that are overdue or have owner Unassigned. A request meeting both conditions is counted once. |
| Overdue | Open requests whose target date has passed. |
| Awaiting report | Requests with that exact status. |
| Ready for review | Requests with that exact status. |
| Closed | Requests with status Closed. The Completed navigation button opens this view. |

Overdue means the end of the target date has passed in the browser's local time. A request due today is not overdue; one without a target date cannot be overdue. Urgent priority alone does not place a request in Needs attention.

The browser captures the current date when the application loads. Reload a page left open overnight to refresh date-dependent labels and overdue calculations. Demo target dates are fixed, so the overdue count changes as calendar time advances.

Search is case-insensitive and matches partial text in the request ID, case reference, request type, facility, or owner. It combines with the selected filter. Notes, status, priority, and dates are not searched.

### 3. Progress and record handoffs

Opening a request shows its workflow progress, handoff information, closure checklist, and latest note.

- Owner, target date, and priority changes save immediately through the API.
- The **Move to …** button advances one stage at a time. Moving to Ready for review also marks the report received. Moving to Closed marks both report receipt and clinician review complete.
- Notes require **Save note**. Each save replaces the latest note; there is no note history.

### 4. Record receipt, review, and corrections

The closure checklist can change the stage directly:

| Checklist action | Result |
| --- | --- |
| Check Report received | Marks the report received. If the request is Awaiting report, moves it to Ready for review; other stages stay unchanged. |
| Uncheck Report received | Clears both receipt and review. A Ready for review or Closed request returns to Awaiting report. |
| Check Clinician reviewed | Marks both receipt and review complete and moves the request to Closed, from any stage. |
| Uncheck Clinician reviewed | Clears review. A Closed request returns to Ready for review; report receipt stays as it was. |

The UI permits these shortcuts. It does not independently verify clinical actions or require an uploaded report. The checklist and stage are bookkeeping for actions taken outside the application.

## How data moves through the application

```text
React dashboard (src/App.jsx)
          │ HTTP requests to /api
          ▼
Express API (server/index.js)
          │ storage functions
          ▼
Store (server/store.js)
          ├── in-memory synthetic records
          └── MySQL workflow_items table, when configured
```

1. On page load, React fetches the items and calculates summary counts and filtered rows locally.
2. Creating a request sends JSON to the API. The API validates the required fields, applies defaults, and writes the item to the selected store.
3. Editing a request sends a partial update. The store refreshes the last-update date and returns the updated item.
4. React replaces that item in its local state and displays a success or failure message. Successful edits can immediately move a row out of the active filter.

There is no background polling or live synchronization between browsers. Reload to retrieve changes made in another browser session. Closing a detail panel does not undo edits already saved.

### API and source map

| Endpoint | Purpose |
| --- | --- |
| `GET /api/health` | Reports storage mode and checks database connectivity when MySQL is configured. |
| `GET /api/items` | Returns all requests. Filtering and search happen in the browser. |
| `POST /api/items` | Creates a request. Requires a nonblank `patientRef`, a nonblank `destination`, and `requestType` of Referral or Diagnostic. |
| `PATCH /api/items/:id` | Updates allowed fields: `owner`, `dueDate`, `status`, `priority`, `reportReceived`, `reviewed`, `notes`, and `destination`. |

The stage/checklist coupling described above is implemented in `src/App.jsx`. The PATCH endpoint does not enforce those transition rules, so direct API clients must keep fields consistent. The UI displays case reference and facility as read-only after creation, even though the API allows destination updates. There is no delete endpoint.

- `server/index.js`: routes, request creation defaults, and static build serving.
- `server/store.js`: synthetic seed data and memory/MySQL storage operations.
- `db/schema.sql`: database, table, indexes, and starter rows.
- `vite.config.js`: development proxy from `/api` to port 4000.

### Persistence

Without all three of `DB_HOST`, `DB_NAME`, and `DB_USER`, the server uses memory storage. Six synthetic requests are loaded at startup; all edits and additions are lost when the API process restarts, including a development watcher restart.

When those three variables are set, the server uses MySQL. It does not fall back to memory if the database is unavailable. `db/schema.sql` must be applied separately; the application does not create the schema automatically. MySQL preserves changes across API restarts. Its timestamp columns do not provide an audit history of previous values.

## Prototype scope

This MVP has one dermatology workspace and a fixed owner list. The displayed coordinator profile is static. Authentication, role permissions, audit history, notifications, report uploads, EHR integration, and production privacy/security controls are not implemented. Settings and notifications are disabled. Use synthetic references only and keep identifiable patient information out of the prototype.
