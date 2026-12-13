import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { db } from '@/lib/db';
import { cleanUsername, createSession, safeEqual, teacherName, teacherUsername } from '@/lib/auth';
import { fail, serverError } from '@/lib/http';
import type { SessionUser } from '@/lib/types';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  try {
    const b = await req.json().catch(() => null);
    const username = cleanUsername(String(b?.username || ''));
    const password = String(b?.password || '');
    if (!username || !password) return fail('Please enter your username and password.');

    // Teacher account lives in environment variables (single teacher)
    if (username === teacherUsername()) {
      const expected = process.env.TEACHER_PASSWORD;
      if (!expected) return fail('The teacher account is not set up yet.', 500);
      if (!safeEqual(password, expected)) return fail('Wrong username or password.', 401);
      const user: SessionUser = { id: 'teacher', role: 'teacher', name: teacherName(), grade: null, username };
      await createSession(user);
      return NextResponse.json({ user });
    }

    const { data, error } = await db()
      .from('students')
      .select('id, username, full_name, grade, password_hash')
      .eq('username', username)
      .maybeSingle();
    if (error) throw error;

    const ok = data ? await bcrypt.compare(password, data.password_hash) : false;
    if (!data || !ok) return fail('Wrong username or password.', 401);

    const user: SessionUser = { id: data.id, role: 'student', name: data.full_name, grade: data.grade, username: data.username };
    await createSession(user);
    return NextResponse.json({ user });
  } catch (e) {
    return serverError(e);
  }
}
