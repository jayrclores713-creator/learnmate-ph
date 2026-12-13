import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { clearSession, getSession } from '@/lib/auth';
import type { SessionUser } from '@/lib/types';

export const runtime = 'nodejs';

export async function GET() {
  const s = await getSession();
  if (!s) return NextResponse.json({ user: null });
  if (s.role === 'teacher') return NextResponse.json({ user: s });
  try {
    // Make sure the student still exists (the teacher may have deleted the account)
    const { data } = await db().from('students').select('id, username, full_name, grade').eq('id', s.id).maybeSingle();
    if (!data) { await clearSession(); return NextResponse.json({ user: null }); }
    const user: SessionUser = { id: data.id, role: 'student', name: data.full_name, grade: data.grade, username: data.username };
    return NextResponse.json({ user });
  } catch {
    return NextResponse.json({ user: null });
  }
}
