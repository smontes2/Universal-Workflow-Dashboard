import mysql from 'mysql2/promise';

const demoRows = [
  { id: 'RF-2048', patientRef: 'Case 2048', requestType: 'Referral', destination: 'Northside Dermatology', status: 'Awaiting report', owner: 'Maya Patel', dueDate: '2026-11-28', lastUpdate: '2026-11-26', priority: 'Urgent', reportReceived: false, reviewed: false, notes: 'Called facility; report still outstanding.' },
  { id: 'DG-2047', patientRef: 'Case 2047', requestType: 'Diagnostic', destination: 'Lakeside Pathology', status: 'Ready for review', owner: 'Jordan Lee', dueDate: '2026-11-29', lastUpdate: '2026-11-27', priority: 'Routine', reportReceived: true, reviewed: false, notes: 'Pathology report received.' },
  { id: 'RF-2046', patientRef: 'Case 2046', requestType: 'Referral', destination: 'Binghamton Skin Center', status: 'Scheduled', owner: 'Maya Patel', dueDate: '2026-12-02', lastUpdate: '2026-11-27', priority: 'Routine', reportReceived: false, reviewed: false, notes: 'Consult scheduled for next week.' },
  { id: 'DG-2045', patientRef: 'Case 2045', requestType: 'Diagnostic', destination: 'UHS Imaging', status: 'Awaiting report', owner: 'Unassigned', dueDate: '2026-11-26', lastUpdate: '2026-11-21', priority: 'Urgent', reportReceived: false, reviewed: false, notes: 'Follow up with external facility.' },
  { id: 'RF-2044', patientRef: 'Case 2044', requestType: 'Referral', destination: 'Southern Tier Dermatology', status: 'Closed', owner: 'Jordan Lee', dueDate: '2026-11-25', lastUpdate: '2026-11-27', priority: 'Routine', reportReceived: true, reviewed: true, notes: 'Report reviewed; handoff complete.' },
  { id: 'DG-2043', patientRef: 'Case 2043', requestType: 'Diagnostic', destination: 'Lourdes Lab', status: 'New', owner: 'Unassigned', dueDate: '2026-12-03', lastUpdate: '2026-11-27', priority: 'Routine', reportReceived: false, reviewed: false, notes: 'New diagnostic order entered.' }
];

const mysqlConfigured = Boolean(process.env.DB_HOST && process.env.DB_NAME && process.env.DB_USER);
let pool;
if (mysqlConfigured) {
  pool = mysql.createPool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 3306),
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD || '',
    waitForConnections: true,
    connectionLimit: 5,
    dateStrings: true
  });
}

let memoryItems = structuredClone(demoRows);

function fromDb(row) {
  return {
    id: row.id, patientRef: row.patient_ref, requestType: row.request_type,
    destination: row.destination, status: row.status, owner: row.owner || 'Unassigned',
    dueDate: row.due_date, lastUpdate: row.last_update, priority: row.priority,
    reportReceived: Boolean(row.report_received), reviewed: Boolean(row.reviewed), notes: row.notes || ''
  };
}

export async function listItems() {
  if (!pool) return structuredClone(memoryItems);
  const [rows] = await pool.query('SELECT * FROM workflow_items ORDER BY FIELD(status, \'Awaiting report\', \'Ready for review\', \'New\', \'Scheduled\', \'Closed\'), due_date');
  return rows.map(fromDb);
}

export async function createItem(item) {
  if (!pool) {
    memoryItems.unshift(item);
    return item;
  }
  await pool.execute(
    `INSERT INTO workflow_items
      (id, patient_ref, request_type, destination, status, owner, due_date, last_update, priority, report_received, reviewed, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [item.id, item.patientRef, item.requestType, item.destination, item.status, item.owner, item.dueDate || null, item.lastUpdate, item.priority, item.reportReceived, item.reviewed, item.notes]
  );
  return item;
}

export async function updateItem(id, patch) {
  if (!pool) {
    const index = memoryItems.findIndex((item) => item.id === id);
    if (index < 0) return null;
    memoryItems[index] = { ...memoryItems[index], ...patch, lastUpdate: new Date().toISOString().slice(0, 10) };
    return memoryItems[index];
  }
  const fields = {
    owner: 'owner', dueDate: 'due_date', status: 'status', priority: 'priority',
    reportReceived: 'report_received', reviewed: 'reviewed', notes: 'notes', destination: 'destination'
  };
  const updates = Object.entries(patch).filter(([key]) => fields[key]);
  if (!updates.length) return (await listItems()).find((item) => item.id === id) || null;
  const setClause = updates.map(([key]) => `${fields[key]} = ?`).join(', ');
  const values = updates.map(([key, value]) => ['reportReceived', 'reviewed'].includes(key) ? Number(Boolean(value)) : value);
  const [result] = await pool.execute(`UPDATE workflow_items SET ${setClause}, last_update = CURRENT_DATE WHERE id = ?`, [...values, id]);
  if (!result.affectedRows) return null;
  return (await listItems()).find((item) => item.id === id) || null;
}

export async function health() {
  if (!pool) return { storage: 'demo memory store' };
  await pool.query('SELECT 1');
  return { storage: 'mysql' };
}
