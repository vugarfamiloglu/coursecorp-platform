import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import type { Course } from '../types';
import { CATEGORIES } from '../types';
import { Icon } from '../ui';
import { useApi } from '../components';

export default function Catalog() {
  const { data } = useApi<Course[]>(() => api.courses());
  const [cat, setCat] = useState('All');
  const courses = (data ?? []).filter((c) => cat === 'All' || c.category === cat);

  return (
    <>
      <div className="page-head"><h2 className="page-h">Course catalog</h2><p className="page-sub">Browse training courses, enrol and track your progress to a certificate.</p></div>

      <div className="toolbar">
        <div className="seg">
          <button className={cat === 'All' ? 'on' : ''} onClick={() => setCat('All')}>All</button>
          {CATEGORIES.map((c) => <button key={c} className={cat === c ? 'on' : ''} onClick={() => setCat(c)}>{c}</button>)}
        </div>
        <div className="grow" />
        <span className="chip">{courses.length} courses</span>
      </div>

      <div className="grid grid-courses">
        {courses.map((c) => (
          <Link key={c.id} to={`/course/${c.id}`} className="card course-card">
            <div className="course-banner">
              <span className="level">{c.level}</span>
              <span className="cat">{c.category}</span>
              <span className="glyph"><Icon name="cap" size={26} /></span>
            </div>
            <div className="body">
              <h3>{c.title}</h3>
              <p className="muted" style={{ fontSize: 12.5, margin: 0, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{c.description}</p>
              <div className="grow" />
              <div className="row faint" style={{ fontSize: 12, gap: 14 }}><span><Icon name="video" size={13} /> {c.lessons} lessons</span><span><Icon name="check" size={13} /> {c.pass_score}% to pass</span></div>
              {c.enrolled ? (
                <>
                  <div className="progress-bar"><i className={c.status === 'completed' ? 'done' : ''} style={{ width: `${c.progress}%` }} /></div>
                  <span className="btn brand sm" style={{ width: '100%' }}><Icon name="play" size={13} />{c.status === 'completed' ? 'Review' : `Continue · ${c.progress}%`}</span>
                </>
              ) : <span className="btn sm" style={{ width: '100%' }}><Icon name="plus" size={13} />Enrol</span>}
            </div>
          </Link>
        ))}
        {courses.length === 0 && <div className="empty"><span className="i"><Icon name="layers" size={20} /></span>No courses in this category.</div>}
      </div>
    </>
  );
}
