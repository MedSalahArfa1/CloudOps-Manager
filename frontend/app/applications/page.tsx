'use client';

import { useEffect, useState } from 'react';
import { api, del, hasRole, patch, post } from '@/lib/api';
import { Badge } from '@/components/Shell';

const EMPTY = { name: '', version: '', status: 'running', serverId: '', environmentId: '' };

export default function ApplicationsPage() {
  const [apps, setApps] = useState([]);
  const [servers, setServers] = useState([]);
  const [environments, setEnvironments] = useState([]);
  const [filters, setFilters] = useState({ search: '', serverId: '', status: '', envType: '' });
  const [form, setForm] = useState<any>(EMPTY);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [error, setError] = useState('');
  const canEdit = hasRole('ADMIN', 'DEVOPS');

  const load = () => api('/applications?' + new URLSearchParams(filters)).then(setApps);

  useEffect(() => {
    api('/servers').then(setServers);
    api('/environments').then(setEnvironments);
  }, []);

  useEffect(() => {
    load();
  }, [filters]);

  function edit(a) {
    setEditingId(a.id);
    setForm({ name: a.name, version: a.version, status: a.status, serverId: a.server?.id ?? '', environmentId: a.environment?.id ?? '' });
  }

  function reset() {
    setEditingId(null);
    setForm(EMPTY);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    const body = {
      ...form,
      serverId: Number(form.serverId),
      environmentId: form.environmentId ? Number(form.environmentId) : null,
    };
    try {
      if (editingId) await patch('/applications/' + editingId, body);
      else await post('/applications', body);
      reset();
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function remove(id: number) {
    if (confirm('Supprimer cette application ?')) {
      await del('/applications/' + id);
      load();
    }
  }

  const field = (key: string) => ({ value: form[key], onChange: (e) => setForm({ ...form, [key]: e.target.value }) });

  const selectedServer = servers.find((s) => String(s.id) === String(form.serverId));
  const availableEnvironments = selectedServer?.project?.id
    ? environments.filter((e) => e.project?.id === selectedServer.project.id)
    : environments;

  function onServerChange(serverId: string) {
    const srv = servers.find((s) => String(s.id) === serverId);
    const keepEnv = !srv?.project?.id || environments.some((e) => String(e.id) === String(form.environmentId) && e.project?.id === srv.project.id);
    setForm({ ...form, serverId, environmentId: keepEnv ? form.environmentId : '' });
  }

  return (
    <>
      <h1>Applications</h1>

      {canEdit && (
        <div className="card">
          <h2>{editingId ? 'Modifier l’application' : 'Nouvelle application'}</h2>
          <form className="inline" onSubmit={submit}>
            <input placeholder="Nom" {...field('name')} required />
            <input placeholder="Version" {...field('version')} required />
            <select {...field('status')}>
              <option value="running">running</option>
              <option value="stopped">stopped</option>
              <option value="error">error</option>
            </select>
            <select value={form.serverId} onChange={(e) => onServerChange(e.target.value)} required>
              <option value="">Serveur...</option>
              {servers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            <select {...field('environmentId')}>
              <option value="">Environnement...</option>
              {availableEnvironments.map((e) => (
                <option key={e.id} value={e.id}>{e.project?.name} / {e.name} ({e.type})</option>
              ))}
            </select>
            <button>{editingId ? 'Enregistrer' : 'Créer'}</button>
            {editingId && <button type="button" className="secondary" onClick={reset}>Annuler</button>}
          </form>
          {error && <div className="error">{error}</div>}
        </div>
      )}

      <div className="card">
        <div className="row">
          <input placeholder="Rechercher..." value={filters.search} onChange={(e) => setFilters({ ...filters, search: e.target.value })} />
          <select value={filters.serverId} onChange={(e) => setFilters({ ...filters, serverId: e.target.value })}>
            <option value="">Tous les serveurs</option>
            {servers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          <select value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })}>
            <option value="">Tous les statuts</option>
            <option value="running">running</option>
            <option value="stopped">stopped</option>
            <option value="error">error</option>
          </select>
          <select value={filters.envType} onChange={(e) => setFilters({ ...filters, envType: e.target.value })}>
            <option value="">Tous les environnements</option>
            <option value="dev">dev</option>
            <option value="staging">staging</option>
            <option value="prod">prod</option>
          </select>
        </div>

        <table>
          <thead><tr><th>Nom</th><th>Version</th><th>Serveur</th><th>Environnement</th><th>Statut</th><th></th></tr></thead>
          <tbody>
            {apps.map((a) => (
              <tr key={a.id}>
                <td>{a.name}</td>
                <td>{a.version}</td>
                <td>{a.server?.name}</td>
                <td>{a.environment ? <>{a.environment.project?.name} / {a.environment.name} <Badge value={a.environment.type} /></> : '-'}</td>
                <td><Badge value={a.status} /></td>
                <td>
                  {canEdit && (
                    <div className="actions">
                      <button className="small" onClick={() => edit(a)}>Modifier</button>
                      <button className="danger small" onClick={() => remove(a.id)}>Supprimer</button>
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
