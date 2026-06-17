import { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { api } from './api';
import { UIHost } from './ui';
import { UserCtx } from './components';
import { AppShell } from './AppShell';
import type { User } from './types';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Catalog from './pages/Catalog';
import Course from './pages/Course';
import Certificates from './pages/Certificates';
import AdminCourses from './pages/AdminCourses';
import CourseManage from './pages/CourseManage';
import AdminUsers from './pages/AdminUsers';
import Logs from './pages/Logs';
import Settings from './pages/Settings';

function Protected() {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const nav = useNavigate();
  useEffect(() => {
    api.me().then((r) => setUser(r.user)).catch(() => setUser(null));
    const h = () => nav('/login');
    window.addEventListener('cc-unauth', h);
    return () => window.removeEventListener('cc-unauth', h);
  }, [nav]);

  if (user === undefined) return <div className="login"><span className="spin" /></div>;
  if (!user) return <Navigate to="/login" replace />;

  return (
    <UserCtx.Provider value={user}>
      <AppShell>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/catalog" element={<Catalog />} />
          <Route path="/course/:id" element={<Course />} />
          <Route path="/certificates" element={<Certificates />} />
          <Route path="/admin/courses" element={<AdminCourses />} />
          <Route path="/admin/courses/:id" element={<CourseManage />} />
          <Route path="/admin/users" element={<AdminUsers />} />
          <Route path="/logs" element={<Logs />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AppShell>
    </UserCtx.Provider>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/*" element={<Protected />} />
      </Routes>
      <UIHost />
    </BrowserRouter>
  );
}
