'use client';

import { useEffect, useState } from 'react';
import { api, del, getUser, patch, post } from '@/lib/api';

const EMPTY = { fullName: '', email: '', password: '', role: 'VIEWER' };

// Gestion des utilisateurs et des rôles (Admin uniquement, protégé aussi côté API)
export default function UsersPage() {
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState('');
  const me = getUser();

  const load = () => api('/users').then(setUsers).catch((err) => setError(err.message));

  useEffect(() => {
    if (me?.role === 'ADMIN') load();
  }, []);

  if (me?.role !== 'ADMIN') return null;

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    try {
      await post('/users', form);
      setForm(EMPTY);
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function changeRole(id: number, role: string) {
    await patch('/users/' + id, { role });
    load();
  }

  async function remove(id: number) {
    if (confirm('Supprimer cet utilisateur ?')) {
      await del('/users/' + id);
      load();
    }
  }

  return (
    <>
      <h1>Utilisateurs et rôles</h1>

      <div className="card">
        <h2>Nouvel utilisateur</h2>
        <form className="inline" onSubmit={create}>
          <input placeholder="Nom complet" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} required />
          <input type="email" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
          <input type="password" placeholder="Mot de passe" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
          <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
            <option value="ADMIN">ADMIN</option>
            <option value="DEVOPS">DEVOPS</option>
            <option value="VIEWER">VIEWER</option>
          </select>
          <button>Créer</button>
        </form>
        {error && <div className="error">{error}</div>}
      </div>

      <div className="card">
        <table>
          <thead><tr><th>Nom</th><th>Email</th><th>Rôle</th><th>Équipes</th><th></th></tr></thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td>{u.fullName}</td>
                <td>{u.email}</td>
                <td>
                  <select value={u.role} disabled={u.id === me?.id} onChange={(e) => changeRole(u.id, e.target.value)}>
                    <option value="ADMIN">ADMIN</option>
                    <option value="DEVOPS">DEVOPS</option>
                    <option value="VIEWER">VIEWER</option>
                  </select>
                </td>
                <td>{u.teams.map((t) => t.name).join(', ') || '-'}</td>
                <td>{u.id !== me?.id && <button className="danger small" onClick={() => remove(u.id)}>Supprimer</button>}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="muted">Les changements de rôle prennent effet immédiatement.</p>
      </div>
    </>
  );
}
