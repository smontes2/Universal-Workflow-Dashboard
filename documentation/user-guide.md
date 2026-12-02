# User guide

Use Handoff to track synthetic dermatology referrals and diagnostic requests from creation through report review. For the underlying workflow and data flow, see [Application workflow](application-workflow.md).

## Start the program

You need Node.js 18 or newer, as specified in the project README, and npm. Run commands from the project root, the folder containing `package.json`.

### Quick start with demo data

```bash
npm install
npm run dev
```

Open the Vite URL printed in the terminal, normally `http://localhost:5173`. This command starts both the browser development server and the Express API on port 4000. Keep the terminal running; press **Ctrl+C** to stop the program.

For demo mode, leave database settings unset. You do not need to create a `.env` file. If one already exists, remove or comment out the `DB_*` entries to use demo storage. Environment variables supplied by your shell can also enable MySQL.

Demo mode starts with six synthetic requests. Browser reloads keep changes while the API remains running, but restarting the API resets everything to the starter records. Do not enter real patient-identifying information.

### Optional: enable MySQL persistence

Use this mode when you want changes to survive application restarts. You need a running MySQL server and an account with permission to create the database/table and access the records.

1. Copy the example configuration:

   ```bash
   cp .env.example .env
   ```

2. Edit `.env` and replace the database connection values:

   | Variable | Purpose |
   | --- | --- |
   | `PORT` | Express port; default 4000. |
   | `CLIENT_ORIGIN` | Allowed browser origin; default `http://localhost:5173`. |
   | `DB_HOST` | MySQL host, such as `127.0.0.1`. |
   | `DB_PORT` | MySQL port; default 3306. |
   | `DB_NAME` | Database name; use `workflow_dashboard` with the supplied schema. |
   | `DB_USER` | Your MySQL username. |
   | `DB_PASSWORD` | Your MySQL password. Replace `your_password` from the example. |

3. Apply the schema and starter data. For example, substituting your username:

   ```bash
   mysql -h 127.0.0.1 -P 3306 -u YOUR_MYSQL_USER -p < db/schema.sql
   ```

   The script creates and selects `workflow_dashboard`. If you choose another database name, update the script's database statements too. Re-running the script ignores starter IDs already present; it does not reset existing requests.

4. Start or restart with `npm run dev`.
5. Open `http://localhost:4000/api/health`. A successful response includes `"ok": true` and `"storage": "mysql"`. Demo mode reports `"storage": "demo memory store"`.

Copying `.env.example` enables MySQL because its host, database, and username are already populated. Replace its placeholder credentials and create the schema before starting this mode.

If you change `PORT`, also change the API proxy target in `vite.config.js`. If the Vite URL changes, update `CLIENT_ORIGIN` to the actual browser origin and restart the API.

### Run the built application

```bash
npm run build
npm start
```

Open `http://localhost:4000`, or the configured Express port. Express serves both the built interface and the API. Rebuild after changing frontend source files. This startup method does not add authentication or other production controls.

## Find requests that need work

The four summary cards show **Open requests**, **Overdue**, **Awaiting report**, and **Ready for review**. Click a card to filter the queue. Counts describe all loaded records, even when you search.

Use the queue tabs to choose a view:

- **All items** includes open and closed records.
- **Open requests** excludes Closed.
- **Needs attention** includes open requests that are overdue, unassigned, or both.
- **Overdue** includes open requests past their target date.
- **Awaiting report**, **Ready for review**, and **Closed** match the named stage.

The sidebar's **Completed** button opens Closed. **Dashboard** returns to All items and clears your search. Other filter changes keep the search text, so clear it if a view looks unexpectedly empty.

Enter part of a request ID, case reference, request type, facility, or owner in **Search requests…**. Search ignores capitalization and applies within the active view. Press **⌘K** on Mac or **Ctrl+K** elsewhere to focus search when no dialog is open.

Urgent priority does not automatically make a request overdue or add it to Needs attention. Requests without target dates are never flagged overdue. Reload a page left open overnight to refresh its date calculations.

## Create a request

1. Click **New request**.
2. Enter a synthetic **Case reference**, such as `Case 2050`.
3. Choose **Referral** or **Diagnostic** as the request type.
4. Choose **Routine** or **Urgent** priority.
5. Enter the **External facility**. Case reference and facility are required.
6. Choose an **Owner**, optionally set a **Target date**, and add an **Initial note**.
7. Click **Add to queue** and wait for the success message.

The request starts at New with an automatically generated ID. Its detail panel opens immediately. Choosing Cancel, the close button, or Escape closes the form; if you entered a case reference, facility, or note, the program asks before discarding the draft.

## Edit ownership, dates, and priority

1. Click a request row, its ID, or its three-dot button to open details.
2. Change **Owner**, **Target date**, or **Priority** under Handoff information.
3. Check for the success message after each change; these fields save immediately.

Available owners are Maya Patel, Jordan Lee, Alex Morgan, and Unassigned. Case reference and external facility cannot be edited through this panel. **Close details**, the close icon, Escape, or clicking outside the panel closes it.

## Move a request through the workflow

Use the **Move to …** button under Workflow progress:

```text
New → Scheduled → Awaiting report → Ready for review → Closed
```

Update stages after completing the corresponding work outside the dashboard. Moving to Ready for review also checks Report received. Moving to Closed checks both Report received and Clinician reviewed.

For the usual report-to-review handoff:

1. Find the request in **Awaiting report** and open it.
2. Once the external report is on file outside this application, check **Report received**. The request moves to Ready for review.
3. After clinician review has actually occurred, check **Clinician reviewed**. The request closes.
4. Add a note describing the handoff and click **Save note**.

Checking Clinician reviewed can close a request from any stage and automatically marks its report received. Use it only when those activities are complete. There is no upload control; the checklist records completion only.

### Correct or reopen a request

- If review was recorded by mistake, uncheck **Clinician reviewed** on the closed request. It returns to Ready for review with the report still received.
- If report receipt was recorded by mistake, uncheck **Report received**. Review is also cleared; a Ready for review or Closed request returns to Awaiting report.

Open closed records through **Completed** or the **Closed** tab. There is no delete function in this MVP.

## Save notes

Edit **Latest note**, then click **Save note**. Wait until the success message appears and the panel shows **All changes saved**. Notes do not save as you type. Closing details with unsaved notes prompts you to discard them.

Each save replaces the previous note. Include any context you want to retain in the new text; the application does not maintain a note history.

## Other controls

- **Export view** opens the browser print dialog. Choose a printer or Save as PDF if your browser offers it. It prints the current view rather than downloading a CSV or spreadsheet.
- Row checkboxes highlight selected requests. The header checkbox selects all visible rows. Selection does not trigger bulk updates or limit printing to selected rows. Use **Clear selection** in the footer to reset it.
- The sun/moon button switches between light and dark appearance. The preference is saved in the browser when local storage is available; initially, the app uses your system preference.
- Settings, notifications, and workspace switching are unavailable in this prototype. The displayed Sam Montes profile is a fixed demo identity, not a signed-in account.

## Troubleshooting

| Problem | What to do |
| --- | --- |
| Queue will not load | Confirm both development processes are running. Check `/api/health`, fix the API or database connection, then click **Retry**. |
| MySQL is unavailable | Check that MySQL is running, the credentials and port are correct, and the schema has been applied. The server does not switch to demo storage automatically after a connection failure. |
| Update failed | Check the API connection and database, then repeat the change. Wait for a success message before relying on an edit. |
| New request cannot be added | Supply a nonblank case reference and facility, check the form's error message, and confirm the API is available. |
| No requests match | Clear search and select All items or Dashboard. |
| Changes disappeared after restart | Demo storage resets when the API restarts. Configure MySQL before creating data you need to retain. |
| Another browser's changes are missing | Reload the page. There is no automatic cross-browser refresh. Save any draft note first. |
| Built page is missing or old | Run `npm run build`, then `npm start`, and reload the browser. |

Use this program for demonstration with synthetic data. It does not provide authentication, clinical verification, EHR synchronization, or production privacy/security controls.
