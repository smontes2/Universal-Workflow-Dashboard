import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createItem, health, listItems, updateItem } from './store.js';

const app = express();
const port = Number(process.env.PORT || 4000);
app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }));
app.use(express.json());

app.get('/api/health', async (_req, res) => {
  try { res.json({ ok: true, ...(await health()) }); }
  catch (error) { res.status(503).json({ ok: false, error: 'Database unavailable', detail: error.message }); }
});

app.get('/api/items', async (_req, res) => {
  try { res.json(await listItems()); }
  catch (error) { res.status(500).json({ error: 'Could not load workflow items', detail: error.message }); }
});

app.post('/api/items', async (req, res) => {
  const { patientRef, requestType, destination, owner, dueDate, priority, notes } = req.body || {};
  if (!patientRef?.trim() || !destination?.trim() || !['Referral', 'Diagnostic'].includes(requestType)) {
    return res.status(400).json({ error: 'Case reference, destination, and a valid request type are required.' });
  }
  const id = `${requestType === 'Referral' ? 'RF' : 'DG'}-${Date.now().toString().slice(-6)}`;
  const item = {
    id, patientRef: patientRef.trim(), requestType, destination: destination.trim(),
    status: 'New', owner: owner?.trim() || 'Unassigned', dueDate: dueDate || null,
    lastUpdate: new Date().toISOString().slice(0, 10), priority: priority === 'Urgent' ? 'Urgent' : 'Routine',
    reportReceived: false, reviewed: false, notes: notes?.trim() || ''
  };
  try { res.status(201).json(await createItem(item)); }
  catch (error) { res.status(500).json({ error: 'Could not create workflow item', detail: error.message }); }
});

app.patch('/api/items/:id', async (req, res) => {
  const allowed = ['owner', 'dueDate', 'status', 'priority', 'reportReceived', 'reviewed', 'notes', 'destination'];
  const patch = Object.fromEntries(Object.entries(req.body || {}).filter(([key]) => allowed.includes(key)));
  try {
    const item = await updateItem(req.params.id, patch);
    if (!item) return res.status(404).json({ error: 'Workflow item not found.' });
    res.json(item);
  } catch (error) { res.status(500).json({ error: 'Could not update workflow item', detail: error.message }); }
});

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dist = path.resolve(__dirname, '../dist');
app.use(express.static(dist));
app.get('*', (_req, res) => res.sendFile(path.join(dist, 'index.html'), (error) => {
  if (error) res.status(404).send('Build the client with npm run build, or run the Vite dev server with npm run dev.');
}));

app.listen(port, () => console.log(`Workflow dashboard API listening on http://localhost:${port}`));
