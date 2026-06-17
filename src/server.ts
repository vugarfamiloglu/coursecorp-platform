import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Fastify from 'fastify';
import cookie from '@fastify/cookie';
import multipart from '@fastify/multipart';
import fstatic from '@fastify/static';
import { config } from './config.ts';
import { db } from './db.ts';
import { ensureSeeded } from './seed.ts';
import { registerRoutes } from './routes.ts';
import { COOKIE, verifyToken } from './auth.ts';
import { log } from './logbus.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'web', 'dist');
const UPLOADS = path.resolve(config.dataDir, 'uploads');

const app = Fastify({ bodyLimit: 5 * 1024 * 1024 });

await app.register(cookie);
await app.register(multipart, { limits: { fileSize: config.maxUploadMb * 1024 * 1024 } });

// Gate raw upload access behind a valid session.
app.addHook('onRequest', async (req, reply) => {
  if (req.url.startsWith('/uploads/') && !verifyToken((req.cookies as Record<string, string>)[COOKIE])) {
    return reply.code(401).send({ error: 'unauthorized' });
  }
});

registerRoutes(app);

fs.mkdirSync(UPLOADS, { recursive: true });
await app.register(fstatic, { root: UPLOADS, prefix: '/uploads/', decorateReply: false });

if (fs.existsSync(DIST)) {
  await app.register(fstatic, { root: DIST, prefix: '/' });
  app.setNotFoundHandler((req, reply) => {
    if (req.url.startsWith('/api/') || req.url.startsWith('/uploads/')) return reply.code(404).send({ error: 'not found' });
    return reply.type('text/html').send(fs.readFileSync(path.join(DIST, 'index.html')));
  });
}

db();
ensureSeeded();
log('info', 'system', 'CourseCorp Platform ready');

await app.listen({ port: config.port, host: '0.0.0.0' });
console.log(`CourseCorp → http://localhost:${config.port}`);
