import type { Grade } from '@/data/questions';

export type SessionUser = {
  id: string;
  role: 'student' | 'teacher';
  name: string;
  grade: Grade | null;
  username: string;
};
