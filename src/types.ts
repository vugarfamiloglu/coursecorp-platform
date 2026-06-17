export type Role = 'admin' | 'learner';
export type LessonType = 'video' | 'pdf';

export interface User {
  id: string;
  name: string;
  email: string;
  pass_hash: string;
  role: Role;
  department: string;
  created_at: number;
}

export interface Course {
  id: string;
  title: string;
  description: string;
  category: string;
  level: string; // Beginner | Intermediate | Advanced
  pass_score: number; // quiz pass threshold (%)
  published: number;
  created_at: number;
}

export interface Lesson {
  id: string;
  course_id: string;
  title: string;
  type: LessonType;
  file: string; // upload filename, or '' for a placeholder
  duration_sec: number;
  position: number;
}

export interface Question {
  id: string;
  course_id: string;
  prompt: string;
  options: string; // JSON array
  correct_index: number;
  position: number;
}

export interface Enrollment {
  id: string;
  user_id: string;
  course_id: string;
  status: string; // active | completed
  progress: number; // 0-100
  quiz_score: number; // 0-100, -1 = not taken
  completed_at: number | null;
  created_at: number;
}

export interface Certificate {
  id: string;
  code: string;
  user_id: string;
  course_id: string;
  issued_at: number;
}

export const CATEGORIES = ['Compliance', 'Security', 'Leadership', 'Engineering', 'Onboarding', 'Sales'] as const;
export const LEVELS = ['Beginner', 'Intermediate', 'Advanced'] as const;
