import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { db } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { fail, serverError } from '@/lib/http';

export const runtime = 'nodejs';

async function requireTeacher() {
  const s = await getSession();
  return s && s.role === 'teacher' ? s : null;
}

export async function GET() {
  try {
    if (!(await requireTeacher())) return fail('Only the teacher can see students.', 403);
    const { data, error } = await db().from('students').select('id, username, full_name, grade, created_at').order('full_name');
    if (error) throw error;
    return NextResponse.json({ students: data || [] });
  } catch (e) {
    return serverError(e);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    if (!(await requireTeacher())) return fail('Only the teacher can reset passwords.', 403);
    const b = await req.json().catch(() => null);
    const id = String(b?.id || '');
    const password = String(b?.password || '');
    if (!id) return fail('Missing student.');
    if (password.length < 6 || password.length > 72) return fail('Password must be 6 to 72 characters.');
    const password_hash = await bcrypt.hash(password, 10);
    const { error } = await db().from('students').update({ password_hash }).eq('id', id);
    if (error) throw error;
    return NextResponse.json({ ok: true });
  } catch (e) {
    return serverError(e);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    if (!(await requireTeacher())) return fail('Only the teacher can delete students.', 403);
    const id = req.nextUrl.searchParams.get('id') || '';
    if (!id) return fail('Missing student.');
    const { error } = await db().from('students').delete().eq('id', id);
    if (error) throw error;
    return NextResponse.json({ ok: true });
  } catch (e) {
    return serverError(e);
  }
}
