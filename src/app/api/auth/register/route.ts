import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { db } from '@/lib/db';
import { cleanUsername, createSession, teacherUsername } from '@/lib/auth';
import { fail, serverError } from '@/lib/http';
import type { SessionUser } from '@/lib/types';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  try {
    const b = await req.json().catch(() => null);
    const username = cleanUsername(String(b?.username || ''));
    const fullName = String(b?.fullName || '').trim().replace(/\s+/g, ' ');
    const grade = Number(b?.grade);
    const password = String(b?.password || '');

    if (!/^[a-z0-9_]{3,20}$/.test(username)) return fail('Username must be 3 to 20 letters, numbers or underscores.');
    if (fullName.length < 2 || fullName.length > 40) return fail('Please enter your name (2 to 40 characters).');
    if (grade !== 2 && grade !== 5) return fail('Please choose Grade 2 or Grade 5.');
    if (password.length < 6 || password.length > 72) return fail('Password must be 6 to 72 characters.');
    if (username === teacherUsername()) return fail('That username is not available.', 409);

    const password_hash = await bcrypt.hash(password, 10);
    const { data, error } = await db()
      .from('students')
      .insert({ username, full_name: fullName, grade, password_hash })
      .select('id, username, full_name, grade')
      .single();

    if (error) {
      if (error.code === '23505') return fail('That username is already taken. Try another one.', 409);
      throw error;
    }

    const user: SessionUser = { id: data.id, role: 'student', name: data.full_name, grade: data.grade, username: data.username };
    await createSession(user);
    return NextResponse.json({ user });
  } catch (e) {
    return serverError(e);
  }
}
