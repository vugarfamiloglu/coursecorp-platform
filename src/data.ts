import crypto from 'node:crypto';
import { db } from './db.ts';
import { hashPassword } from './auth.ts';
import { log } from './logbus.ts';
import type { Course, Certificate, Enrollment, Lesson, Question, User } from './types.ts';

const id = () => crypto.randomUUID().replace(/-/g, '');
const now = () => Date.now();

// ---------- users ----------
export const listUsers = (): User[] => db().prepare('SELECT * FROM users ORDER BY created_at DESC').all() as User[];
export const getUser = (uid: string): User | undefined => db().prepare('SELECT * FROM users WHERE id=?').get(uid) as User | undefined;
export const getUserByEmail = (email: string): User | undefined => db().prepare('SELECT * FROM users WHERE email=?').get(email.toLowerCase()) as User | undefined;

export function createUser(name: string, email: string, password: string, role: string, department: string): User {
  const u: User = { id: id(), name, email: email.toLowerCase(), pass_hash: hashPassword(password), role: role as User['role'], department, created_at: now() };
  db().prepare('INSERT INTO users(id,name,email,pass_hash,role,department,created_at) VALUES(@id,@name,@email,@pass_hash,@role,@department,@created_at)').run(u);
  log('info', 'admin', `User created: ${name} (${role})`);
  return u;
}

export function updateUser(uid: string, name: string, role: string, department: string, password?: string): void {
  if (password) db().prepare('UPDATE users SET name=?,role=?,department=?,pass_hash=? WHERE id=?').run(name, role, department, hashPassword(password), uid);
  else db().prepare('UPDATE users SET name=?,role=?,department=? WHERE id=?').run(name, role, department, uid);
}

export function deleteUser(uid: string): void {
  db().prepare('DELETE FROM enrollments WHERE user_id=?').run(uid);
  db().prepare('DELETE FROM certificates WHERE user_id=?').run(uid);
  db().prepare('DELETE FROM users WHERE id=?').run(uid);
}

// ---------- courses ----------
export const listCourses = (publishedOnly = false): Course[] =>
  db().prepare(`SELECT * FROM courses ${publishedOnly ? 'WHERE published=1' : ''} ORDER BY created_at DESC`).all() as Course[];
export const getCourse = (cid: string): Course | undefined => db().prepare('SELECT * FROM courses WHERE id=?').get(cid) as Course | undefined;

export function createCourse(title: string, description: string, category: string, level: string, passScore: number): Course {
  const c: Course = { id: id(), title, description, category, level, pass_score: passScore, published: 1, created_at: now() };
  db().prepare('INSERT INTO courses(id,title,description,category,level,pass_score,published,created_at) VALUES(@id,@title,@description,@category,@level,@pass_score,@published,@created_at)').run(c);
  log('info', 'admin', `Course created: ${title}`);
  return c;
}

export function updateCourse(cid: string, title: string, description: string, category: string, level: string, passScore: number, published: number): void {
  db().prepare('UPDATE courses SET title=?,description=?,category=?,level=?,pass_score=?,published=? WHERE id=?').run(title, description, category, level, passScore, published, cid);
}

export function deleteCourse(cid: string): void {
  for (const t of ['lessons', 'questions', 'enrollments', 'certificates']) db().prepare(`DELETE FROM ${t} WHERE course_id=?`).run(cid);
  db().prepare('DELETE FROM courses WHERE id=?').run(cid);
}

// ---------- lessons ----------
export const lessonsForCourse = (cid: string): Lesson[] => db().prepare('SELECT * FROM lessons WHERE course_id=? ORDER BY position').all(cid) as Lesson[];

export function addLesson(cid: string, title: string, type: string, file: string, durationSec: number): Lesson {
  const pos = (db().prepare('SELECT COUNT(*) c FROM lessons WHERE course_id=?').get(cid) as { c: number }).c;
  const l: Lesson = { id: id(), course_id: cid, title, type: type as Lesson['type'], file, duration_sec: durationSec, position: pos };
  db().prepare('INSERT INTO lessons(id,course_id,title,type,file,duration_sec,position) VALUES(@id,@course_id,@title,@type,@file,@duration_sec,@position)').run(l);
  return l;
}

export const deleteLesson = (lid: string): void => { db().prepare('DELETE FROM lessons WHERE id=?').run(lid); };

// ---------- quiz ----------
export function questionsForCourse(cid: string): (Question & { opts: string[] })[] {
  const rows = db().prepare('SELECT * FROM questions WHERE course_id=? ORDER BY position').all(cid) as Question[];
  return rows.map((q) => ({ ...q, opts: JSON.parse(q.options) as string[] }));
}

export function addQuestion(cid: string, prompt: string, options: string[], correctIndex: number): void {
  const pos = (db().prepare('SELECT COUNT(*) c FROM questions WHERE course_id=?').get(cid) as { c: number }).c;
  db().prepare('INSERT INTO questions(id,course_id,prompt,options,correct_index,position) VALUES(?,?,?,?,?,?)')
    .run(id(), cid, prompt, JSON.stringify(options), correctIndex, pos);
}

export const deleteQuestion = (qid: string): void => { db().prepare('DELETE FROM questions WHERE id=?').run(qid); };

// ---------- enrollments + progress ----------
export const getEnrollment = (uid: string, cid: string): Enrollment | undefined =>
  db().prepare('SELECT * FROM enrollments WHERE user_id=? AND course_id=?').get(uid, cid) as Enrollment | undefined;

export function enroll(uid: string, cid: string): Enrollment {
  const existing = getEnrollment(uid, cid);
  if (existing) return existing;
  const e: Enrollment = { id: id(), user_id: uid, course_id: cid, status: 'active', progress: 0, quiz_score: -1, completed_at: null, created_at: now() };
  db().prepare('INSERT INTO enrollments(id,user_id,course_id,status,progress,quiz_score,completed_at,created_at) VALUES(@id,@user_id,@course_id,@status,@progress,@quiz_score,@completed_at,@created_at)').run(e);
  return e;
}

export const myEnrollments = (uid: string): (Enrollment & { course: Course })[] => {
  const rows = db().prepare('SELECT * FROM enrollments WHERE user_id=? ORDER BY created_at DESC').all(uid) as Enrollment[];
  return rows.map((e) => ({ ...e, course: getCourse(e.course_id)! })).filter((e) => e.course);
};
export const enrollmentsForCourse = (cid: string): Enrollment[] => db().prepare('SELECT * FROM enrollments WHERE course_id=?').all(cid) as Enrollment[];

export const completedLessonIds = (enrollmentId: string): string[] =>
  (db().prepare('SELECT lesson_id FROM lesson_progress WHERE enrollment_id=?').all(enrollmentId) as { lesson_id: string }[]).map((r) => r.lesson_id);

export function completeLesson(uid: string, cid: string, lessonId: string): Enrollment {
  const e = enroll(uid, cid);
  db().prepare('INSERT OR IGNORE INTO lesson_progress(enrollment_id,lesson_id,completed_at) VALUES(?,?,?)').run(e.id, lessonId, now());
  return recompute(e);
}

export function submitQuiz(uid: string, cid: string, answers: number[]): { score: number; passed: boolean; enrollment: Enrollment } {
  const e = enroll(uid, cid);
  const qs = questionsForCourse(cid);
  const correct = qs.reduce((n, q, i) => n + (answers[i] === q.correct_index ? 1 : 0), 0);
  const score = qs.length ? Math.round((correct / qs.length) * 100) : 100;
  const course = getCourse(cid)!;
  const passed = score >= course.pass_score;
  db().prepare('UPDATE enrollments SET quiz_score=? WHERE id=?').run(score, e.id);
  log('info', 'quiz', `${getUser(uid)?.name} scored ${score}% on ${course.title}`);
  return { score, passed, enrollment: recompute(getEnrollment(uid, cid)!) };
}

function recompute(e: Enrollment): Enrollment {
  const course = getCourse(e.course_id)!;
  const lessons = lessonsForCourse(e.course_id);
  const done = completedLessonIds(e.id).length;
  const quizPassed = e.quiz_score >= course.pass_score;
  const denom = lessons.length + 1; // lessons + the quiz
  const progress = Math.round(((Math.min(done, lessons.length) + (quizPassed ? 1 : 0)) / denom) * 100);
  const complete = done >= lessons.length && quizPassed;
  const completedAt = complete ? (e.completed_at ?? now()) : null;
  db().prepare('UPDATE enrollments SET progress=?, status=?, completed_at=? WHERE id=?')
    .run(progress, complete ? 'completed' : 'active', completedAt, e.id);
  if (complete) issueCertificate(e.user_id, e.course_id);
  return getEnrollment(e.user_id, e.course_id)!;
}

// ---------- certificates ----------
export function issueCertificate(uid: string, cid: string): Certificate {
  const existing = db().prepare('SELECT * FROM certificates WHERE user_id=? AND course_id=?').get(uid, cid) as Certificate | undefined;
  if (existing) return existing;
  const code = 'CC-' + crypto.randomBytes(4).toString('hex').toUpperCase();
  const c: Certificate = { id: id(), code, user_id: uid, course_id: cid, issued_at: now() };
  db().prepare('INSERT INTO certificates(id,code,user_id,course_id,issued_at) VALUES(@id,@code,@user_id,@course_id,@issued_at)').run(c);
  log('ok', 'cert', `Certificate ${code} issued to ${getUser(uid)?.name}`);
  return c;
}

export const myCertificates = (uid: string): (Certificate & { course: Course })[] =>
  (db().prepare('SELECT * FROM certificates WHERE user_id=? ORDER BY issued_at DESC').all(uid) as Certificate[])
    .map((c) => ({ ...c, course: getCourse(c.course_id)! })).filter((c) => c.course);
export const getCertificate = (cid: string): Certificate | undefined => db().prepare('SELECT * FROM certificates WHERE id=?').get(cid) as Certificate | undefined;

// ---------- dashboards ----------
export function learnerDashboard(uid: string) {
  const enrollments = myEnrollments(uid);
  const completed = enrollments.filter((e) => e.status === 'completed').length;
  const inProgress = enrollments.filter((e) => e.status !== 'completed' && e.progress > 0).length;
  const notStarted = enrollments.filter((e) => e.progress === 0).length;
  const avg = enrollments.length ? Math.round(enrollments.reduce((s, e) => s + e.progress, 0) / enrollments.length) : 0;
  const certs = myCertificates(uid).length;
  const resume = enrollments.filter((e) => e.status !== 'completed' && e.progress > 0).sort((a, b) => b.progress - a.progress)[0] ?? enrollments.find((e) => e.progress === 0);
  return {
    role: 'learner',
    enrolled: enrollments.length, completed, inProgress, certificates: certs, avgProgress: avg,
    statusSplit: { completed, inProgress, notStarted },
    courses: enrollments.map((e) => ({ id: e.course_id, title: e.course.title, category: e.course.category, level: e.course.level, progress: e.progress, status: e.status })),
    resume: resume ? { id: resume.course_id, title: resume.course.title, progress: resume.progress } : null,
  };
}

export function adminDashboard() {
  const users = listUsers();
  const courses = listCourses();
  const allEnroll = db().prepare('SELECT * FROM enrollments').all() as Enrollment[];
  const completions = allEnroll.filter((e) => e.status === 'completed').length;
  const certs = (db().prepare('SELECT COUNT(*) c FROM certificates').get() as { c: number }).c;
  const perCourse = courses.slice(0, 8).map((c) => {
    const es = allEnroll.filter((e) => e.course_id === c.id);
    const comp = es.filter((e) => e.status === 'completed').length;
    return { title: c.title, enrolled: es.length, completed: comp, inProgress: es.length - comp, avg: es.length ? Math.round(es.reduce((s, e) => s + e.progress, 0) / es.length) : 0 };
  });
  const top = users.filter((u) => u.role === 'learner').map((u) => ({
    name: u.name, department: u.department,
    completed: allEnroll.filter((e) => e.user_id === u.id && e.status === 'completed').length,
  })).sort((a, b) => b.completed - a.completed).slice(0, 6);
  // completions over last 6 months
  const months: { label: string; count: number }[] = [];
  const d = new Date();
  for (let i = 5; i >= 0; i--) {
    const m = new Date(d.getFullYear(), d.getMonth() - i, 1);
    const next = new Date(d.getFullYear(), d.getMonth() - i + 1, 1).getTime();
    const count = allEnroll.filter((e) => e.completed_at && e.completed_at >= m.getTime() && e.completed_at < next).length;
    months.push({ label: m.toLocaleString('en', { month: 'short' }), count });
  }
  return {
    role: 'admin',
    users: users.length, learners: users.filter((u) => u.role === 'learner').length, courses: courses.length,
    enrollments: allEnroll.length, completions, certificates: certs,
    completionRate: allEnroll.length ? Math.round((completions / allEnroll.length) * 100) : 0,
    perCourse, topLearners: top, completionsTrend: months,
  };
}

// ---------- settings ----------
export const getSetting = (k: string): string => (db().prepare('SELECT value FROM settings WHERE key=?').get(k) as { value: string } | undefined)?.value ?? '';
export const setSetting = (k: string, v: string): void => { db().prepare('INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=?').run(k, v, v); };
