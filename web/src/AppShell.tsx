import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { api } from './api';
import { Icon, confirmDialog } from './ui';
import { useUser } from './components';

const LEARNER_NAV = [
  { section: 'Learn' },
  { to: '/', label: 'Dashboard', icon: 'gauge' },
  { to: '/catalog', label: 'Course catalog', icon: 'layers' },
  { to: '/certificates', label: 'My certificates', icon: 'award' },
];
const ADMIN_NAV = [
  { section: 'Overview' },
  { to: '/', label: 'Dashboard', icon: 'gauge' },
  { to: '/catalog', label: 'Catalog', icon: 'layers' },
  { section: 'Manage' },
  { to: '/admin/courses', label: 'Courses', icon: 'book' },
  { to: '/admin/users', label: 'Users', icon: 'users' },
  { section: 'System' },
  { to: '/logs', label: 'Activity log', icon: 'terminal' },
  { to: '/settings', label: 'Settings', icon: 'gear' },
];

const TITLES: Record<string, [string, string]> = {
  '/': ['Overview', 'Dashboard'],
  '/catalog': ['Browse', 'Course catalog'],
  '/certificates': ['Achievements', 'My certificates'],
  '/course': ['Learning', 'Course'],
  '/admin/courses': ['Manage', 'Courses'],
  '/admin/users': ['Manage', 'Users'],
  '/logs': ['System', 'Activity log'],
  '/settings': ['System', 'Settings'],
};

export function AppShell({ children }: { children: React.ReactNode }) {
  const user = useUser();
  const loc = useLocation();
  const nav = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  useEffect(() => {
    setCollapsed(localStorage.getItem('cc-collapsed') === '1');
    setTheme((document.documentElement.getAttribute('data-theme') as 'light' | 'dark') || 'light');
  }, []);
  useEffect(() => { setNavOpen(false); }, [loc.pathname]);

  const toggleTheme = () => { const n = theme === 'dark' ? 'light' : 'dark'; setTheme(n); document.documentElement.setAttribute('data-theme', n); localStorage.setItem('cc-theme', n); };
  const toggleCollapse = () => setCollapsed((c) => { localStorage.setItem('cc-collapsed', c ? '0' : '1'); return !c; });
  const signOut = async () => {
    if (await confirmDialog({ title: 'Sign out of CourseCorp?', body: 'You will need to sign in again to continue learning.', ok: 'Sign out', cancel: 'Stay' })) {
      await api.logout().catch(() => {}); nav('/login');
    }
  };

  const NAV = user?.role === 'admin' ? ADMIN_NAV : LEARNER_NAV;
  const active = (to: string) => (to === '/' ? loc.pathname === '/' : loc.pathname.startsWith(to));
  const key = loc.pathname.startsWith('/course/') ? '/course' : (TITLES[loc.pathname] ? loc.pathname : Object.keys(TITLES).find((k) => k !== '/' && loc.pathname.startsWith(k)) ?? '/');
  const [crumb, title] = TITLES[key] ?? TITLES['/'];
  const initials = (user?.name ?? '?').split(' ').slice(0, 2).map((p) => p[0]).join('');

  return (
    <div className={`shell${collapsed ? ' collapsed' : ''}${navOpen ? ' nav-open' : ''}`} id="shell">
      <aside className="rail scroll">
        <div className="brand">
          <div className="brand-mark"><Icon name="cap" size={20} /></div>
          <div className="brand-word"><b>CourseCorp</b><small>CCF · Academy</small></div>
        </div>
        <nav className="nav">
          {NAV.map((n, i) => 'section' in n
            ? <div className="rail-label" key={`s${i}`}>{n.section}</div>
            : <Link key={n.to} to={n.to!} className={`nav-link${active(n.to!) ? ' on' : ''}`}><Icon name={n.icon!} /><span>{n.label}</span><span className="tip">{n.label}</span></Link>)}
        </nav>
        <div className="rail-foot">
          <button className="ribbon" onClick={toggleCollapse} title={collapsed ? 'Expand' : 'Collapse'} aria-label="Toggle sidebar"><Icon name="chevronL" size={14} /></button>
          <span className="ribbon-lbl">{collapsed ? '' : 'Shelf'}</span>
        </div>
      </aside>

      <header className="top">
        <button className="iconbtn menu-btn" onClick={() => setNavOpen((o) => !o)} aria-label="Menu"><Icon name="menu" /></button>
        <div className="top-titles"><span className="crumb">{crumb}</span><h1>{title}</h1></div>
        <div className="grow" />
        <span className="avatar" title={`${user?.name} · ${user?.role}`}>{initials}</span>
        <button className="iconbtn" onClick={toggleTheme} title="Toggle theme" aria-label="Toggle theme"><Icon name={theme === 'dark' ? 'sun' : 'moon'} /></button>
        <button className="iconbtn" onClick={signOut} title="Sign out" aria-label="Sign out"><Icon name="logout" /></button>
      </header>

      <main className="work scroll">{children}</main>
    </div>
  );
}
