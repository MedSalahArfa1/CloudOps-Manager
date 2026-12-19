'use client';

import { useEffect, useState } from 'react';
import { api, getUser, patch } from '@/lib/api';
import { Badge } from '@/components/Shell';

export default function ProfilePage() {
  const [profile, setProfile] = useState<any>(null);
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    api('/auth/me').then((p) => {
      setProfile(p);
      setFullName(p.fullName);
    });
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const updated = await patch('/auth/me', password ? { fullName, password } : { fullName });
    setProfile(updated);
    setPassword('');
    // met à jour le nom affiché dans le menu
    localStorage.setItem('user', JSON.stringify({ ...getUser(), fullName: updated.fullName }));
    setMessage('Profil mis à jour');
  }

  if (!profile) return <p>Chargement...</p>;

  return (
    <>
      <h1>Mon profil</h1>
      <div className="card" style={{ maxWidth: 480 }}>
        <p>Email : <b>{profile.email}</b></p>
        <p>Rôle : <Badge value={profile.role} /></p>
        <p>Équipes : {profile.teams.map((t) => t.name).join(', ') || '-'}</p>

        <form onSubmit={save} style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 16 }}>
          <label>Nom complet</label>
          <input value={fullName} onChange={(e) => setFullName(e.target.value)} required />
          <label>Nouveau mot de passe (laisser vide pour ne pas changer)</label>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
          <button>Enregistrer</button>
          {message && <span className="muted">{message}</span>}
        </form>
      </div>
    </>
  );
}
