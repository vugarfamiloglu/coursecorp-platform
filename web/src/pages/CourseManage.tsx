import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api';
import { CATEGORIES, LEVELS } from '../types';
import { Icon, toast, confirmDialog } from '../ui';
import { useApi } from '../components';

export default function CourseManage() {
  const { id } = useParams();
  const { data, reload } = useApi<any>(() => api.course(id!), [id]);
  const [meta, setMeta] = useState<any>(null);
  const [lesson, setLesson] = useState({ title: '', type: 'video' });
  const [q, setQ] = useState({ prompt: '', options: ['', '', '', ''], correctIndex: 0 });
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => { if (data) setMeta({ title: data.course.title, description: data.course.description, category: data.course.category, level: data.course.level, passScore: data.course.pass_score, published: !!data.course.published }); }, [data]);
  if (!data || !meta) return <div className="empty"><span className="spin" /></div>;

  const saveMeta = async () => { await api.updateCourse(id!, meta); toast('success', 'Course updated'); reload(); };
  const addLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lesson.title.trim()) return;
    const fd = new FormData();
    fd.append('title', lesson.title); fd.append('type', lesson.type); fd.append('duration', '0');
    if (fileRef.current?.files?.[0]) fd.append('file', fileRef.current.files[0]);
    await api.addLesson(id!, fd);
    toast('success', 'Lesson added');
    setLesson({ title: '', type: 'video' });
    if (fileRef.current) fileRef.current.value = '';
    reload();
  };
  const delLesson = async (lid: string) => { await api.deleteLesson(lid); reload(); };
  const addQ = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!q.prompt.trim() || q.options.some((o) => !o.trim())) return toast('error', 'Fill the question and all four options');
    await api.addQuestion(id!, q);
    toast('success', 'Question added');
    setQ({ prompt: '', options: ['', '', '', ''], correctIndex: 0 });
    reload();
  };
  const delQ = async (qid: string) => { if (await confirmDialog({ title: 'Delete question?', ok: 'Delete', danger: true })) { await api.deleteQuestion(qid); reload(); } };

  return (
    <>
      <div className="page-head">
        <Link className="btn ghost sm" to="/admin/courses" style={{ marginBottom: 10 }}><Icon name="chevronL" size={14} />Courses</Link>
        <h2 className="page-h">{data.course.title}</h2>
        <p className="page-sub">{data.lessons.length} lessons · {data.questions.length} quiz questions · {data.enrollments ?? 0} enrolled</p>
      </div>

      <div className="split">
        <div className="col" style={{ gap: 16 }}>
          <div className="card">
            <div className="card-head"><div className="card-title">Lessons</div></div>
            <div className="card-body">
              {data.lessons.map((l: any) => (
                <div className="kv" key={l.id}>
                  <span className="row"><Icon name={l.type === 'pdf' ? 'file' : 'video'} size={15} /><b>{l.title}</b>{l.file ? <span className="pill done" style={{ fontSize: 10 }}>file</span> : <span className="chip" style={{ fontSize: 10 }}>placeholder</span>}</span>
                  <button className="btn ghost sm" onClick={() => delLesson(l.id)}><Icon name="trash" size={13} /></button>
                </div>
              ))}
              <form className="row wrap" style={{ gap: 8, marginTop: 14 }} onSubmit={addLesson}>
                <input className="input grow" style={{ minWidth: 160 }} placeholder="Lesson title" value={lesson.title} onChange={(e) => setLesson({ ...lesson, title: e.target.value })} />
                <select className="select" style={{ width: 110 }} value={lesson.type} onChange={(e) => setLesson({ ...lesson, type: e.target.value })}><option value="video">Video</option><option value="pdf">PDF</option></select>
                <input className="input" type="file" ref={fileRef} style={{ width: 150 }} accept="video/*,application/pdf" />
                <button className="btn brand" type="submit"><Icon name="upload" size={14} />Add</button>
              </form>
            </div>
          </div>

          <div className="card">
            <div className="card-head"><div className="card-title">Quiz questions</div></div>
            <div className="card-body">
              {data.questions.map((qq: any, qi: number) => (
                <div className="quiz-q" key={qq.id} style={{ marginBottom: 10 }}>
                  <div className="spread"><b>{qi + 1}. {qq.prompt}</b><button className="btn ghost sm" onClick={() => delQ(qq.id)}><Icon name="trash" size={13} /></button></div>
                  <div className="row wrap" style={{ gap: 6, marginTop: 8 }}>{qq.opts.map((o: string, oi: number) => <span key={oi} className={oi === qq.correct_index ? 'pill done' : 'chip'}>{o}</span>)}</div>
                </div>
              ))}
              <form onSubmit={addQ} style={{ marginTop: 12 }}>
                <div className="field"><label>Question</label><input className="input" placeholder="Question prompt" value={q.prompt} onChange={(e) => setQ({ ...q, prompt: e.target.value })} /></div>
                <div className="grid2">
                  {q.options.map((o, oi) => (
                    <label className="field" key={oi} style={{ marginBottom: 8 }}>
                      <span style={{ fontSize: 12, color: 'var(--ink-2)' }}><input type="radio" name="correct" checked={q.correctIndex === oi} onChange={() => setQ({ ...q, correctIndex: oi })} style={{ marginRight: 6 }} />Option {oi + 1}{q.correctIndex === oi ? ' (correct)' : ''}</span>
                      <input className="input" value={o} onChange={(e) => { const opts = [...q.options]; opts[oi] = e.target.value; setQ({ ...q, options: opts }); }} />
                    </label>
                  ))}
                </div>
                <button className="btn brand" type="submit"><Icon name="plus" size={14} />Add question</button>
              </form>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-head"><div className="card-title">Course details</div></div>
          <div className="card-body">
            <div className="field"><label>Title</label><input className="input" value={meta.title} onChange={(e) => setMeta({ ...meta, title: e.target.value })} /></div>
            <div className="field"><label>Description</label><textarea className="input" rows={3} value={meta.description} onChange={(e) => setMeta({ ...meta, description: e.target.value })} /></div>
            <div className="grid2">
              <div className="field"><label>Category</label><select className="select" value={meta.category} onChange={(e) => setMeta({ ...meta, category: e.target.value })}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></div>
              <div className="field"><label>Level</label><select className="select" value={meta.level} onChange={(e) => setMeta({ ...meta, level: e.target.value })}>{LEVELS.map((l) => <option key={l}>{l}</option>)}</select></div>
            </div>
            <div className="field"><label>Pass score (%)</label><input className="input mono" type="number" min={0} max={100} value={meta.passScore} onChange={(e) => setMeta({ ...meta, passScore: Number(e.target.value) })} /></div>
            <label className="switch" style={{ marginBottom: 16 }}><input type="checkbox" checked={meta.published} onChange={(e) => setMeta({ ...meta, published: e.target.checked })} />Published to catalog</label>
            <button className="btn brand block" onClick={saveMeta}><Icon name="check" size={15} />Save changes</button>
          </div>
        </div>
      </div>
    </>
  );
}
