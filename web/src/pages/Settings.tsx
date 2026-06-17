import { useEffect, useState } from 'react';
import { api } from '../api';
import { Icon, toast } from '../ui';
import { useApi } from '../components';

export default function Settings() {
  const { data, reload } = useApi<any>(() => api.settings());
  const [f, setF] = useState<any>(null);
  const [show, setShow] = useState(false);

  useEffect(() => { if (data) setF({ passThreshold: data.passThreshold, smtpHost: data.smtpHost, smtpPass: '' }); }, [data]);
  if (!data || !f) return <div className="empty"><span className="spin" /></div>;

  const save = async () => { await api.saveSettings(f); toast('success', 'Settings saved'); setF({ ...f, smtpPass: '' }); reload(); };

  return (
    <>
      <div className="page-head"><h2 className="page-h">Settings</h2><p className="page-sub">Platform defaults and the notification channel for completion emails.</p></div>

      <div className="split">
        <div className="card">
          <div className="card-head"><div className="card-title">Learning defaults</div><span className="card-tag">policy</span></div>
          <div className="card-body">
            <div className="field"><label>Default quiz pass threshold (%)</label><input className="input mono" type="number" min={0} max={100} value={f.passThreshold} onChange={(e) => setF({ ...f, passThreshold: e.target.value })} /></div>
            <p className="hint">New courses use this pass score by default. Existing courses keep their own threshold.</p>
          </div>
        </div>

        <div className="card">
          <div className="card-head"><div className="card-title">Email notifications</div><span className="card-tag">vaulted</span></div>
          <div className="card-body">
            <div className="kv"><span className="lbl">SMTP password</span>{data.smtpConfigured ? <span className="pill done">{data.smtpMask}</span> : <span className="chip">Not set</span>}</div>
            <div className="field" style={{ marginTop: 14 }}><label>SMTP host</label><input className="input mono" value={f.smtpHost} onChange={(e) => setF({ ...f, smtpHost: e.target.value })} placeholder="smtp.company.test" /></div>
            <div className="field"><label>SMTP password <span className="faint">— stored AES-256-GCM encrypted</span></label>
              <div className="pw-wrap"><input className="input mono" type={show ? 'text' : 'password'} value={f.smtpPass} onChange={(e) => setF({ ...f, smtpPass: e.target.value })} placeholder="Leave blank to keep" /><button type="button" className={`pw-toggle${show ? ' on' : ''}`} onClick={() => setShow((s) => !s)} aria-label="Show"><Icon name={show ? 'eyeOff' : 'eye'} size={16} /></button></div>
            </div>
          </div>
        </div>
      </div>

      <div style={{ marginTop: 18 }}><button className="btn brand" onClick={save}><Icon name="check" size={15} />Save settings</button></div>
    </>
  );
}
