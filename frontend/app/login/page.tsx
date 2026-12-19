'use client';

import Link from 'next/link';
import { useState } from 'react';
import { post, saveSession } from '@/lib/api';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    try {
      saveSession(await post('/auth/login', { email, password }));
      window.location.href = '/';
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="auth-page">
      <form onSubmit={submit}>
        <h1>☁ CloudOps Manager</h1>
        <input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <input type="password" placeholder="Mot de passe" value={password} onChange={(e) => setPassword(e.target.value)} required />
        {error && <div className="error">{error}</div>}
        <button>Se connecter</button>
        <span className="muted">
          Pas de compte ? <Link href="/register">S&apos;inscrire</Link>
        </span>
      </form>
    </div>
  );
}
