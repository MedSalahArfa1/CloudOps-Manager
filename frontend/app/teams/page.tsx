'use client';

import { useEffect, useState } from 'react';
import { api, del, hasRole, patch, post } from '@/lib/api';

export default function TeamsPage() {
  const [teams, setTeams] = useState([]);
  const [users, setUsers] = useState([]);
  const [name, setName] = useState('');
  const [memberIds, setMemberIds] = useState<number[]>([]);
  const [editingId, setEditingId] = useState<number | null>(null);
  const isAdmin = hasRole('ADMIN');

  const load = () => api('/teams').then(setTeams);

  useEffect(() => {
    load();
    if (isAdmin) api('/users').then(setUsers); // la liste des utilisateurs est réservée à l'admin
  }, []);

  function toggleMember(id: number) {
    setMemberIds(memberIds.includes(id) ? memberIds.filter((m) => m !== id) : [...memberIds, id]);
  }

  function edit(team) {
    setEditingId(team.id);
    setName(team.name);
    setMemberIds(team.members.map((m) => m.id));
  }

  function reset() {
    setEditingId(null);
    setName('');
    setMemberIds([]);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (editingId) await patch('/teams/' + editingId, { name, memberIds });
    else await post('/teams', { name, memberIds });
    reset();
    load();
  }

  async function remove(id: number) {
    if (confirm('Supprimer cette équipe ?')) {
      await del('/teams/' + id);
      load();
    }
  }

  return (
    <>
      <h1>Équipes</h1>

      {isAdmin && (
        <div className="card">
          <h2>{editingId ? 'Modifier l’équipe' : 'Nouvelle équipe'}</h2>
          <form onSubmit={submit}>
            <div className="row">
              <input placeholder="Nom de l'équipe" value={name} onChange={(e) => setName(e.target.value)} required />
              <button>{editingId ? 'Enregistrer' : 'Créer'}</button>
              {editingId && <button type="button" className="secondary" onClick={reset}>Annuler</button>}
            </div>
            <div className="row">
              <span className="muted">Membres :</span>
              {users.map((u) => (
                <label key={u.id}>
                  <input type="checkbox" checked={memberIds.includes(u.id)} onChange={() => toggleMember(u.id)} /> {u.fullName}
                </label>
              ))}
            </div>
          </form>
        </div>
      )}

      <div className="card">
        <table>
          <thead><tr><th>Équipe</th><th>Membres</th><th>Projets gérés</th><th></th></tr></thead>
          <tbody>
            {teams.map((t) => (
              <tr key={t.id}>
                <td>{t.name}</td>
                <td>{t.members.map((m) => m.fullName).join(', ') || '-'}</td>
                <td>{t.projects.map((p) => p.name).join(', ') || '-'}</td>
                <td>
                  {isAdmin && (
                    <div className="actions">
                      <button className="small" onClick={() => edit(t)}>Modifier</button>
                      <button className="danger small" onClick={() => remove(t.id)}>Supprimer</button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
