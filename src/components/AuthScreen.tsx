'use client';

import { useState } from 'react';
import type { SessionUser } from '@/lib/types';

export default function AuthScreen({ onAuthed }: { onAuthed: (u: SessionUser) => void }) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [form, setForm] = useState({ username: '', password: '', fullName: '', grade: 2 });
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await fetch(`/api/auth/${mode}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Something went wrong.');
      onAuthed(data.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={submit}>
        <div className="auth-logo">📚</div>
        <h1>LearnMate PH</h1>
        <p className="auth-sub">{mode === 'login' ? 'Welcome back! Log in to continue.' : 'Create your student account.'}</p>

        <div className="auth-tabs">
          <button type="button" className={mode === 'login' ? 'active' : ''} onClick={() => { setMode('login'); setError(''); }}>Log in</button>
          <button type="button" className={mode === 'register' ? 'active' : ''} onClick={() => { setMode('register'); setError(''); }}>Sign up (student)</button>
        </div>

        {mode === 'register' && (
          <>
            <label>Your name
              <input value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} placeholder="e.g. Juan Dela Cruz" autoComplete="name" required />
            </label>
            <label>Grade
              <select value={form.grade} onChange={(e) => setForm({ ...form, grade: Number(e.target.value) })}>
                <option value={2}>Grade 2</option>
                <option value={5}>Grade 5</option>
              </select>
            </label>
          </>
        )}

        <label>Username
          <input value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} placeholder={mode === 'register' ? 'letters and numbers, e.g. juan2025' : 'Your username'} autoComplete="username" autoCapitalize="none" required />
        </label>
        <label>Password
          <input type={show ? 'text' : 'password'} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder={mode === 'register' ? 'At least 6 characters' : 'Your password'} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} required />
        </label>
        <label className="auth-show"><input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} /> Show password</label>

        {error && <p className="auth-error">{error}</p>}

        <button className="primary-button auth-submit" disabled={busy}>
          {busy ? 'Please wait...' : mode === 'login' ? 'Log in' : 'Create my account'}
        </button>
        <p className="auth-foot">Teachers: log in with the teacher account you were given.</p>
      </form>
    </div>
  );
}
