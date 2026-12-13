import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { fail, serverError } from '@/lib/http';
import { DIFFICULTIES, SUBJECTS } from '@/lib/validate';

export const runtime = 'nodejs';

type Row = {
  id: string; student_id: string; date: string; grade: number; subject: string; difficulty: string;
  score: number; total: number; percent: number; students?: { full_name: string; username: string } | null;
};

const map = (r: Row) => ({
  id: r.id, date: r.date, grade: r.grade, subject: r.subject, difficulty: r.difficulty,
  score: r.score, total: r.total, percent: r.percent,
  studentId: r.student_id, studentName: r.students?.full_name,
});

export async function GET() {
  try {
    const s = await getSession();
    if (!s) return fail('Please log in.', 401);
    let q = db().from('attempts').select('*, students(full_name, username)').order('date', { ascending: false }).limit(2000);
    if (s.role === 'student') q = q.eq('student_id', s.id);
    const { data, error } = await q;
    if (error) throw error;
    return NextResponse.json({ attempts: ((data || []) as unknown as Row[]).map(map) });
  } catch (e) {
    return serverError(e);
  }
}

export async function POST(req: NextRequest) {
  try {
    const s = await getSession();
    if (!s || s.role !== 'student') return fail('Only students can save quiz results.', 403);
    const b = await req.json().catch(() => null);
    const grade = Number(b?.grade);
    const score = Number(b?.score);
    const total = Number(b?.total);
    const subject = String(b?.subject || '');
    const difficulty = String(b?.difficulty || '');
    if (![2, 5].includes(grade) || !SUBJECTS.includes(subject) || !DIFFICULTIES.includes(difficulty)) return fail('Invalid quiz result.');
    if (!Number.isInteger(score) || !Number.isInteger(total) || total < 1 || total > 50 || score < 0 || score > total) return fail('Invalid score.');
    const percent = Math.round((score / total) * 100);
    const { data, error } = await db()
      .from('attempts')
      .insert({ student_id: s.id, grade, subject, difficulty, score, total, percent })
      .select('*')
      .single();
    if (error) throw error;
    return NextResponse.json({ attempt: map(data as Row) });
  } catch (e) {
    return serverError(e);
  }
}
