import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { pipeline } from 'node:stream/promises';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { config } from './config.ts';
import { COOKIE, makeToken, verifyToken, checkPassword } from './auth.ts';
import { encrypt, decrypt, mask } from './vault.ts';
import { recent } from './logbus.ts';
import * as data from './data.ts';
import { generateCertificate } from './certificate.ts';
import type { User } from './types.ts';

const uploadsDir = () => path.join(config.dataDir, 'uploads');
const pub = (u: User) => ({ id: u.id, name: u.name, email: u.email, role: u.role, department: u.department });

async function auth(req: FastifyRequest, reply: FastifyReply): Promise<User | null> {
  const uid = verifyToken((req.cookies as Record<string, string>)[COOKIE]);
  const user = uid ? data.getUser(uid) : undefined;
  if (!user) {
    reply.code(401).send({ error: 'unauthorized' });
    return null;
  }
  return user;
}

export function registerRoutes(app: FastifyInstance) {
  // ---- auth ----
  app.post('/api/login', async (req, reply) => {
    const { email, password } = req.body as { email: string; password: string };
    const user = data.getUserByEmail(email || '');
    if (!user || !checkPassword(password || '', user.pass_hash)) return reply.code(401).send({ error: 'Invalid email or password' });
    reply.setCookie(COOKIE, makeToken(user.id), { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 12 * 3600 });
    return { user: pub(user) };
  });

  app.post('/api/logout', async (_req, reply) => { reply.clearCookie(COOKIE, { path: '/' }); return { ok: true }; });

  app.get('/api/me', async (req) => {
    const uid = verifyToken((req.cookies as Record<string, string>)[COOKIE]);
    const user = uid ? data.getUser(uid) : undefined;
    return { user: user ? pub(user) : null };
  });

  // ---- dashboard ----
  app.get('/api/dashboard', async (req, reply) => {
    const user = await auth(req, reply);
    if (!user) return;
    return user.role === 'admin' ? data.adminDashboard() : data.learnerDashboard(user.id);
  });

  // ---- courses ----
  app.get('/api/courses', async (req, reply) => {
    const user = await auth(req, reply);
    if (!user) return;
    const courses = data.listCourses(user.role !== 'admin');
    return courses.map((c) => {
      const e = data.getEnrollment(user.id, c.id);
      return { ...c, lessons: data.lessonsForCourse(c.id).length, enrolled: !!e, progress: e?.progress ?? 0, status: e?.status ?? null };
    });
  });

  app.get('/api/courses/:id', async (req, reply) => {
    const user = await auth(req, reply);
    if (!user) return;
    const c = data.getCourse((req.params as any).id);
    if (!c) return reply.code(404).send({ error: 'not found' });
    const lessons = data.lessonsForCourse(c.id);
    const questions = data.questionsForCourse(c.id);
    const e = data.getEnrollment(user.id, c.id);
    const done = e ? data.completedLessonIds(e.id) : [];
    return {
      course: c, lessons,
      questions: user.role === 'admin' ? questions : questions.map((q) => ({ id: q.id, prompt: q.prompt, opts: q.opts })),
      enrollment: e ?? null, completed: done,
      enrollments: user.role === 'admin' ? data.enrollmentsForCourse(c.id).length : undefined,
    };
  });

  app.post('/api/courses', async (req, reply) => {
    const user = await auth(req, reply); if (!user) return;
    if (user.role !== 'admin') return reply.code(403).send({ error: 'forbidden' });
    const b = req.body as any;
    return data.createCourse(b.title, b.description || '', b.category, b.level, Number(b.passScore || 70));
  });

  app.put('/api/courses/:id', async (req, reply) => {
    const user = await auth(req, reply); if (!user) return;
    if (user.role !== 'admin') return reply.code(403).send({ error: 'forbidden' });
    const b = req.body as any;
    data.updateCourse((req.params as any).id, b.title, b.description || '', b.category, b.level, Number(b.passScore || 70), b.published ? 1 : 0);
    return { ok: true };
  });

  app.delete('/api/courses/:id', async (req, reply) => {
    const user = await auth(req, reply); if (!user) return;
    if (user.role !== 'admin') return reply.code(403).send({ error: 'forbidden' });
    data.deleteCourse((req.params as any).id);
    return { ok: true };
  });

  // ---- lessons (admin, multipart upload) ----
  app.post('/api/courses/:id/lessons', async (req, reply) => {
    const user = await auth(req, reply); if (!user) return;
    if (user.role !== 'admin') return reply.code(403).send({ error: 'forbidden' });
    fs.mkdirSync(uploadsDir(), { recursive: true });
    const fields: Record<string, string> = {};
    let saved = '';
    for await (const part of (req as any).parts()) {
      if (part.type === 'file') {
        if (part.filename) {
          const ext = path.extname(part.filename) || '';
          saved = crypto.randomUUID().replace(/-/g, '') + ext;
          await pipeline(part.file, fs.createWriteStream(path.join(uploadsDir(), saved)));
        } else {
          part.file.resume();
        }
      } else {
        fields[part.fieldname] = part.value;
      }
    }
    const lesson = data.addLesson((req.params as any).id, fields.title || 'Untitled lesson', fields.type || 'video', saved, Number(fields.duration || 0));
    return lesson;
  });

  app.delete('/api/lessons/:id', async (req, reply) => {
    const user = await auth(req, reply); if (!user) return;
    if (user.role !== 'admin') return reply.code(403).send({ error: 'forbidden' });
    data.deleteLesson((req.params as any).id);
    return { ok: true };
  });

  // ---- quiz questions (admin) ----
  app.post('/api/courses/:id/questions', async (req, reply) => {
    const user = await auth(req, reply); if (!user) return;
    if (user.role !== 'admin') return reply.code(403).send({ error: 'forbidden' });
    const b = req.body as any;
    data.addQuestion((req.params as any).id, b.prompt, b.options, Number(b.correctIndex));
    return { ok: true };
  });

  app.delete('/api/questions/:id', async (req, reply) => {
    const user = await auth(req, reply); if (!user) return;
    if (user.role !== 'admin') return reply.code(403).send({ error: 'forbidden' });
    data.deleteQuestion((req.params as any).id);
    return { ok: true };
  });

  // ---- enrollment + progress (learner) ----
  app.post('/api/courses/:id/enroll', async (req, reply) => {
    const user = await auth(req, reply); if (!user) return;
    return data.enroll(user.id, (req.params as any).id);
  });

  app.post('/api/courses/:id/complete-lesson', async (req, reply) => {
    const user = await auth(req, reply); if (!user) return;
    const { lessonId } = req.body as { lessonId: string };
    return data.completeLesson(user.id, (req.params as any).id, lessonId);
  });

  app.post('/api/courses/:id/quiz', async (req, reply) => {
    const user = await auth(req, reply); if (!user) return;
    const { answers } = req.body as { answers: number[] };
    return data.submitQuiz(user.id, (req.params as any).id, answers || []);
  });

  // ---- certificates ----
  app.get('/api/certificates', async (req, reply) => {
    const user = await auth(req, reply); if (!user) return;
    return data.myCertificates(user.id);
  });

  app.get('/api/certificates/:id/pdf', async (req, reply) => {
    const user = await auth(req, reply); if (!user) return;
    const cert = data.getCertificate((req.params as any).id);
    if (!cert || (user.role !== 'admin' && cert.user_id !== user.id)) return reply.code(404).send({ error: 'not found' });
    const owner = data.getUser(cert.user_id)!;
    const course = data.getCourse(cert.course_id)!;
    const pdf = await generateCertificate({
      name: owner.name, course: course.title, code: cert.code, level: course.level,
      date: new Date(cert.issued_at).toLocaleDateString('en', { year: 'numeric', month: 'long', day: 'numeric' }),
    });
    reply.header('Content-Type', 'application/pdf');
    reply.header('Content-Disposition', `inline; filename="${cert.code}.pdf"`);
    return reply.send(pdf);
  });

  // ---- users (admin) ----
  app.get('/api/users', async (req, reply) => {
    const user = await auth(req, reply); if (!user) return;
    if (user.role !== 'admin') return reply.code(403).send({ error: 'forbidden' });
    return data.listUsers().map((u) => ({ ...pub(u), created_at: u.created_at, completed: data.myEnrollments(u.id).filter((e) => e.status === 'completed').length }));
  });

  app.post('/api/users', async (req, reply) => {
    const user = await auth(req, reply); if (!user) return;
    if (user.role !== 'admin') return reply.code(403).send({ error: 'forbidden' });
    const b = req.body as any;
    if (data.getUserByEmail(b.email)) return reply.code(400).send({ error: 'Email already exists' });
    return pub(data.createUser(b.name, b.email, b.password || 'Learn1234!', b.role || 'learner', b.department || ''));
  });

  app.put('/api/users/:id', async (req, reply) => {
    const user = await auth(req, reply); if (!user) return;
    if (user.role !== 'admin') return reply.code(403).send({ error: 'forbidden' });
    const b = req.body as any;
    data.updateUser((req.params as any).id, b.name, b.role, b.department, b.password || undefined);
    return { ok: true };
  });

  app.delete('/api/users/:id', async (req, reply) => {
    const user = await auth(req, reply); if (!user) return;
    if (user.role !== 'admin') return reply.code(403).send({ error: 'forbidden' });
    if ((req.params as any).id === user.id) return reply.code(400).send({ error: 'Cannot delete yourself' });
    data.deleteUser((req.params as any).id);
    return { ok: true };
  });

  app.post('/api/users/:id/assign', async (req, reply) => {
    const user = await auth(req, reply); if (!user) return;
    if (user.role !== 'admin') return reply.code(403).send({ error: 'forbidden' });
    const { courseId } = req.body as { courseId: string };
    data.enroll((req.params as any).id, courseId);
    return { ok: true };
  });

  // ---- settings (admin) ----
  app.get('/api/settings', async (req, reply) => {
    const user = await auth(req, reply); if (!user) return;
    if (user.role !== 'admin') return reply.code(403).send({ error: 'forbidden' });
    const smtp = decrypt(data.getSetting('smtp_pass_enc'));
    return { passThreshold: data.getSetting('default_pass') || '70', smtpHost: data.getSetting('smtp_host'), smtpConfigured: !!smtp, smtpMask: mask(smtp) };
  });

  app.post('/api/settings', async (req, reply) => {
    const user = await auth(req, reply); if (!user) return;
    if (user.role !== 'admin') return reply.code(403).send({ error: 'forbidden' });
    const b = req.body as any;
    data.setSetting('default_pass', String(b.passThreshold || 70));
    data.setSetting('smtp_host', b.smtpHost || '');
    if (b.smtpPass) data.setSetting('smtp_pass_enc', encrypt(b.smtpPass));
    return { ok: true };
  });

  // ---- logs ----
  app.get('/api/logs', async (req, reply) => {
    const user = await auth(req, reply); if (!user) return;
    return recent(Number((req.query as any).after || 0));
  });
}
