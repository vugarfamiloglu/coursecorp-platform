import { useEffect, useState } from 'react';

const P: Record<string, string> = {
  cap: '<path d="M3 9l9-4 9 4-9 4z"/><path d="M7 11.5V15c0 1.2 2.2 2.2 5 2.2s5-1 5-2.2v-3.5"/><path d="M21 9v5"/>',
  book: '<path d="M5 4h11a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H5z"/><path d="M19 6v14"/>',
  layers: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
  award: '<circle cx="12" cy="9" r="6"/><path d="M9 14l-2 7 5-3 5 3-2-7"/>',
  users: '<circle cx="9" cy="8" r="3"/><path d="M3 19a6 6 0 0 1 12 0"/><path d="M16 6a3 3 0 0 1 0 6"/><path d="M18 19a6 6 0 0 0-3-5.2"/>',
  gauge: '<path d="M5 18a8 8 0 1 1 14 0"/><path d="M12 14l4-4"/><circle cx="12" cy="18" r="1"/>',
  terminal: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9l3 3-3 3M13 15h4"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3v2M12 19v2M5 5l1.5 1.5M17.5 17.5L19 19M3 12h2M19 12h2M5 19l1.5-1.5M17.5 6.5L19 5"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4 12H2M22 12h-2M5 5l1.4 1.4M17.6 17.6L19 19M19 5l-1.4 1.4M6.4 17.6L5 19"/>',
  moon: '<path d="M20 14a8 8 0 1 1-9-11 6 6 0 0 0 9 11z"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  trash: '<path d="M4 7h16M9 7V5h6v2M6 7l1 13h10l1-13"/>',
  eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="2.6"/>',
  eyeOff: '<path d="M4 4l16 16"/><path d="M9.9 5.2A10.6 10.6 0 0 1 12 5c6 0 10 7 10 7a17 17 0 0 1-3.2 3.8M6.3 7.3A17 17 0 0 0 2 12s4 7 10 7a10.4 10.4 0 0 0 3.9-.7"/><path d="M9.8 9.8a3 3 0 0 0 4.4 4.4"/>',
  play: '<path d="M7 5l12 7-12 7z"/>',
  check: '<path d="M5 12l4 4 10-11"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  chevronR: '<path d="M9 6l6 6-6 6"/>',
  chevronL: '<path d="M15 6l-6 6 6 6"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4-4"/>',
  download: '<path d="M12 3v12M7 11l5 5 5-5"/><path d="M5 21h14"/>',
  upload: '<path d="M12 21V9M7 13l5-5 5 5"/><path d="M5 4h14"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  logout: '<path d="M9 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h3"/><path d="M16 17l5-5-5-5M21 12H9"/>',
  video: '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10l5-3v10l-5-3z"/>',
  file: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/>',
  edit: '<path d="M4 20h4l10-10-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
  dot: '<circle cx="12" cy="12" r="3"/>',
};

export function Icon({ name, size = 18 }: { name: string; size?: number }) {
  return <svg className="ic" width={size} height={size} viewBox="0 0 24 24" aria-hidden dangerouslySetInnerHTML={{ __html: P[name] ?? P.dot }} />;
}

type ToastKind = 'success' | 'error' | 'info';
interface ToastItem { id: number; kind: ToastKind; msg: string; }
interface ConfirmOpts { title: string; body?: string; ok?: string; cancel?: string; danger?: boolean; }

const bus = new EventTarget();
let seq = 0;
let resolver: ((v: boolean) => void) | null = null;

export const toast = (kind: ToastKind, msg: string) => bus.dispatchEvent(new CustomEvent('toast', { detail: { kind, msg } }));
export const confirmDialog = (opts: ConfirmOpts): Promise<boolean> => new Promise((resolve) => { resolver = resolve; bus.dispatchEvent(new CustomEvent('confirm', { detail: opts })); });

export function UIHost() {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [modal, setModal] = useState<ConfirmOpts | null>(null);
  useEffect(() => {
    const onToast = (e: Event) => { const d = (e as CustomEvent).detail; const id = ++seq; setToasts((t) => [...t, { id, ...d }]); setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3200); };
    const onConfirm = (e: Event) => setModal((e as CustomEvent).detail);
    bus.addEventListener('toast', onToast); bus.addEventListener('confirm', onConfirm);
    return () => { bus.removeEventListener('toast', onToast); bus.removeEventListener('confirm', onConfirm); };
  }, []);
  const close = (v: boolean) => { setModal(null); resolver?.(v); resolver = null; };
  return (
    <>
      <div className="toasts" aria-live="polite">
        {toasts.map((t) => <div key={t.id} className={`toast ${t.kind}`}><span className="b" /><span>{t.msg}</span></div>)}
      </div>
      {modal && (
        <div className="overlay" onClick={(e) => { if ((e.target as HTMLElement).classList.contains('overlay')) close(false); }}>
          <div className="modal" role="dialog" aria-modal="true">
            <h3>{modal.title}</h3>{modal.body && <p>{modal.body}</p>}
            <div className="modal-actions">
              <button className="btn ghost" onClick={() => close(false)}>{modal.cancel ?? 'Cancel'}</button>
              <button className={`btn ${modal.danger ? 'danger' : 'brand'}`} onClick={() => close(true)} autoFocus>{modal.ok ?? 'Confirm'}</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
