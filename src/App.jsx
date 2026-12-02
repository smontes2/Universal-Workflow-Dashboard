import { useEffect, useMemo, useRef, useState } from 'react';

const API = '/api/items';
const FILTERS = ['All items', 'Open requests', 'Needs attention', 'Overdue', 'Awaiting report', 'Ready for review', 'Closed'];
const STATUSES = ['New', 'Scheduled', 'Awaiting report', 'Ready for review', 'Closed'];
const PEOPLE = ['Maya Patel', 'Jordan Lee', 'Alex Morgan', 'Unassigned'];
const today = new Date();

function Icon({ name, size = 18 }) {
  const common = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };
  const paths = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="1.4"/><rect x="14" y="3" width="7" height="7" rx="1.4"/><rect x="3" y="14" width="7" height="7" rx="1.4"/><rect x="14" y="14" width="7" height="7" rx="1.4"/></>,
    check: <><path d="m5 12 4 4L19 6"/><circle cx="12" cy="12" r="9"/></>,
    clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
    users: <><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="10" cy="7" r="4"/><path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></>,
    settings: <><circle cx="12" cy="12" r="3"/><path d="m19.4 15 .1.1a1.7 1.7 0 0 1-2.4 2.4l-.1-.1a1.7 1.7 0 0 0-2.9 1.2v.2a1.7 1.7 0 0 1-3.4 0v-.2a1.7 1.7 0 0 0-2.9-1.2l-.1.1a1.7 1.7 0 1 1-2.4-2.4l.1-.1a1.7 1.7 0 0 0-1.2-2.9H4a1.7 1.7 0 0 1 0-3.4h.2a1.7 1.7 0 0 0 1.2-2.9l-.1-.1a1.7 1.7 0 1 1 2.4-2.4l.1.1a1.7 1.7 0 0 0 2.9-1.2V2a1.7 1.7 0 0 1 3.4 0v.2a1.7 1.7 0 0 0 2.9 1.2l.1-.1a1.7 1.7 0 1 1 2.4 2.4l-.1.1a1.7 1.7 0 0 0 1.2 2.9h.2a1.7 1.7 0 0 1 0 3.4h-.2a1.7 1.7 0 0 0-1.2 2.9Z"/></>,
    plus: <><path d="M12 5v14M5 12h14"/></>,
    search: <><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4 4"/></>,
    moon: <path d="M20.9 13A9 9 0 0 1 11 3.1 9 9 0 1 0 20.9 13Z"/>,
    sun: <><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></>,
    bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></>,
    chevron: <path d="m9 18 6-6-6-6"/>,
    arrow: <><path d="M7 17 17 7M7 7h10v10"/></>,
    more: <><circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/></>,
    close: <><path d="m18 6-12 12M6 6l12 12"/></>,
    file: <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h8"/></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></>
  };
  return <svg {...common}>{paths[name] || paths.grid}</svg>;
}

const initials = (name = '') => name.split(' ').filter(Boolean).map((part) => part[0]).join('').slice(0, 2).toUpperCase();
const isOverdue = (item) => item.status !== 'Closed' && item.dueDate && new Date(`${item.dueDate}T23:59:59`) < today;
const dateLabel = (value) => value ? new Date(`${value}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : 'Not set';

// Native dialogs provide focus containment, Escape handling, and focus restoration.
function useModalDialog() {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    const overflow = document.body.style.overflow;
    dialog.showModal();
    document.body.style.overflow = 'hidden';
    return () => {
      dialog.close();
      document.body.style.overflow = overflow;
    };
  }, []);
  return ref;
}

export default function App() {
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme || 'light');

  function toggleTheme() {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = nextTheme;
    document.querySelector('meta[name="theme-color"]').content = nextTheme === 'dark' ? '#101722' : '#f5f7fa';
    setTheme(nextTheme);
    try { localStorage.setItem('handoff-theme-v1', nextTheme); } catch { /* Theme still works when storage is unavailable. */ }
  }

  const [items, setItems] = useState([]);
  const [filter, setFilter] = useState('All items');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [showCreate, setShowCreate] = useState(false);
  const [toast, setToast] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [checkedIds, setCheckedIds] = useState([]);
  const searchRef = useRef(null);
  const toastTimer = useRef(null);

  function notify(message, failed = false) {
    window.clearTimeout(toastTimer.current);
    setToast({ message, failed });
    toastTimer.current = window.setTimeout(() => setToast(''), 3500);
  }

  useEffect(() => {
    const shortcut = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k' && !document.querySelector('dialog[open]')) {
        event.preventDefault();
        searchRef.current?.focus();
      }
    };
    document.addEventListener('keydown', shortcut);
    return () => {
      document.removeEventListener('keydown', shortcut);
      window.clearTimeout(toastTimer.current);
    };
  }, []);

  async function reload() {
    setLoading(true);
    try {
      const response = await fetch(API);
      if (!response.ok) throw new Error('Could not reach the dashboard API.');
      setItems(await response.json());
      setError('');
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }
  useEffect(() => { reload(); }, []);

  const counts = useMemo(() => ({
    open: items.filter((item) => item.status !== 'Closed').length,
    overdue: items.filter(isOverdue).length,
    awaiting: items.filter((item) => item.status === 'Awaiting report').length,
    review: items.filter((item) => item.status === 'Ready for review').length,
    unassigned: items.filter((item) => item.status !== 'Closed' && item.owner === 'Unassigned').length,
    attention: items.filter((item) => item.status !== 'Closed' && (isOverdue(item) || item.owner === 'Unassigned')).length
  }), [items]);

  const visibleItems = useMemo(() => items.filter((item) => {
    const q = search.toLowerCase().trim();
    const matchesSearch = !q || [item.id, item.patientRef, item.requestType, item.destination, item.owner].some((value) => value?.toLowerCase().includes(q));
    const matchesFilter = filter === 'All items'
      || (filter === 'Open requests' && item.status !== 'Closed')
      || (filter === 'Overdue' && isOverdue(item))
      || (filter === 'Needs attention' && item.status !== 'Closed' && (isOverdue(item) || item.owner === 'Unassigned'))
      || (filter === 'Awaiting report' && item.status === filter)
      || (filter === 'Ready for review' && item.status === filter)
      || (filter === 'Closed' && item.status === filter);
    return matchesSearch && matchesFilter;
  }), [items, search, filter]);

  const selected = items.find((item) => item.id === selectedId) || null;

  async function patchItem(id, patch, message) {
    try {
      const response = await fetch(`${API}/${encodeURIComponent(id)}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(patch) });
      if (!response.ok) throw new Error('Update failed. Please try again.');
      const updated = await response.json();
      setItems((current) => current.map((item) => item.id === id ? updated : item));
      notify(message || 'Request updated');
      return true;
    } catch {
      notify('Update failed. Check your connection and try again.', true);
      return false;
    }
  }

  async function createRequest(form) {
    const response = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
    if (!response.ok) { const body = await response.json(); throw new Error(body.error || 'Could not create request'); }
    const newItem = await response.json();
    setItems((current) => [newItem, ...current]);
    setSelectedId(newItem.id);
    setFilter('All items');
    setSearch('');
    setShowCreate(false);
    notify('Request added to the work queue');
  }

  return <div className="app-shell"><a className="skip-link" href="#main-content">Skip to main content</a>
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark">H</div><div><strong>handoff</strong><span>WORKFLOW HUB</span></div></div>
      <div className="workspace-label">WORKSPACE</div>
      <button className="workspace-switch" disabled aria-label="Dermatology workspace" title="Dermatology is the only workspace in this prototype"><span className="workspace-icon">D</span><span><b>Dermatology</b><small>Outpatient clinic</small></span></button>
      <div className="nav-label">MENU</div>
      <nav className="side-nav" aria-label="Request views">
        <button className={`nav-item ${filter === 'All items' ? 'active' : ''}`} aria-label="Dashboard" title="Dashboard" onClick={() => { setFilter('All items'); setSearch(''); }}><Icon name="grid"/><span>Dashboard</span><span className="nav-count">{counts.open}</span></button>
        <button className={`nav-item ${filter === 'Needs attention' ? 'active' : ''}`} aria-label="Needs attention" title="Needs attention" onClick={() => setFilter('Needs attention')}><Icon name="clock"/><span>Needs attention</span><span className="nav-count alert-count">{counts.attention}</span></button>
        <button className="nav-item" aria-label="All requests" title="All requests" onClick={() => setFilter('All items')}><Icon name="file"/><span>All requests</span></button>
        <button className={`nav-item ${filter === 'Closed' ? 'active' : ''}`} aria-label="Completed" title="Completed" onClick={() => setFilter('Closed')}><Icon name="check"/><span>Completed</span></button>
      </nav>
      <div className="nav-label workflow-label">WORKFLOW</div>
      <div className="workflow-switch" aria-label="Referral and diagnostics workflow"><span className="workflow-dot"/><span>Referral & diagnostics</span></div>
      <div className="sidebar-bottom">
        <div className="help-card"><div className="help-bulb">✦</div><b>Keep handoffs moving</b><p>Every request has an owner, next step, and clear finish line.</p><button onClick={() => setFilter('Needs attention')}>View attention queue <Icon name="arrow" size={14}/></button></div>
        <button className="nav-item settings-link" disabled aria-label="Settings" title="Settings are not available in this prototype"><Icon name="settings"/><span>Settings</span></button>
        <div className="profile"><div className="avatar avatar-you">SM</div><div><b>Sam Montes</b><small>Care coordinator</small></div><Icon name="more" size={18}/></div>
      </div>
    </aside>

    <main className="main-area" id="main-content" tabIndex={-1}>
      <header className="topbar"><div className="breadcrumbs">Workspaces <Icon name="chevron" size={14}/> <b>Dermatology</b></div><div className="top-actions"><span className="today-pill"><span className="live-dot"/> Today, {today.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span><button className="icon-button theme-toggle" type="button" onClick={toggleTheme} aria-label="Dark mode" aria-pressed={theme === 'dark'} title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}><Icon name={theme === 'dark' ? 'sun' : 'moon'}/></button><button className="icon-button notification" disabled aria-label="Notifications" title="Notifications are not available in this prototype"><Icon name="bell"/></button><div className="avatar avatar-you small-avatar">SM</div></div></header>
      <div className="page-content">
        <div className="page-heading"><div><div className="eyebrow"><span className="eyebrow-dot"/> CARE OPERATIONS <span className="eyebrow-line"/> REFERRAL TRACKING</div><h1>Good morning, Sam <span className="wave">✳</span></h1><p className="subtitle">Here’s what needs your team’s attention today.</p></div><button className="primary-button" onClick={() => setShowCreate(true)}><Icon name="plus"/> New request</button></div>

        {error && <div className="error-banner" role="alert"><span>{error} Check your connection and try again.</span><button className="secondary-button" onClick={reload} disabled={loading}>Retry</button></div>}
        <section className="metric-grid" aria-label="Workflow summary">
          <MetricCard title="Open requests" value={loading || error ? '—' : counts.open} detail="Across your workflow" tone="blue" icon="file" active={filter === 'Open requests'} onClick={() => setFilter('Open requests')} />
          <MetricCard title="Overdue" value={loading || error ? '—' : counts.overdue} detail="Past the target date" tone="coral" icon="clock" active={filter === 'Overdue'} onClick={() => setFilter('Overdue')} />
          <MetricCard title="Awaiting report" value={loading || error ? '—' : counts.awaiting} detail="External response needed" tone="amber" icon="arrow" active={filter === 'Awaiting report'} onClick={() => setFilter('Awaiting report')} />
          <MetricCard title="Ready for review" value={loading || error ? '—' : counts.review} detail="Report received" tone="green" icon="check" active={filter === 'Ready for review'} onClick={() => setFilter('Ready for review')} />
        </section>

        <section className="queue-section">
          <div className="section-title-row"><div><h2>Request queue <span className="total-chip">{visibleItems.length}</span></h2><p>Track every handoff from request to reviewed report.</p></div><div className="section-actions"><button className="secondary-button export-button" onClick={() => window.print()}>Export view <span>↗</span></button></div></div>
          <div className="queue-toolbar"><div className="filter-tabs" aria-label="Filter requests">{FILTERS.map((item) => <button key={item} aria-pressed={filter === item} className={`filter-tab ${filter === item ? 'selected' : ''}`} onClick={() => setFilter(item)}>{item}{item === 'Needs attention' && <span className="tab-alert">{counts.attention}</span>}</button>)}</div><label className="search-box"><Icon name="search" size={17}/><input ref={searchRef} type="search" name="search" aria-label="Search requests" placeholder="Search requests…" value={search} onChange={(event) => setSearch(event.target.value)}/><kbd>{/Mac|iPhone|iPad/.test(navigator.platform) ? '⌘' : 'Ctrl'} K</kbd></label></div>
          <div className="table-wrap" role="region" aria-label="Request queue" tabIndex={0}><table aria-label="Requests" aria-busy={loading}><thead><tr><th><input aria-label="Select all visible requests" type="checkbox" disabled={!visibleItems.length || loading} checked={visibleItems.length > 0 && visibleItems.every((item) => checkedIds.includes(item.id))} ref={(node) => { if (node) node.indeterminate = visibleItems.some((item) => checkedIds.includes(item.id)) && !visibleItems.every((item) => checkedIds.includes(item.id)); }} onChange={(event) => setCheckedIds((ids) => event.target.checked ? [...new Set([...ids, ...visibleItems.map((item) => item.id)])] : ids.filter((id) => !visibleItems.some((item) => item.id === id)))}/></th><th>REQUEST</th><th>TYPE</th><th>STATUS</th><th>OWNER</th><th>DUE DATE</th><th>LAST UPDATE</th><th></th></tr></thead><tbody>
            {loading ? <tr><td colSpan="8" className="empty-row" role="status">Loading your request queue…</td></tr> : visibleItems.map((item) => <tr key={item.id} className={(selectedId === item.id || checkedIds.includes(item.id)) ? 'row-selected' : ''} onClick={() => setSelectedId(item.id)}>
              <td onClick={(event) => event.stopPropagation()}><input aria-label={`Select ${item.id}`} type="checkbox" checked={checkedIds.includes(item.id)} onChange={(event) => setCheckedIds((ids) => event.target.checked ? [...ids, item.id] : ids.filter((id) => id !== item.id))}/></td>
              <td><div className="request-cell"><span className={`type-mark ${item.requestType === 'Referral' ? 'referral-mark' : 'diagnostic-mark'}`}><Icon name={item.requestType === 'Referral' ? 'users' : 'file'} size={16}/></span><span><button className="request-link" onClick={(event) => { event.stopPropagation(); setSelectedId(item.id); }}>{item.id}</button><small>{item.patientRef} <span>·</span> {item.destination}</small></span></div></td>
              <td><span className="type-label">{item.requestType}</span></td>
              <td><Status status={item.status}/>{isOverdue(item) && <span className="overdue-inline">Overdue</span>}</td>
              <td><div className={`owner-cell ${item.owner === 'Unassigned' ? 'unassigned' : ''}`}><span className="avatar owner-avatar">{item.owner === 'Unassigned' ? '+' : initials(item.owner)}</span>{item.owner}</div></td>
              <td><span className={isOverdue(item) ? 'due-overdue' : 'due-date'}>{dateLabel(item.dueDate)}{isOverdue(item) && <small> {Math.max(1, Math.floor((today - new Date(`${item.dueDate}T12:00:00`)) / 86400000))}d overdue</small>}</span></td>
              <td className="last-update">{dateLabel(item.lastUpdate)}</td><td><button className="row-more" aria-label={`Open ${item.id}`} onClick={(event) => { event.stopPropagation(); setSelectedId(item.id); }}><Icon name="more" size={18}/></button></td>
            </tr>)}
            {!loading && !error && !visibleItems.length && <tr><td colSpan="8" className="empty-row">No requests match this view. Try another filter or add a new request.</td></tr>}
          </tbody></table></div>
          <div className="table-footer"><span>Showing <b>{visibleItems.length}</b> of <b>{items.length}</b> requests</span><span>{checkedIds.length > 0 && <>{checkedIds.length} selected <button className="text-button" onClick={() => setCheckedIds([])}>Clear selection</button></>}</span></div>
        </section>
        <div className="privacy-note"><span className="lock-icon">◈</span> Demo mode uses synthetic case references. Keep identifiable patient information out of this prototype.</div>
      </div>
    </main>
    {selected && <DetailPanel key={selected.id} toast={toast} item={selected} onClose={() => setSelectedId(null)} onPatch={patchItem}/>}
    {showCreate && <CreateModal onClose={() => setShowCreate(false)} onCreate={createRequest}/>}
    {!selected && !showCreate && <Toast toast={toast}/>}
  </div>;
}

function Toast({ toast }) {
  return <div className={`toast ${toast ? 'toast-visible' : ''} ${toast.failed ? 'toast-error' : ''}`} role="status" aria-live="polite" aria-atomic="true">{toast && <><span aria-hidden="true">{toast.failed ? '!' : '✓'}</span>{toast.message}</>}</div>;
}

function MetricCard({ title, value, detail, tone, icon, active, onClick }) {
  return <button className={`metric-card ${active ? 'metric-active' : ''}`} aria-pressed={Boolean(active)} onClick={onClick}><div className="metric-top"><span>{title}</span><span className={`metric-icon ${tone}`}><Icon name={icon} size={17}/></span></div><div className="metric-value">{value}</div><div className="metric-detail">{detail}</div><div className={`metric-accent ${tone}`}/></button>;
}

function Status({ status }) {
  const style = { 'New': 'new', 'Scheduled': 'scheduled', 'Awaiting report': 'awaiting', 'Ready for review': 'review', 'Closed': 'closed' }[status];
  return <span className={`status-badge ${style}`}><i/>{status}</span>;
}

function DetailPanel({ item, onClose, onPatch, toast }) {
  const dialogRef = useModalDialog();
  const [notes, setNotes] = useState(item.notes || '');
  const [saving, setSaving] = useState(false);
  const dirty = notes !== (item.notes || '');
  function close() {
    if (!saving && (!dirty || window.confirm('Discard unsaved note changes?'))) onClose();
  }
  async function saveNotes() {
    setSaving(true);
    await onPatch(item.id, { notes }, 'Note saved');
    setSaving(false);
  }
  const current = STATUSES.indexOf(item.status);
  const next = STATUSES[current + 1];
  return <dialog ref={dialogRef} className="detail-dialog" aria-labelledby="detail-title" onCancel={(event) => { event.preventDefault(); close(); }} onClick={(event) => event.target === event.currentTarget && close()}><aside className="detail-panel"><div className="detail-top"><span>REQUEST DETAILS</span><button className="icon-button" aria-label="Close request details" onClick={close}><Icon name="close"/></button></div><div className="detail-heading"><div className={`type-mark large-mark ${item.requestType === 'Referral' ? 'referral-mark' : 'diagnostic-mark'}`}><Icon name={item.requestType === 'Referral' ? 'users' : 'file'}/></div><div><div className="detail-id">{item.id}</div><h2 id="detail-title">{item.requestType}</h2></div></div><Status status={item.status}/>
    <div className="detail-section"><h3>Workflow progress</h3><div className="progress-list">{STATUSES.map((status, index) => <div className={`progress-step ${index < current ? 'done' : index === current ? 'current' : ''}`} key={status}><span className="progress-node">{index < current ? '✓' : index + 1}</span><span>{status}</span></div>)}</div>{next && <button className="advance-button" onClick={() => onPatch(item.id, { status: next, ...(next === 'Ready for review' ? { reportReceived: true } : next === 'Closed' ? { reportReceived: true, reviewed: true } : {}) }, `Moved to ${next}`)}>Move to {next}<Icon name="chevron" size={16}/></button>}</div>
    <div className="detail-section"><h3>Handoff information</h3><div className="detail-field"><label>Case reference</label><b>{item.patientRef}</b></div><div className="detail-field"><label>External facility</label><b>{item.destination}</b></div><div className="detail-field"><label htmlFor="detail-owner">Owner</label><select id="detail-owner" value={item.owner} onChange={(event) => onPatch(item.id, { owner: event.target.value }, 'Owner updated')}>{PEOPLE.map((person) => <option key={person}>{person}</option>)}</select></div><div className="detail-field"><label htmlFor="detail-due-date">Target date</label><input id="detail-due-date" type="date" value={item.dueDate || ''} onChange={(event) => onPatch(item.id, { dueDate: event.target.value }, 'Target date updated')}/></div><div className="detail-field"><label htmlFor="detail-priority">Priority</label><select id="detail-priority" value={item.priority} onChange={(event) => onPatch(item.id, { priority: event.target.value }, 'Priority updated')}><option>Routine</option><option>Urgent</option></select></div></div>
    <div className="detail-section"><h3>Closure checklist</h3><label className="check-row"><input type="checkbox" checked={item.reportReceived} onChange={(event) => onPatch(item.id, { reportReceived: event.target.checked, reviewed: event.target.checked ? item.reviewed : false, status: event.target.checked && item.status === 'Awaiting report' ? 'Ready for review' : !event.target.checked && ['Ready for review', 'Closed'].includes(item.status) ? 'Awaiting report' : item.status }, event.target.checked ? 'Report marked received' : 'Report marked outstanding')}/><span className="custom-check">✓</span><span><b>Report received</b><small>External results are on file</small></span></label><label className="check-row"><input type="checkbox" checked={item.reviewed} onChange={(event) => onPatch(item.id, { reviewed: event.target.checked, reportReceived: event.target.checked ? true : item.reportReceived, status: event.target.checked ? 'Closed' : item.status === 'Closed' ? 'Ready for review' : item.status }, event.target.checked ? 'Request closed after review' : 'Review reopened')}/><span className="custom-check">✓</span><span><b>Clinician reviewed</b><small>Required before closing the request</small></span></label></div>
    <div className="detail-section notes-section"><h3><label htmlFor="request-notes">Latest note</label></h3><textarea id="request-notes" name="notes" value={notes} disabled={saving} onChange={(event) => setNotes(event.target.value)} placeholder="Add a note about the latest handoff…" rows="3"/><div className="note-actions"><small>{dirty ? 'Unsaved changes' : 'All changes saved'}</small><button className="secondary-button" disabled={!dirty || saving} onClick={saveNotes}>{saving ? 'Saving…' : 'Save note'}</button></div></div><div className="detail-bottom"><button className="secondary-button" onClick={close}>Close details</button></div>
  <Toast toast={toast}/></aside></dialog>;
}

function CreateModal({ onClose, onCreate }) {
  const dialogRef = useModalDialog();
  const [form, setForm] = useState({ patientRef: '', requestType: 'Referral', destination: '', owner: 'Unassigned', dueDate: '', priority: 'Routine', notes: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const close = () => { if (!saving && (!(form.patientRef || form.destination || form.notes) || window.confirm('Discard this new request?'))) onClose(); };
  const change = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));
  async function submit(event) {
    event.preventDefault(); setSaving(true); setError('');
    try { await onCreate(form); } catch (err) { setError(err.message); setSaving(false); }
  }
  return <dialog ref={dialogRef} className="modal-backdrop" aria-labelledby="create-title" onCancel={(event) => { event.preventDefault(); close(); }} onClick={(event) => event.target === event.currentTarget && close()}><form className="create-modal" onSubmit={submit} aria-busy={saving}><div className="modal-top"><div><span className="eyebrow">NEW HANDOFF</span><h2 id="create-title">Add a request</h2><p>Start tracking a referral or diagnostic order.</p></div><button type="button" className="icon-button" disabled={saving} aria-label="Close new request" onClick={close}><Icon name="close"/></button></div>
    <label>Case reference<input disabled={saving} required name="patientRef" autoComplete="off" placeholder="e.g. Case 2050" value={form.patientRef} onChange={change('patientRef')}/></label><div className="form-row"><label>Request type<select disabled={saving} name="requestType" value={form.requestType} onChange={change('requestType')}><option>Referral</option><option>Diagnostic</option></select></label><label>Priority<select disabled={saving} name="priority" value={form.priority} onChange={change('priority')}><option>Routine</option><option>Urgent</option></select></label></div><label>External facility<input disabled={saving} required name="destination" autoComplete="off" placeholder="Facility or specialist…" value={form.destination} onChange={change('destination')}/></label><div className="form-row"><label>Owner<select disabled={saving} name="owner" value={form.owner} onChange={change('owner')}>{PEOPLE.map((person) => <option key={person}>{person}</option>)}</select></label><label>Target date<input disabled={saving} name="dueDate" type="date" value={form.dueDate} onChange={change('dueDate')}/></label></div><label>Initial note <textarea disabled={saving} name="notes" placeholder="What should the next person know?" rows="3" value={form.notes} onChange={change('notes')}/></label>{error && <div className="form-error" role="alert">{error}</div>}<div className="modal-actions"><button type="button" className="secondary-button" disabled={saving} onClick={close}>Cancel</button><button className="primary-button" disabled={saving}>{saving ? 'Adding…' : <><Icon name="plus"/> Add to queue</>}</button></div></form></dialog>;
}
