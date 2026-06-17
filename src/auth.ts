import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { config } from './config.ts';

export const COOKIE = 'cc_session';
const TTL = 12 * 3600 * 1000;

export const hashPassword = (p: string) => bcrypt.hashSync(p, 10);
export const checkPassword = (p: string, h: string) => bcrypt.compareSync(p, h);

function sign(value: string): string {
  const mac = crypto.createHmac('sha256', config.secret).update(value).digest('base64url');
  return `${value}.${mac}`;
}

export function makeToken(userId: string): string {
  return sign(`${userId}:${Date.now() + TTL}`);
}

export function verifyToken(token?: string): string | null {
  if (!token || !token.includes('.')) return null;
  const i = token.lastIndexOf('.');
  const value = token.slice(0, i);
  const mac = token.slice(i + 1);
  const expected = crypto.createHmac('sha256', config.secret).update(value).digest('base64url');
  if (mac.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(mac), Buffer.from(expected))) return null;
  const [uid, exp] = value.split(':');
  if (Number(exp) < Date.now()) return null;
  return uid;
}
