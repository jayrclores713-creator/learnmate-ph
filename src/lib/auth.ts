import { cookies } from 'next/headers';
import { SignJWT, jwtVerify } from 'jose';
import { createHash, timingSafeEqual } from 'crypto';
import type { SessionUser } from './types';

const COOKIE = 'lm_session';

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 16) throw new Error('SESSION_SECRET missing or too short');
  return new TextEncoder().encode(s);
}

export const cleanUsername = (u: string) => u.toLowerCase().replace(/\s+/g, '');
export const teacherUsername = () => cleanUsername(process.env.TEACHER_USERNAME || 'annamae');
export const teacherName = () => process.env.TEACHER_NAME || 'Anna Mae';

export function safeEqual(a: string, b: string) {
  const ha = createHash('sha256').update(a).digest();
  const hb = createHash('sha256').update(b).digest();
  return timingSafeEqual(ha, hb);
}

export async function createSession(user: SessionUser) {
  const token = await new SignJWT({ ...user })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(secret());
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearSession() {
  (await cookies()).delete(COOKIE);
}

export async function getSession(): Promise<SessionUser | null> {
  try {
    const token = (await cookies()).get(COOKIE)?.value;
    if (!token) return null;
    const { payload } = await jwtVerify(token, secret());
    return {
      id: String(payload.id),
      role: payload.role === 'teacher' ? 'teacher' : 'student',
      name: String(payload.name),
      grade: payload.grade === 2 || payload.grade === 5 ? payload.grade : null,
      username: String(payload.username),
    };
  } catch {
    return null;
  }
}
