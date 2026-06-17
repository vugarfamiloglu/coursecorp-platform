import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { config } from './config.ts';

let keyCache: Buffer | null = null;

function key(): Buffer {
  if (keyCache) return keyCache;
  if (config.vaultKey) {
    const k = Buffer.from(config.vaultKey, 'base64');
    if (k.length !== 32) throw new Error('VAULT_KEY must decode to 32 bytes');
    return (keyCache = k);
  }
  fs.mkdirSync(config.dataDir, { recursive: true });
  const p = path.join(config.dataDir, '.vault-key');
  if (fs.existsSync(p)) {
    const k = Buffer.from(fs.readFileSync(p, 'utf8').trim(), 'base64');
    if (k.length === 32) return (keyCache = k);
  }
  const k = crypto.randomBytes(32);
  fs.writeFileSync(p, k.toString('base64'), { mode: 0o600 });
  return (keyCache = k);
}

export function encrypt(plain: string): string {
  if (!plain) return '';
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key(), iv);
  const ct = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), ct]).toString('base64');
}

export function decrypt(blob: string): string {
  if (!blob) return '';
  const b = Buffer.from(blob, 'base64');
  const d = crypto.createDecipheriv('aes-256-gcm', key(), b.subarray(0, 12));
  d.setAuthTag(b.subarray(12, 28));
  return Buffer.concat([d.update(b.subarray(28)), d.final()]).toString('utf8');
}

export function mask(v: string): string {
  if (!v) return '';
  return v.length <= 8 ? '•'.repeat(v.length) : v.slice(0, 4) + '•'.repeat(8) + v.slice(-4);
}
