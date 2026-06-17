import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import type { Course } from '../types';
import { CATEGORIES, LEVELS } from '../types';
import { Icon, toast, confirmDialog } from '../ui';
import { useApi, Resizable } from '../components';

export default function AdminCourses() {
  const { data, reload } = useApi<Course[]>(() => api.courses());
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ title: '', description: '', category: 'Onboarding', level: 'Beginner', passScore: 70 });

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.title.trim()) return;
    await api.createCourse(f);
    toast('success', 'Course created');
    setOpen(false);
    setF({ title: '', description: '', category: 'Onboarding', level: 'Beginner', passScore: 70 });
    reload();
  };
  const del = async (c: Course) => {
    if (await confirmDialog({ title: 'Delete course?', body: `"${c.title}" and all its lessons, quiz and enrolments will be permanently removed.`, ok: 'Delete', danger: true })) {
      await api.deleteCourse(c.id); toast('success', 'Course deleted'); reload();
    }
  };

  return (
    <>
      <div className="page-head spread wrap">
        <div><h2 className="page-h">Courses</h2><p className="page-sub">Create courses, upload lessons and build quizzes.</p></div>
        <button className="btn brand" onClick={() => setOpen(true)}><Icon name="plus" size={15} />New course</button>
      </div>

      <div className="card">
        <Resizable>
          <table className="rt">
            <thead><tr><th>Title</th><th style={{ width: 150 }}>Category</th><th style={{ width: 130 }}>Level</th><th style={{ width: 90 }}>Lessons</th><th style={{ width: 80 }}>Pass</th><th style={{ width: 180 }}>Actions</th></tr></thead>
            <tbody>
              {(data ?? []).map((c) => (
                <tr key={c.id}>
                  <td><b>{c.title}</b></td>
                  <td><span className="cat">{c.category}</span></td>
                  <td className="level">{c.level}</td>
                  <td className="mono">{c.lessons}</td>
                  <td className="mono">{c.pass_score}%</td>
                  <td><div className="row" style={{ gap: 6 }}><Link className="btn sm" to={`/admin/courses/${c.id}`}><Icon name="edit" size={13} />Manage</Link><button className="btn ghost sm" onClick={() => del(c)}><Icon name="trash" size={13} /></button></div></td>
                </tr>
              ))}
              {(!data || data.length === 0) && <tr><td colSpan={6}><div className="empty"><span className="i"><Icon name="book" size={20} /></span>No courses yet.</div></td></tr>}
            </tbody>
          </table>
        </Resizable>
      </div>

      {open && (
        <div className="overlay" onClick={(e) => { if ((e.target as HTMLElement).classList.contains('overlay')) setOpen(false); }}>
          <form className="modal" onSubmit={create}>
            <h3>New course</h3>
            <div className="field"><label>Title</label><input className="input" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} autoFocus required /></div>
            <div className="field"><label>Description</label><textarea className="input" rows={2} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></div>
            <div className="grid2">
              <div className="field"><label>Category</label><select className="select" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></div>
              <div className="field"><label>Level</label><select className="select" value={f.level} onChange={(e) => setF({ ...f, level: e.target.value })}>{LEVELS.map((l) => <option key={l}>{l}</option>)}</select></div>
            </div>
            <div className="field"><label>Pass score (%)</label><input className="input mono" type="number" min={0} max={100} value={f.passScore} onChange={(e) => setF({ ...f, passScore: Number(e.target.value) })} /></div>
            <div className="modal-actions"><button type="button" className="btn ghost" onClick={() => setOpen(false)}>Cancel</button><button className="btn brand" type="submit">Create course</button></div>
          </form>
        </div>
      )}
    </>
  );
}
