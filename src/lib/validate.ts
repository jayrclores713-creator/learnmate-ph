import type { Question } from '@/data/questions';

export const SUBJECTS = [
  'English', 'Filipino', 'Mathematics', 'Science',
  'Makabansa', 'GMRC', 'Music and Arts', 'Physical Education and Health',
  'Araling Panlipunan', 'EPP', 'MAPEH',
];
export const DIFFICULTIES = ['Easy', 'Average', 'Difficult'];

const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

export function validQuestion(q: unknown): Question | null {
  if (!q || typeof q !== 'object') return null;
  const o = q as Record<string, unknown>;
  const grade = Number(o.grade);
  const quarter = Number(o.quarter);
  const subject = str(o.subject, 40);
  const difficulty = str(o.difficulty, 20);
  const id = str(o.id, 80);
  const question = str(o.question, 600);
  const answer = str(o.answer, 200);
  if (!id.startsWith('custom-') || !question || !answer) return null;
  if (grade !== 2 && grade !== 5) return null;
  if (![1, 2, 3, 4].includes(quarter)) return null;
  if (!SUBJECTS.includes(subject) || !DIFFICULTIES.includes(difficulty)) return null;
  if (!Array.isArray(o.choices)) return null;
  const choices = o.choices.map((c) => str(c, 200)).filter(Boolean);
  if (choices.length !== 4 || new Set(choices).size !== 4 || !choices.includes(answer)) return null;
  return {
    id, grade, quarter: quarter as 1 | 2 | 3 | 4, subject: subject as Question['subject'],
    topic: str(o.topic, 60) || 'General', difficulty: difficulty as Question['difficulty'],
    question, choices, answer, explanation: str(o.explanation, 600),
  };
}
