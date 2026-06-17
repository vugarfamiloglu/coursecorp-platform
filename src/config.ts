import fs from 'node:fs';

// Minimal .env loader (no dependency).
if (fs.existsSync('.env')) {
  for (const line of fs.readFileSync('.env', 'utf8').split('\n')) {
    const t = line.trim();
    if (!t || t.startsWith('#') || !t.includes('=')) continue;
    const i = t.indexOf('=');
    const k = t.slice(0, i).trim();
    if (!(k in process.env)) process.env[k] = t.slice(i + 1).trim();
  }
}

export const config = {
  port: Number(process.env.PORT || 6500),
  secret: process.env.SESSION_SECRET || 'coursecorp-dev-secret-change-me',
  adminEmail: process.env.ADMIN_EMAIL || 'admin@coursecorp.test',
  adminPassword: process.env.ADMIN_PASSWORD || 'Learn1234!',
  vaultKey: process.env.VAULT_KEY || '',
  maxUploadMb: Number(process.env.MAX_UPLOAD_MB || 200),
  dataDir: process.env.DATA_DIR || 'data',
};
