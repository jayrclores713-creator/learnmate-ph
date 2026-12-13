import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { fail, serverError } from '@/lib/http';
import { validQuestion } from '@/lib/validate';

export const runtime = 'nodejs';

export async function GET() {
  try {
    const s = await getSession();
    if (!s) return fail('Please log in.', 401);
    const { data, error } = await db().from('questions').select('*').order('created_at', { ascending: false }).limit(2000);
    if (error) throw error;
    return NextResponse.json({ questions: (data || []).map(({ created_at, ...q }) => { void created_at; return q; }) });
  } catch (e) {
    return serverError(e);
  }
}

export async function POST(req: NextRequest) {
  try {
    const s = await getSession();
    if (!s || s.role !== 'teacher') return fail('Only the teacher can add questions.', 403);
    const b = await req.json().catch(() => null);
    const list = Array.isArray(b?.questions) ? b.questions.slice(0, 50) : [];
    const items = list.map(validQuestion);
    if (!items.length || items.some((q: unknown) => q === null)) return fail('One or more questions are incomplete.');
    const { error } = await db().from('questions').insert(items);
    if (error) throw error;
    return NextResponse.json({ ok: true });
  } catch (e) {
    return serverError(e);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const s = await getSession();
    if (!s || s.role !== 'teacher') return fail('Only the teacher can delete questions.', 403);
    const id = req.nextUrl.searchParams.get('id') || '';
    if (!id.startsWith('custom-')) return fail('Invalid question.');
    const { error } = await db().from('questions').delete().eq('id', id);
    if (error) throw error;
    return NextResponse.json({ ok: true });
  } catch (e) {
    return serverError(e);
  }
}
