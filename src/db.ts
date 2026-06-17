import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';
import { config } from './config.ts';

let _db: Database.Database | null = null;

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE,
  pass_hash TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'learner',
  department TEXT NOT NULL DEFAULT '', created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS courses (
  id TEXT PRIMARY KEY, title TEXT NOT NULL, description TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'Onboarding', level TEXT NOT NULL DEFAULT 'Beginner',
  pass_score INTEGER NOT NULL DEFAULT 70, published INTEGER NOT NULL DEFAULT 1, created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS lessons (
  id TEXT PRIMARY KEY, course_id TEXT NOT NULL, title TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'video', file TEXT NOT NULL DEFAULT '',
  duration_sec INTEGER NOT NULL DEFAULT 0, position INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS questions (
  id TEXT PRIMARY KEY, course_id TEXT NOT NULL, prompt TEXT NOT NULL,
  options TEXT NOT NULL DEFAULT '[]', correct_index INTEGER NOT NULL DEFAULT 0, position INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS enrollments (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL, course_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active', progress INTEGER NOT NULL DEFAULT 0,
  quiz_score INTEGER NOT NULL DEFAULT -1, completed_at INTEGER, created_at INTEGER NOT NULL,
  UNIQUE(user_id, course_id)
);
CREATE TABLE IF NOT EXISTS lesson_progress (
  enrollment_id TEXT NOT NULL, lesson_id TEXT NOT NULL, completed_at INTEGER NOT NULL,
  PRIMARY KEY (enrollment_id, lesson_id)
);
CREATE TABLE IF NOT EXISTS certificates (
  id TEXT PRIMARY KEY, code TEXT NOT NULL UNIQUE, user_id TEXT NOT NULL,
  course_id TEXT NOT NULL, issued_at INTEGER NOT NULL, UNIQUE(user_id, course_id)
);
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS idx_lessons_course ON lessons(course_id, position);
CREATE INDEX IF NOT EXISTS idx_enroll_user ON enrollments(user_id);
`;

export function db(): Database.Database {
  if (!_db) {
    fs.mkdirSync(path.join(config.dataDir, 'uploads'), { recursive: true });
    _db = new Database(path.join(config.dataDir, 'coursecorp.db'));
    _db.pragma('journal_mode = WAL');
    _db.exec(SCHEMA);
  }
  return _db;
}
