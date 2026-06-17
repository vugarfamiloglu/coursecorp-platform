export type Role = 'admin' | 'learner';

export interface User { id: string; name: string; email: string; role: Role; department: string; }
export interface Course {
  id: string; title: string; description: string; category: string; level: string;
  pass_score: number; published: number; created_at: number;
  lessons?: number; enrolled?: boolean; progress?: number; status?: string | null;
}
export interface Lesson { id: string; course_id: string; title: string; type: 'video' | 'pdf'; file: string; duration_sec: number; position: number; }
export interface Question { id: string; prompt: string; opts: string[]; correct_index?: number; }
export interface Enrollment { id: string; user_id: string; course_id: string; status: string; progress: number; quiz_score: number; completed_at: number | null; }
export interface Certificate { id: string; code: string; user_id: string; course_id: string; issued_at: number; course: Course; }
export interface LogLine { id: number; ts: number; level: string; scope: string; message: string; }

export const CATEGORIES = ['Compliance', 'Security', 'Leadership', 'Engineering', 'Onboarding', 'Sales'];
export const LEVELS = ['Beginner', 'Intermediate', 'Advanced'];
