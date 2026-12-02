# Handoff — Universal Workflow Dashboard MVP

A functional prototype for the dermatology referral and diagnostic workflow in the SSIE 510 presentation. It centers the coordinator's work queue, highlights overdue or unassigned handoffs, shows progress through report receipt and clinician review, and records ownership and notes.

## Documentation

- [Application workflow](documentation/application-workflow.md): request stages, queue rules, data flow, API, and storage behavior.
- [User guide](documentation/user-guide.md): setup, everyday operation, report review, and troubleshooting.

## Run locally

Requires Node.js 18 or newer. From this folder:

```bash
npm install
npm run dev
```

Open the Vite URL printed in the terminal (normally `http://localhost:5173`). The Express API runs at `http://localhost:4000`.

By default, the API uses a small in-memory dataset of synthetic case references. Changes persist only until the API process restarts. To use MySQL:

1. Create a database user/password and copy `.env.example` to `.env`.
2. Fill in the `DB_*` values.
3. Run `db/schema.sql` in MySQL to create the database and starter rows.
4. Run `npm run dev`.

The API supports listing, adding, and updating workflow items. The UI supports search, queue filters, owner/target-date/priority edits, workflow progression, report receipt, clinician review, and request creation.

## Prototype boundaries

- This is a demonstration, not an EHR integration. Updates are manual.
- Demo records use synthetic case references. Do not enter real patient-identifying information.
- Authentication, role permissions, audit history, notifications, attachment storage, and production-grade privacy/security controls are outside this MVP.
- The workflow is currently configured for dermatology referrals and diagnostics; the presentation's universal concept would need workflow-specific stages and rules before rollout to other departments.
