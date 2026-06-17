import { useEffect, useRef, useState } from 'react';
import { api } from '../api';
import type { LogLine } from '../types';

export default function Logs() {
  const [lines, setLines] = useState<LogLine[]>([]);
  const after = useRef(0);
  useEffect(() => {
    let alive = true;
    const poll = async () => {
      try {
        const news: LogLine[] = await api.logs(after.current);
        if (alive && news.length) { after.current = news[0].id; setLines((p) => [...news, ...p].slice(0, 400)); }
      } catch { /* ignore */ }
    };
    poll();
    const t = setInterval(poll, 1500);
    return () => { alive = false; clearInterval(t); };
  }, []);
  const fmt = (ts: number) => new Date(ts).toLocaleTimeString();

  return (
    <>
      <div className="page-head"><h2 className="page-h">Activity log</h2><p className="page-sub">Live feed of platform activity — enrolments, quiz results, certificates and admin actions.</p></div>
      <div className="card pad">
        <div className="terminal scroll">
          {lines.length === 0 && <div className="faint">Waiting for activity…</div>}
          {lines.map((l) => (
            <div key={l.id} className={`log-line ${l.level}`}><span className="lt">{fmt(l.ts)}</span><span className="ls">[{l.scope}]</span><span className="grow">{l.message}</span></div>
          ))}
        </div>
      </div>
    </>
  );
}
