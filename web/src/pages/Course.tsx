import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api';
import type { Course as CourseT, Lesson, Question } from '../types';
import { Icon, toast } from '../ui';
import { useApi, useUser } from '../components';

interface Detail { course: CourseT; lessons: Lesson[]; questions: Question[]; enrollment: any; completed: string[]; }

export default function Course() {
  const { id } = useParams();
  const user = useUser();
  const { data, reload } = useApi<Detail>(() => api.course(id!), [id]);
  const [sel, setSel] = useState(0);
  const [answers, setAnswers] = useState<number[]>([]);
  const [result, setResult] = useState<{ score: number; passed: boolean } | null>(null);

  useEffect(() => { setSel(0); setResult(null); setAnswers([]); }, [id]);
  if (!data) return <div className="empty"><span className="spin" /></div>;
  const { course, lessons, questions, enrollment, completed } = data;
  const lesson = lessons[sel];
  const doneSet = new Set(completed);

  const enroll = async () => { await api.enroll(course.id); toast('success', 'Enrolled — happy learning!'); reload(); };
  const markDone = async () => {
    if (!enrollment) await api.enroll(course.id);
    await api.completeLesson(course.id, lesson.id);
    toast('success', 'Lesson completed');
    reload();
  };
  const submitQuiz = async () => {
    if (answers.length < questions.length || answers.includes(undefined as any)) return toast('error', 'Answer every question first');
    const r = await api.submitQuiz(course.id, answers);
    setResult({ score: r.score, passed: r.passed });
    if (r.passed && r.enrollment?.status === 'completed') toast('success', 'Course complete — certificate earned! 🎓');
    else if (r.passed) toast('success', `Quiz passed with ${r.score}%`);
    else toast('error', `Scored ${r.score}% — ${course.pass_score}% needed to pass`);
    reload();
  };

  return (
    <>
      <div className="page-head">
        <Link className="btn ghost sm" to="/catalog" style={{ marginBottom: 10 }}><Icon name="chevronL" size={14} />Catalog</Link>
        <div className="spread wrap">
          <div>
            <h2 className="page-h">{course.title}</h2>
            <div className="row" style={{ gap: 8, marginTop: 6 }}><span className="cat">{course.category}</span><span className="level">{course.level}</span>{enrollment && <span className="pill prog"><span className="dot" />{enrollment.progress}% complete</span>}</div>
          </div>
          {user?.role === 'admin' && <Link className="btn sm" to={`/admin/courses/${course.id}`}><Icon name="edit" size={14} />Manage content</Link>}
        </div>
      </div>

      {!enrollment && (
        <div className="card pad" style={{ marginBottom: 16 }}>
          <div className="spread wrap" style={{ gap: 12 }}>
            <div><b>{course.description}</b><div className="muted" style={{ fontSize: 13, marginTop: 4 }}>{lessons.length} lessons · {questions.length} quiz questions · {course.pass_score}% to pass</div></div>
            <button className="btn brand" onClick={enroll}><Icon name="play" size={15} />Start course</button>
          </div>
        </div>
      )}

      <div className="player-grid">
        <div className="col" style={{ gap: 16 }}>
          {lesson ? (
            <>
              <div className="stage">
                {lesson.file && lesson.type === 'video' ? <video controls src={`/uploads/${lesson.file}`} />
                  : lesson.file && lesson.type === 'pdf' ? <iframe className="pdf-frame" title="lesson" src={`/uploads/${lesson.file}`} style={{ aspectRatio: 'auto', height: '100%' }} />
                  : <div className="placeholder"><span className="play-glyph"><Icon name={lesson.type === 'pdf' ? 'file' : 'play'} size={26} /></span><div>{lesson.type === 'pdf' ? 'PDF reading material' : 'Video lesson'}</div><div className="faint" style={{ fontSize: 12 }}>Sample content — upload media in course management</div></div>}
              </div>
              <div className="spread wrap">
                <div><div className="card-tag">Lesson {sel + 1} of {lessons.length}</div><div className="display" style={{ fontSize: 20, marginTop: 4 }}>{lesson.title}</div></div>
                <button className="btn brand" onClick={markDone} disabled={doneSet.has(lesson.id)}><Icon name="check" size={15} />{doneSet.has(lesson.id) ? 'Completed' : 'Mark complete'}</button>
              </div>
            </>
          ) : <div className="card pad empty">This course has no lessons yet.</div>}

          {questions.length > 0 && (
            <div className="card pad">
              <div className="spread" style={{ marginBottom: 14 }}><div className="card-title">Quiz · {questions.length} questions</div><span className="chip">{course.pass_score}% to pass</span></div>
              {questions.map((q, qi) => (
                <div className="quiz-q" key={q.id}>
                  <b>{qi + 1}. {q.prompt}</b>
                  {q.opts.map((o, oi) => (
                    <div key={oi} className={`quiz-opt${answers[qi] === oi ? ' sel' : ''}`} onClick={() => { const a = [...answers]; a[qi] = oi; setAnswers(a); }}>
                      <span className="mark" />{o}
                    </div>
                  ))}
                </div>
              ))}
              {result && <div className={`notice ${result.passed ? 'done' : 'bad'}`} style={{ marginBottom: 12 }}><Icon name={result.passed ? 'check' : 'x'} size={15} />You scored {result.score}% — {result.passed ? 'passed!' : 'not passed yet'}</div>}
              <button className="btn brand" onClick={submitQuiz}><Icon name="check" size={15} />Submit quiz</button>
            </div>
          )}
        </div>

        <div className="card pad" style={{ position: 'sticky', top: 0 }}>
          <div className="card-title" style={{ marginBottom: 10 }}>Lessons</div>
          {lessons.map((l, i) => (
            <div key={l.id} className={`lesson-item${i === sel ? ' active' : ''}`} onClick={() => setSel(i)}>
              <span className={`lesson-check${doneSet.has(l.id) ? ' done' : ''}`}><Icon name="check" size={13} /></span>
              <div className="grow"><div style={{ fontWeight: 600, fontSize: 13 }}>{l.title}</div><div className="faint" style={{ fontSize: 11 }}><Icon name={l.type === 'pdf' ? 'file' : 'video'} size={11} /> {l.type}</div></div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
