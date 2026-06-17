import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import { Icon } from '../ui';

export default function Login() {
  const nav = useNavigate();
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');
  const [show, setShow] = useState(false);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setErr('');
    try { await api.login(email, pass); nav('/'); }
    catch { setErr('Invalid email or password.'); setBusy(false); }
  };

  return (
    <div className="login">
      <form className="login-card" onSubmit={submit}>
        <div className="brand-mark"><Icon name="cap" size={26} /></div>
        <h1>CourseCorp Platform</h1>
        <p className="sub">Corporate training academy. Sign in to continue your courses, take quizzes and earn certificates.</p>
        <div className="field">
          <label>Work email</label>
          <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoFocus required placeholder="you@coursecorp.test" />
        </div>
        <div className="field">
          <label>Password</label>
          <div className="pw-wrap">
            <input className="input" type={show ? 'text' : 'password'} value={pass} onChange={(e) => setPass(e.target.value)} required />
            <button type="button" className={`pw-toggle${show ? ' on' : ''}`} onClick={() => setShow((s) => !s)} aria-label="Show password"><Icon name={show ? 'eyeOff' : 'eye'} size={16} /></button>
          </div>
          {err && <div className="err">{err}</div>}
        </div>
        <button className="btn brand block" disabled={busy}>{busy ? <span className="spin" /> : <Icon name="lock" size={15} />}Sign in</button>
        <p className="hint" style={{ marginTop: 16 }}>Demo · admin <span className="mono">admin@coursecorp.test</span> · learner <span className="mono">aysel@coursecorp.test</span> — password <span className="mono">Learn1234!</span></p>
      </form>
    </div>
  );
}
