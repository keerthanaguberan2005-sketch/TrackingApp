import { useEffect, useMemo, useState } from 'react';
import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom';
import { CalendarRange, Bell, ShieldCheck, LayoutDashboard, FileSpreadsheet, Settings } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

async function apiFetch(path, options = {}) {
  const response = await fetch(`/api${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.detail || data.message || 'Request failed');
  return data;
}

function DashboardPage() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;
    apiFetch('/dashboard/summary')
      .then((data) => mounted && setSummary(data))
      .catch((err) => mounted && setError(err.message))
      .finally(() => mounted && setLoading(false));
    return () => { mounted = false; };
  }, []);

  if (loading) return <p>Loading live dashboard…</p>;
  if (error) return <p className="text-rose-300">{error}</p>;

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-semibold">Dashboard</h2>
      <div className="grid gap-4 md:grid-cols-4">{[
        ['Today', summary.summary.today_hours, 'hours logged today'],
        ['This Week', summary.summary.week_hours, 'hours logged this week'],
        ['This Month', summary.summary.month_hours, 'hours logged this month'],
        ['Entries', summary.summary.total_entries, 'timesheet rows'],
      ].map(([title, value, note]) => <article key={title} className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 shadow-xl"><p className="text-slate-400">{title}</p><p className="mt-3 text-3xl font-bold">{Number(value).toFixed(1)} hrs</p><p className="text-sm text-emerald-300">{note}</p></article>)}</div>
      <div className="grid gap-4 lg:grid-cols-2">
        <article className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 shadow-xl"><h3 className="text-xl font-semibold">Recent entries</h3><ul className="mt-4 space-y-3 text-slate-200">{summary.recent_entries.map(entry => <li key={entry.id} className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">{entry.work_date} — {entry.task_description} ({entry.total_hours} hrs)</li>)}</ul></article>
        <article className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 shadow-xl"><h3 className="text-xl font-semibold">Notifications</h3><ul className="mt-4 space-y-3 text-slate-200">{summary.notifications.map(item => <li key={item.id} className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">{item.message}</li>)}</ul></article>
      </div>
    </div>
  );
}

function TimesheetsPage() {
  const [entries, setEntries] = useState([]);
  const [projects, setProjects] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({ project: '', task_description: '', work_date: new Date().toISOString().slice(0, 10), start_time: '09:00', end_time: '17:00', total_hours: '8' });
  const [status, setStatus] = useState('');

  const load = () => {
    Promise.all([apiFetch('/projects'), apiFetch('/timesheets')])
      .then(([projectData, timesheetData]) => { setProjects(projectData); setEntries(timesheetData); })
      .catch((err) => setStatus(err.message));
  };

  useEffect(() => { load(); }, []);

  const submit = async (e) => {
    e.preventDefault();
    try {
      const payload = { project: Number(form.project), task_description: form.task_description, work_date: form.work_date, start_time: form.start_time, end_time: form.end_time, total_hours: Number(form.total_hours) };
      if (editingId) {
        await fetch(`/api/timesheets/${editingId}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
        setStatus('Entry updated.');
      } else {
        await apiFetch('/timesheets', { method: 'POST', body: JSON.stringify(payload) });
        setStatus('Timesheet entry saved.');
      }
      setEditingId(null);
      setForm({ project: '', task_description: '', work_date: new Date().toISOString().slice(0, 10), start_time: '09:00', end_time: '17:00', total_hours: '8' });
      load();
    } catch (err) { setStatus(err.message); }
  };

  const edit = (entry) => {
    setEditingId(entry.id);
    setForm({ project: entry.project, task_description: entry.task_description, work_date: entry.work_date, start_time: entry.start_time.slice(0, 5), end_time: entry.end_time.slice(0, 5), total_hours: entry.total_hours });
  };

  const remove = async (id) => {
    try {
      await fetch(`/api/timesheets/${id}`, { method: 'DELETE' });
      setStatus('Entry removed.');
      load();
    } catch (err) { setStatus('Delete failed'); }
  };

  return <div className="space-y-6"><h2 className="text-2xl font-semibold">Timesheets</h2>
    <form onSubmit={submit} className="grid gap-3 rounded-2xl border border-slate-800 bg-slate-900/80 p-5 md:grid-cols-2">{status && <p className="md:col-span-2 text-emerald-300">{status}</p>}
      <select className="rounded-xl border border-slate-700 bg-slate-950 p-3" value={form.project} onChange={(e) => setForm({ ...form, project: e.target.value })} required><option value="">Select project</option>{projects.map(project => <option key={project.id} value={project.id}>{project.project_name}</option>)}</select>
      <input className="rounded-xl border border-slate-700 bg-slate-950 p-3" value={form.task_description} onChange={(e) => setForm({ ...form, task_description: e.target.value })} placeholder="Task description" required />
      <input type="date" className="rounded-xl border border-slate-700 bg-slate-950 p-3" value={form.work_date} onChange={(e) => setForm({ ...form, work_date: e.target.value })} required />
      <input type="time" className="rounded-xl border border-slate-700 bg-slate-950 p-3" value={form.start_time} onChange={(e) => setForm({ ...form, start_time: e.target.value })} required />
      <input type="time" className="rounded-xl border border-slate-700 bg-slate-950 p-3" value={form.end_time} onChange={(e) => setForm({ ...form, end_time: e.target.value })} required />
      <input type="number" step="0.25" className="rounded-xl border border-slate-700 bg-slate-950 p-3" value={form.total_hours} onChange={(e) => setForm({ ...form, total_hours: e.target.value })} required />
      <button className="md:col-span-2 rounded-xl bg-cyan-500 px-4 py-3 font-semibold text-slate-950" type="submit">{editingId ? 'Update entry' : 'Save entry'}</button>
    </form>
    <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 overflow-x-auto"><table className="min-w-full text-sm"><thead><tr className="text-left text-slate-400"><th className="pb-3">Date</th><th className="pb-3">Project</th><th className="pb-3">Task</th><th className="pb-3">Hours</th><th className="pb-3">Action</th></tr></thead><tbody>{entries.map(entry => <tr key={entry.id} className="border-t border-slate-800"><td className="py-3">{entry.work_date}</td><td className="py-3">{entry.project}</td><td className="py-3">{entry.task_description}</td><td className="py-3">{entry.total_hours}</td><td className="py-3"><button onClick={() => edit(entry)} className="mr-2 rounded-lg bg-cyan-500/20 px-3 py-1 text-cyan-100">Edit</button><button onClick={() => remove(entry.id)} className="rounded-lg bg-rose-500/20 px-3 py-1 text-rose-200">Delete</button></td></tr>)}</tbody></table></div>
  </div>;
}

function ReportsPage() {
  const [daily, setDaily] = useState({ total_hours: 0, entries: [] });
  const [weekly, setWeekly] = useState({ total_hours: 0, entries: [] });
  const [monthly, setMonthly] = useState({ total_hours: 0, entries: [] });

  useEffect(() => {
    Promise.all([
      apiFetch('/reports/daily'),
      apiFetch('/reports/weekly'),
      apiFetch('/reports/monthly'),
    ]).then(([d, w, m]) => { setDaily(d); setWeekly(w); setMonthly(m); })
      .catch(() => {});
  }, []);

  const chartData = useMemo(() => [
    { name: 'Daily', hours: daily.total_hours || 0 },
    { name: 'Weekly', hours: weekly.total_hours || 0 },
    { name: 'Monthly', hours: monthly.total_hours || 0 },
  ], [daily, weekly, monthly]);

  return <div className="space-y-6"><h2 className="text-2xl font-semibold">Reports</h2>
    <div className="grid gap-4 md:grid-cols-3">{[['Daily', daily.total_hours, daily.entry_count], ['Weekly', weekly.total_hours, weekly.entry_count], ['Monthly', monthly.total_hours, monthly.entry_count]].map(([label, hours, count]) => <article key={label} className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5"><p className="text-slate-400">{label}</p><p className="mt-3 text-3xl font-bold">{Number(hours).toFixed(1)} hrs</p><p className="text-sm text-emerald-300">{count} entries</p></article>)}</div>
    <article className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5"><h3 className="text-xl font-semibold">Hours overview</h3><div className="mt-4 h-72"><ResponsiveContainer width="100%" height="100%"><BarChart data={chartData}><CartesianGrid stroke="#1f2937" /><XAxis dataKey="name" stroke="#cbd5e1" /><YAxis stroke="#cbd5e1" /><Tooltip /><Bar dataKey="hours" fill="#22d3ee" /></BarChart></ResponsiveContainer></div></article>
    <article className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5"><h3 className="text-xl font-semibold">Latest entries</h3><ul className="mt-4 space-y-3">{(daily.entries || []).slice(0, 5).map(entry => <li key={entry.id} className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">{entry.work_date} — {entry.task_description}: {entry.total_hours} hrs</li>)}</ul></article>
  </div>;
}

function SettingsPage() {
  return <div className="space-y-6"><h2 className="text-2xl font-semibold">Settings</h2><div className="grid gap-4 lg:grid-cols-2"><article className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5">Notification timings, reminder cadence, and theme settings can be controlled here.</article><article className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5">Oracle connection settings are defined in the Django backend and switch automatically when <code>USE_ORACLE_DB=true</code> is enabled.</article></div></div>;
}

function AdminPage() {
  const [users, setUsers] = useState([]);
  const [projects, setProjects] = useState([]);
  const [userForm, setUserForm] = useState({ username: '', email: '', password: '', role: 'employee' });
  const [projectForm, setProjectForm] = useState({ project_name: '', description: '' });
  const [status, setStatus] = useState('');

  const load = () => Promise.all([apiFetch('/users'), apiFetch('/projects')]).then(([userData, projectData]) => { setUsers(userData); setProjects(projectData); }).catch(() => {});

  useEffect(() => { load(); }, []);

  const createUser = async (e) => { e.preventDefault(); try { await apiFetch('/users', { method: 'POST', body: JSON.stringify(userForm) }); setStatus('User created.'); setUserForm({ username: '', email: '', password: '', role: 'employee' }); load(); } catch (err) { setStatus(err.message); } };
  const createProject = async (e) => { e.preventDefault(); try { await apiFetch('/projects', { method: 'POST', body: JSON.stringify(projectForm) }); setStatus('Project created.'); setProjectForm({ project_name: '', description: '' }); load(); } catch (err) { setStatus(err.message); } };

  return <div className="space-y-6"><h2 className="text-2xl font-semibold">Admin</h2>{status && <p className="text-emerald-300">{status}</p>}
    <div className="grid gap-4 lg:grid-cols-2">
      <form onSubmit={createUser} className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-3"><h3 className="text-xl font-semibold">Create user</h3><input className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3" value={userForm.username} onChange={(e) => setUserForm({ ...userForm, username: e.target.value })} placeholder="Username" required /><input className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3" value={userForm.email} onChange={(e) => setUserForm({ ...userForm, email: e.target.value })} placeholder="Email" required /><input type="password" className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3" value={userForm.password} onChange={(e) => setUserForm({ ...userForm, password: e.target.value })} placeholder="Password" required /><select className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3" value={userForm.role} onChange={(e) => setUserForm({ ...userForm, role: e.target.value })}><option value="employee">Employee</option><option value="manager">Manager</option><option value="admin">Admin</option></select><button className="rounded-xl bg-cyan-500 px-4 py-3 font-semibold text-slate-950" type="submit">Create user</button></form>
      <form onSubmit={createProject} className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-3"><h3 className="text-xl font-semibold">Create project</h3><input className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3" value={projectForm.project_name} onChange={(e) => setProjectForm({ ...projectForm, project_name: e.target.value })} placeholder="Project name" required /><textarea className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3" value={projectForm.description} onChange={(e) => setProjectForm({ ...projectForm, description: e.target.value })} placeholder="Description" required /><button className="rounded-xl bg-emerald-400 px-4 py-3 font-semibold text-slate-950" type="submit">Create project</button></form>
    </div>
    <article className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5">Live users: {users.length} · Live projects: {projects.length}</article>
  </div>;
}

export default function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-slate-950 text-slate-100">
        <aside className="fixed inset-y-0 left-0 w-72 border-r border-slate-800 bg-slate-950/95 p-6">
          <div className="mb-8"><h1 className="text-2xl font-bold">Daily Hours Tracking</h1><p className="text-sm text-slate-400">Django + React + Oracle-ready</p></div>
          <nav className="space-y-2">
            <NavLink className={({isActive}) => `flex items-center gap-3 rounded-xl px-4 py-3 ${isActive ? 'bg-cyan-500/10 text-cyan-200' : 'text-slate-200 hover:bg-slate-800'}`} to="/"><LayoutDashboard size={18}/>Dashboard</NavLink>
            <NavLink className={({isActive}) => `flex items-center gap-3 rounded-xl px-4 py-3 ${isActive ? 'bg-cyan-500/10 text-cyan-200' : 'text-slate-200 hover:bg-slate-800'}`} to="/timesheets"><CalendarRange size={18}/>Timesheets</NavLink>
            <NavLink className={({isActive}) => `flex items-center gap-3 rounded-xl px-4 py-3 ${isActive ? 'bg-cyan-500/10 text-cyan-200' : 'text-slate-200 hover:bg-slate-800'}`} to="/reports"><FileSpreadsheet size={18}/>Reports</NavLink>
            <NavLink className={({isActive}) => `flex items-center gap-3 rounded-xl px-4 py-3 ${isActive ? 'bg-cyan-500/10 text-cyan-200' : 'text-slate-200 hover:bg-slate-800'}`} to="/admin"><ShieldCheck size={18}/>Admin</NavLink>
            <NavLink className={({isActive}) => `flex items-center gap-3 rounded-xl px-4 py-3 ${isActive ? 'bg-cyan-500/10 text-cyan-200' : 'text-slate-200 hover:bg-slate-800'}`} to="/settings"><Settings size={18}/>Settings</NavLink>
          </nav>
          <div className="mt-10 rounded-2xl border border-slate-800 bg-slate-900/80 p-4 text-sm text-slate-300"><Bell className="mb-2" size={18}/> Browser and email notifications are implemented in the backend scheduler.</div>
        </aside>
        <main className="ml-72 p-8">
          <Routes>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/timesheets" element={<TimesheetsPage />} />
            <Route path="/reports" element={<ReportsPage />} />
            <Route path="/admin" element={<AdminPage />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}
