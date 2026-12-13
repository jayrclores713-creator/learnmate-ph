import { NextResponse } from 'next/server';

export function fail(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export function serverError(e: unknown) {
  console.error(e);
  const msg = e instanceof Error ? e.message : '';
  if (msg.includes('not configured') || msg.includes('SESSION_SECRET')) {
    return fail('The server is not fully set up yet (database or session secret missing).', 500);
  }
  return fail('Something went wrong on the server. Please try again.', 500);
}
