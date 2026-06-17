import { Link } from 'react-router-dom';
import { api } from '../api';
import { Icon } from '../ui';
import { useApi, ProgressRing } from '../components';
import { CourseStackedBar, CompletionsLine } from '../charts';

export default function Dashboard() {
  const { data } = useApi<any>(() => api.dashboard());
  if (!data) return <div className="empty"><span className="spin" /></div>;
  return data.role === 'admin' ? <AdminView d={data} /> : <LearnerView d={data} />;
}

function Stat({ k, v, d, tone, icon }: { k: string; v: number | string; d: string; tone?: 'gold' | 'done'; icon: string }) {
  return (
    <div className={`card stat${tone ? ` ${tone}` : ''}`}>
      <div className="k"><Icon name={icon} size={13} /> {k}</div>
      <div className="v">{v}</div>
      <div className="d">{d}</div>
    </div>
  );
}

function LearnerView({ d }: { d: any }) {
  return (
    <>
      <div className="page-head"><h2 className="page-h">Your learning</h2><p className="page-sub">Keep your training on track — {d.completed} of {d.enrolled} courses completed.</p></div>

      <div className="grid grid-kpi" style={{ marginBottom: 16 }}>
        <Stat icon="layers" k="Enrolled" v={d.enrolled} d="assigned courses" />
        <Stat icon="check" k="Completed" v={d.completed} d="finished" tone="done" />
        <Stat icon="play" k="In progress" v={d.inProgress} d="keep going" />
        <Stat icon="award" k="Certificates" v={d.certificates} d="earned" tone="gold" />
      </div>

      {d.resume && (
        <div className="card pad" style={{ marginBottom: 16 }}>
          <div className="row" style={{ gap: 20, flexWrap: 'wrap' }}>
            <ProgressRing pct={d.resume.progress} lg />
            <div className="grow" style={{ minWidth: 200 }}>
              <div className="card-tag">Continue learning</div>
              <div className="display" style={{ fontSize: 24, margin: '6px 0 10px' }}>{d.resume.title}</div>
              <Link className="btn brand" to={`/course/${d.resume.id}`}><Icon name="play" size={15} />Resume course</Link>
            </div>
          </div>
        </div>
      )}

      <div className="card-title" style={{ margin: '4px 0 14px' }}>Your courses</div>
      <div className="grid grid-courses">
        {d.courses.map((c: any) => (
          <Link key={c.id} to={`/course/${c.id}`} className="card pad" style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
            <ProgressRing pct={c.progress} done={c.status === 'completed'} />
            <div className="grow">
              <div className="display" style={{ fontSize: 17 }}>{c.title}</div>
              <div className="row" style={{ gap: 8, marginTop: 6 }}>
                <span className="cat">{c.category}</span>
                {c.status === 'completed' ? <span className="pill done"><span className="dot" />Completed</span> : c.progress > 0 ? <span className="pill prog"><span className="dot" />In progress</span> : <span className="pill todo"><span className="dot" />Not started</span>}
              </div>
            </div>
          </Link>
        ))}
        {d.courses.length === 0 && <div className="empty"><span className="i"><Icon name="layers" size={20} /></span>No courses assigned yet — browse the catalog.</div>}
      </div>
    </>
  );
}

function AdminView({ d }: { d: any }) {
  return (
    <>
      <div className="page-head"><h2 className="page-h">Training overview</h2><p className="page-sub">{d.learners} learners across {d.courses} courses — {d.completionRate}% completion rate.</p></div>

      <div className="grid grid-kpi" style={{ marginBottom: 16 }}>
        <Stat icon="users" k="Learners" v={d.learners} d={`${d.users} total users`} />
        <Stat icon="book" k="Courses" v={d.courses} d={`${d.enrollments} enrollments`} />
        <Stat icon="check" k="Completions" v={d.completions} d={`${d.completionRate}% rate`} tone="done" />
        <Stat icon="award" k="Certificates" v={d.certificates} d="issued" tone="gold" />
      </div>

      <div className="split" style={{ marginBottom: 16 }}>
        <div className="card">
          <div className="card-head"><div className="card-title">Course completion</div><span className="card-tag">completed vs in progress</span></div>
          <div className="card-body"><CourseStackedBar rows={d.perCourse} /></div>
        </div>
        <div className="card">
          <div className="card-head"><div className="card-title">Completions trend</div><span className="card-tag">6 months</span></div>
          <div className="card-body"><CompletionsLine points={d.completionsTrend} /></div>
        </div>
      </div>

      <div className="card">
        <div className="card-head"><div className="card-title">Top learners</div><Link className="btn ghost sm" to="/admin/users">All users<Icon name="chevronR" size={14} /></Link></div>
        <div className="card-body" style={{ paddingTop: 6 }}>
          {d.topLearners.map((u: any, i: number) => (
            <div className="kv" key={i}>
              <span className="row"><span className="avatar" style={{ width: 28, height: 28, fontSize: 11 }}>{u.name.split(' ').slice(0, 2).map((p: string) => p[0]).join('')}</span><b>{u.name}</b><span className="cat">{u.department}</span></span>
              <span className="pill done"><Icon name="award" size={12} /> {u.completed} completed</span>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
