async function req<T = any>(path: string, opts: RequestInit = {}): Promise<T> {
  // Only declare a JSON content-type when we actually send a body — Fastify
  // rejects an empty body when content-type is application/json.
  const headers = opts.body ? { 'content-type': 'application/json' } : {};
  const r = await fetch('/api' + path, { credentials: 'same-origin', ...opts, headers: { ...headers, ...(opts.headers || {}) } });
  if (r.status === 401) { window.dispatchEvent(new Event('cc-unauth')); throw new Error('unauthorized'); }
  if (!r.ok) { const b = await r.json().catch(() => ({})); throw new Error(b.error || r.statusText); }
  return r.status === 204 ? (null as T) : r.json();
}

async function upload<T = any>(path: string, form: FormData): Promise<T> {
  const r = await fetch('/api' + path, { method: 'POST', credentials: 'same-origin', body: form });
  if (!r.ok) { const b = await r.json().catch(() => ({})); throw new Error(b.error || r.statusText); }
  return r.json();
}

export const api = {
  me: () => req<{ user: any }>('/me'),
  login: (email: string, password: string) => req('/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  logout: () => req('/logout', { method: 'POST' }),
  dashboard: () => req('/dashboard'),

  courses: () => req('/courses'),
  course: (id: string) => req(`/courses/${id}`),
  createCourse: (b: any) => req('/courses', { method: 'POST', body: JSON.stringify(b) }),
  updateCourse: (id: string, b: any) => req(`/courses/${id}`, { method: 'PUT', body: JSON.stringify(b) }),
  deleteCourse: (id: string) => req(`/courses/${id}`, { method: 'DELETE' }),

  addLesson: (id: string, form: FormData) => upload(`/courses/${id}/lessons`, form),
  deleteLesson: (id: string) => req(`/lessons/${id}`, { method: 'DELETE' }),
  addQuestion: (id: string, b: any) => req(`/courses/${id}/questions`, { method: 'POST', body: JSON.stringify(b) }),
  deleteQuestion: (id: string) => req(`/questions/${id}`, { method: 'DELETE' }),

  enroll: (id: string) => req(`/courses/${id}/enroll`, { method: 'POST' }),
  completeLesson: (id: string, lessonId: string) => req(`/courses/${id}/complete-lesson`, { method: 'POST', body: JSON.stringify({ lessonId }) }),
  submitQuiz: (id: string, answers: number[]) => req(`/courses/${id}/quiz`, { method: 'POST', body: JSON.stringify({ answers }) }),

  certificates: () => req('/certificates'),
  certPdf: (id: string) => `/api/certificates/${id}/pdf`,

  users: () => req('/users'),
  createUser: (b: any) => req('/users', { method: 'POST', body: JSON.stringify(b) }),
  updateUser: (id: string, b: any) => req(`/users/${id}`, { method: 'PUT', body: JSON.stringify(b) }),
  deleteUser: (id: string) => req(`/users/${id}`, { method: 'DELETE' }),
  assign: (id: string, courseId: string) => req(`/users/${id}/assign`, { method: 'POST', body: JSON.stringify({ courseId }) }),

  settings: () => req('/settings'),
  saveSettings: (b: any) => req('/settings', { method: 'POST', body: JSON.stringify(b) }),
  logs: (after = 0) => req(`/logs?after=${after}`),
};
