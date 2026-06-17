import { api } from '../api';
import type { Certificate } from '../types';
import { Icon } from '../ui';
import { useApi, fmtDate } from '../components';

export default function Certificates() {
  const { data } = useApi<Certificate[]>(() => api.certificates());
  return (
    <>
      <div className="page-head"><h2 className="page-h">My certificates</h2><p className="page-sub">Download proof of completion for every course you've finished.</p></div>
      {!data || data.length === 0 ? (
        <div className="card"><div className="empty"><span className="i"><Icon name="award" size={22} /></span>No certificates yet — complete a course to earn one.</div></div>
      ) : (
        <div className="grid grid-courses">
          {data.map((c) => (
            <div className="cert-card" key={c.id}>
              <div className="spread" style={{ marginBottom: 14 }}>
                <span className="cert-seal"><Icon name="award" size={22} /></span>
                <span className="pill gold mono">{c.code}</span>
              </div>
              <div className="card-tag">Certificate of completion</div>
              <div className="display" style={{ fontSize: 21, margin: '6px 0 10px' }}>{c.course.title}</div>
              <div className="kv"><span className="lbl">Issued</span><span>{fmtDate(c.issued_at)}</span></div>
              <div className="kv"><span className="lbl">Level</span><span>{c.course.level}</span></div>
              <a className="btn brand block" style={{ marginTop: 14 }} href={api.certPdf(c.id)} target="_blank" rel="noreferrer"><Icon name="download" size={15} />Download PDF</a>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
