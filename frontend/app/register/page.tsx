'use client';

import Link from 'next/link';
import { useState } from 'react';
import { post, saveSession } from '@/lib/api';

export default function RegisterPage() {
  const [form, setForm] = useState({ fullName: '', email: '', password: '' });
  const [error, setError] = useState('');

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    try {
      saveSession(await post('/auth/register', form));
      window.location.href = '/';
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="auth-page">
      <form onSubmit={submit}>
        <h1>Créer un compte</h1>
        <input placeholder="Nom complet" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} required />
        <input type="email" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
        <input type="password" placeholder="Mot de passe" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
        {error && <div className="error">{error}</div>}
        <button>S&apos;inscrire</button>
        <span className="muted">
          Le compte est créé avec le rôle Viewer. <Link href="/login">Se connecter</Link>
        </span>
      </form>
    </div>
  );
}
