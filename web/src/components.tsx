import { createContext, useContext, useEffect, useRef, useState } from 'react';
import type { User } from './types';

export const UserCtx = createContext<User | null>(null);
export const useUser = () => useContext(UserCtx);

export function useApi<T>(fn: () => Promise<T>, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let alive = true;
    setLoading(true);
    fn().then((d) => { if (alive) { setData(d); setLoading(false); } }).catch(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);
  return { data, loading, reload: () => setTick((x) => x + 1) };
}

export function Resizable({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const table = ref.current?.querySelector('table.rt');
    if (!table) return;
    const ths = Array.from(table.querySelectorAll('thead th')) as HTMLElement[];
    ths.forEach((th, i) => {
      if (i === ths.length - 1 || th.querySelector('.col-resizer')) return;
      th.style.position = 'relative';
      const h = document.createElement('span');
      h.className = 'col-resizer';
      let sx = 0, sw = 0;
      const move = (e: MouseEvent) => { th.style.width = `${Math.max(60, sw + (e.pageX - sx))}px`; };
      const up = () => { h.classList.remove('drag'); document.removeEventListener('mousemove', move); document.removeEventListener('mouseup', up); document.body.style.userSelect = ''; };
      h.addEventListener('mousedown', (e) => { sx = e.pageX; sw = th.offsetWidth; h.classList.add('drag'); document.body.style.userSelect = 'none'; document.addEventListener('mousemove', move); document.addEventListener('mouseup', up); e.preventDefault(); });
      th.appendChild(h);
    });
  });
  return <div ref={ref} className="tablewrap">{children}</div>;
}

export function ProgressRing({ pct, done = false, lg = false }: { pct: number; done?: boolean; lg?: boolean }) {
  return (
    <div className={`ring${done ? ' done' : ''}${lg ? ' lg' : ''}`} style={{ ['--p' as string]: pct } as React.CSSProperties}>
      <span className="pc">{pct}%</span>
    </div>
  );
}

export const ago = (ms: number) => {
  if (!ms) return '—';
  const m = Math.floor((Date.now() - ms) / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
};
export const fmtDate = (ms: number) => (ms ? new Date(ms).toLocaleDateString('en', { year: 'numeric', month: 'short', day: 'numeric' }) : '—');
export const cssVar = (n: string) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
