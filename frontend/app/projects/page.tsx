'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api, del, formatDate, hasRole, post } from '@/lib/api';
import { Badge } from '@/components/Shell';

const EMPTY = { name: '', description: '', teamId: '' };

export default function ProjectsPage() {
  const [projects, setProjects] = useState([]);
  const [teams, setTeams] = useState([]);
  const [filters, setFilters] = useState({ search: '', teamId: '', envType: '' });
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState('');
  const isAdmin = hasRole('ADMIN');

  const load = () => api('/projects?' + new URLSearchParams(filters)).then(setProjects);

  useEffect(() => {
    api('/teams').then(setTeams);
  }, []);

  useEffect(() => {
    load();
  }, [filters]);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    try {
      await post('/projects', { ...form, teamId: form.teamId ? Number(form.teamId) : null });
      setForm(EMPTY);
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function remove(id: number) {
    if (confirm('Supprimer ce projet ?')) {
      await del('/projects/' + id);
      load();
    }
  }

  return (
    <>
      <h1>Projets</h1>

      {isAdmin && (
        <div className="card">
          <h2>Nouveau projet</h2>
          <form className="inline" onSubmit={create}>
            <input placeholder="Nom" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            <input placeholder="Description" style={{ width: 260 }} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            <select value={form.teamId} onChange={(e) => setForm({ ...form, teamId: e.target.value })}>
              <option value="">Aucune équipe</option>
              {teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
            <button>Créer</button>
          </form>
          {error && <div className="error">{error}</div>}
        </div>
      )}

      <div className="card">
        <div className="row">
          <input placeholder="Rechercher..." value={filters.search} onChange={(e) => setFilters({ ...filters, search: e.target.value })} />
          <select value={filters.teamId} onChange={(e) => setFilters({ ...filters, teamId: e.target.value })}>
            <option value="">Toutes les équipes</option>
            {teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
          <select value={filters.envType} onChange={(e) => setFilters({ ...filters, envType: e.target.value })}>
            <option value="">Tous les environnements</option>
            <option value="dev">dev</option>
            <option value="staging">staging</option>
            <option value="prod">prod</option>
          </select>
        </div>

        <table>
          <thead>
            <tr><th>Nom</th><th>Description</th><th>Équipe</th><th>Environnements</th><th>Serveurs</th><th>Créé le</th><th></th></tr>
          </thead>
          <tbody>
            {projects.map((p) => (
              <tr key={p.id}>
                <td><Link href={`/projects/${p.id}`}>{p.name}</Link></td>
                <td>{p.description}</td>
                <td>{p.team?.name ?? '-'}</td>
                <td>{p.environments.map((e) => <Badge key={e.id} value={e.type} />)}</td>
                <td>{p.servers.length}</td>
                <td>{formatDate(p.createdAt)}</td>
                <td>{isAdmin && <button className="danger small" onClick={() => remove(p.id)}>Supprimer</button>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
