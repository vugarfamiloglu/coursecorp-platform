import { useState } from 'react';
import { api } from '../api';
import type { Course } from '../types';
import { Icon, toast, confirmDialog } from '../ui';
import { useApi, Resizable, fmtDate } from '../components';

export default function AdminUsers() {
  const { data, reload } = useApi<any[]>(() => api.users());
  const { data: courses } = useApi<Course[]>(() => api.courses());
  const [open, setOpen] = useState(false);
  const [assign, setAssign] = useState<{ id: string; name: string } | null>(null);
  const [f, setF] = useState({ name: '', email: '', password: 'Learn1234!', role: 'learner', department: '' });
  const [courseId, setCourseId] = useState('');

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.name.trim() || !f.email.trim()) return;
    try { await api.createUser(f); toast('success', 'User created'); setOpen(false); setF({ name: '', email: '', password: 'Learn1234!', role: 'learner', department: '' }); reload(); }
    catch (err) { toast('error', (err as Error).message); }
  };
  const del = async (u: any) => {
    if (await confirmDialog({ title: 'Delete user?', body: `Remove ${u.name} and all their enrolments and certificates?`, ok: 'Delete', danger: true })) {
      try { await api.deleteUser(u.id); toast('success', 'User removed'); reload(); } catch (err) { toast('error', (err as Error).message); }
    }
  };
  const doAssign = async () => {
    if (!courseId || !assign) return;
    await api.assign(assign.id, courseId);
    toast('success', `Assigned to ${assign.name}`);
    setAssign(null); setCourseId('');
  };

  return (
    <>
      <div className="page-head spread wrap">
        <div><h2 className="page-h">Users</h2><p className="page-sub">Manage learners and admins, and assign training.</p></div>
        <button className="btn brand" onClick={() => setOpen(true)}><Icon name="plus" size={15} />New user</button>
      </div>

      <div className="card">
        <Resizable>
          <table className="rt">
            <thead><tr><th>Name</th><th style={{ width: 130 }}>Role</th><th style={{ width: 140 }}>Department</th><th style={{ width: 110 }}>Completed</th><th style={{ width: 200 }}>Actions</th></tr></thead>
            <tbody>
              {(data ?? []).map((u) => (
                <tr key={u.id}>
                  <td><b>{u.name}</b><div className="faint mono" style={{ fontSize: 11 }}>{u.email}</div></td>
                  <td>{u.role === 'admin' ? <span className="pill prog"><Icon name="lock" size={12} />Admin</span> : <span className="cat">Learner</span>}</td>
                  <td>{u.department || '—'}</td>
                  <td><span className="pill done"><Icon name="award" size={12} /> {u.completed}</span></td>
                  <td><div className="row" style={{ gap: 6 }}><button className="btn sm" onClick={() => setAssign({ id: u.id, name: u.name })}><Icon name="layers" size={13} />Assign</button><button className="btn ghost sm" onClick={() => del(u)}><Icon name="trash" size={13} /></button></div></td>
                </tr>
              ))}
              {(!data || data.length === 0) && <tr><td colSpan={5}><div className="empty"><span className="i"><Icon name="users" size={20} /></span>No users.</div></td></tr>}
            </tbody>
          </table>
        </Resizable>
      </div>

      {open && (
        <div className="overlay" onClick={(e) => { if ((e.target as HTMLElement).classList.contains('overlay')) setOpen(false); }}>
          <form className="modal" onSubmit={create}>
            <h3>New user</h3>
            <div className="field"><label>Full name</label><input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} autoFocus required /></div>
            <div className="field"><label>Email</label><input className="input" type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} required /></div>
            <div className="grid2">
              <div className="field"><label>Role</label><select className="select" value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })}><option value="learner">Learner</option><option value="admin">Admin</option></select></div>
              <div className="field"><label>Department</label><input className="input" value={f.department} onChange={(e) => setF({ ...f, department: e.target.value })} /></div>
            </div>
            <div className="field"><label>Temporary password</label><input className="input mono" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></div>
            <div className="modal-actions"><button type="button" className="btn ghost" onClick={() => setOpen(false)}>Cancel</button><button className="btn brand" type="submit">Create user</button></div>
          </form>
        </div>
      )}

      {assign && (
        <div className="overlay" onClick={(e) => { if ((e.target as HTMLElement).classList.contains('overlay')) setAssign(null); }}>
          <div className="modal">
            <h3>Assign a course</h3>
            <p>Enrol <b>{assign.name}</b> in a training course.</p>
            <div className="field"><label>Course</label><select className="select" value={courseId} onChange={(e) => setCourseId(e.target.value)}><option value="">Select a course…</option>{(courses ?? []).map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}</select></div>
            <div className="modal-actions"><button className="btn ghost" onClick={() => setAssign(null)}>Cancel</button><button className="btn brand" onClick={doAssign} disabled={!courseId}>Assign</button></div>
          </div>
        </div>
      )}
    </>
  );
}
