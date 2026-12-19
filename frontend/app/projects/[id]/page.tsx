'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { api, del, hasRole, patch, post } from '@/lib/api';
import { Badge } from '@/components/Shell';

export default function ProjectDetailPage() {
  const { id } = useParams();
  const [project, setProject] = useState<any>(null);
  const [teams, setTeams] = useState([]);
  const [form, setForm] = useState({ name: '', description: '', teamId: '' });
  const [env, setEnv] = useState({ name: '', type: 'dev' });
  const [editingEnvId, setEditingEnvId] = useState<number | null>(null);
  const [message, setMessage] = useState('');
  const [envError, setEnvError] = useState('');
  const isAdmin = hasRole('ADMIN');

  async function load() {
    const p = await api('/projects/' + id);
    setProject(p);
    setForm({ name: p.name, description: p.description, teamId: p.team?.id ?? '' });
  }

  useEffect(() => {
    load();
    api('/teams').then(setTeams);
  }, [id]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    await patch('/projects/' + id, { ...form, teamId: form.teamId ? Number(form.teamId) : null });
    setMessage('Projet enregistré');
    load();
  }

  function editEnv(e: any) {
    setEditingEnvId(e.id);
    setEnv({ name: e.name, type: e.type });
    setEnvError('');
  }

  function resetEnv() {
    setEditingEnvId(null);
    setEnv({ name: '', type: 'dev' });
    setEnvError('');
  }

  async function saveEnv(e: React.FormEvent) {
    e.preventDefault();
    setEnvError('');
    try {
      if (editingEnvId) await patch('/environments/' + editingEnvId, env);
      else await post('/environments', { ...env, projectId: Number(id) });
      resetEnv();
      load();
    } catch (err) {
      setEnvError(err.message);
    }
  }

  async function removeEnv(envId: number) {
    await del('/environments/' + envId);
    if (editingEnvId === envId) resetEnv();
    load();
  }

  if (!project) return <p>Chargement...</p>;

  return (
    <>
      <p><Link href="/projects">← Projets</Link></p>
      <h1>{project.name}</h1>

      <div className="grid-2">
        <div className="card">
          <h2>Informations</h2>
          {isAdmin ? (
            <form onSubmit={save} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
              <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              <label>
                Équipe affectée :{' '}
                <select value={form.teamId} onChange={(e) => setForm({ ...form, teamId: e.target.value })}>
                  <option value="">Aucune</option>
                  {teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
              </label>
              <button>Enregistrer</button>
              {message && <span className="muted">{message}</span>}
            </form>
          ) : (
            <>
              <p>{project.description}</p>
              <p>Équipe : {project.team?.name ?? '-'}</p>
            </>
          )}
          {project.team && (
            <p className="muted">Membres : {project.team.members.map((m) => m.fullName).join(', ') || '-'}</p>
          )}
        </div>

        <div className="card">
          <h2>Environnements</h2>
          <table>
            <tbody>
              {project.environments.map((e) => (
                <tr key={e.id}>
                  <td>{e.name}</td>
                  <td><Badge value={e.type} /></td>
                  <td>
                    {isAdmin && (
                      <div className="actions">
                        <button className="small" onClick={() => editEnv(e)}>Modifier</button>
                        <button className="danger small" onClick={() => removeEnv(e.id)}>Supprimer</button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
              {project.environments.length === 0 && (
                <tr><td colSpan={3} className="muted">Aucun environnement</td></tr>
              )}
            </tbody>
          </table>
          {isAdmin && (
            <form className="inline" onSubmit={saveEnv} style={{ marginTop: 12 }}>
              <input placeholder="Nom (ex: Production)" value={env.name} onChange={(e) => setEnv({ ...env, name: e.target.value })} required />
              <select value={env.type} onChange={(e) => setEnv({ ...env, type: e.target.value })}>
                <option value="dev">dev</option>
                <option value="staging">staging</option>
                <option value="prod">prod</option>
              </select>
              <button>{editingEnvId ? 'Enregistrer' : 'Ajouter'}</button>
              {editingEnvId && <button type="button" className="secondary" onClick={resetEnv}>Annuler</button>}
            </form>
          )}
          {envError && <div className="error">{envError}</div>}
        </div>
      </div>

      <div className="card">
        <h2>Serveurs du projet</h2>
        <table>
          <thead><tr><th>Nom</th><th>Fournisseur</th><th>IP</th><th>Statut</th></tr></thead>
          <tbody>
            {project.servers.map((s) => (
              <tr key={s.id}>
                <td><Link href={`/servers/${s.id}`}>{s.name}</Link></td>
                <td>{s.provider}</td>
                <td>{s.ip}</td>
                <td><Badge value={s.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
