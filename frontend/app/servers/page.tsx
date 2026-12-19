'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api, del, hasRole, patch, post } from '@/lib/api';
import { Badge } from '@/components/Shell';

const EMPTY = { name: '', provider: 'OVH', region: '', cpu: 2, ram: 4, storage: 50, ip: '', status: 'running', projectId: '' };

export default function ServersPage() {
  const [servers, setServers] = useState([]);
  const [projects, setProjects] = useState([]);
  const [filters, setFilters] = useState({ search: '', status: '', provider: '', projectId: '' });
  const [form, setForm] = useState<any>(EMPTY);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [error, setError] = useState('');
  const canEdit = hasRole('ADMIN', 'DEVOPS');

  const load = () => api('/servers?' + new URLSearchParams(filters)).then(setServers);

  useEffect(() => {
    api('/projects').then(setProjects);
  }, []);

  useEffect(() => {
    load();
  }, [filters]);

  function edit(s) {
    setEditingId(s.id);
    setForm({ ...s, projectId: s.project?.id ?? '' });
  }

  function reset() {
    setEditingId(null);
    setForm(EMPTY);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    const body = {
      name: form.name, provider: form.provider, region: form.region, ip: form.ip, status: form.status,
      cpu: Number(form.cpu), ram: Number(form.ram), storage: Number(form.storage),
      projectId: form.projectId ? Number(form.projectId) : null,
    };
    try {
      if (editingId) await patch('/servers/' + editingId, body);
      else await post('/servers', body);
      reset();
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function remove(id: number) {
    if (confirm('Supprimer ce serveur ?')) {
      await del('/servers/' + id);
      load();
    }
  }

  const field = (key: string) => ({ value: form[key], onChange: (e) => setForm({ ...form, [key]: e.target.value }) });

  return (
    <>
      <h1>Serveurs</h1>

      {canEdit && (
        <div className="card">
          <h2>{editingId ? 'Modifier le serveur' : 'Nouveau serveur'}</h2>
          <form className="inline" onSubmit={submit}>
            <input placeholder="Nom" {...field('name')} required />
            <select {...field('provider')}>
              {['OVH', 'AWS', 'Azure', 'GCP', 'Scaleway', 'Autre'].map((p) => <option key={p}>{p}</option>)}
            </select>
            <input placeholder="Région" {...field('region')} required />
            <label>vCPU <input type="number" min={1} style={{ width: 70 }} {...field('cpu')} /></label>
            <label>RAM (Go) <input type="number" min={1} style={{ width: 70 }} {...field('ram')} /></label>
            <label>Stockage (Go) <input type="number" min={1} style={{ width: 80 }} {...field('storage')} /></label>
            <input placeholder="IP" {...field('ip')} required />
            <select {...field('status')}>
              <option value="running">running</option>
              <option value="stopped">stopped</option>
              <option value="maintenance">maintenance</option>
            </select>
            <select {...field('projectId')}>
              <option value="">Aucun projet</option>
              {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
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
          <select value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })}>
            <option value="">Tous les statuts</option>
            <option value="running">running</option>
            <option value="stopped">stopped</option>
            <option value="maintenance">maintenance</option>
          </select>
          <select value={filters.provider} onChange={(e) => setFilters({ ...filters, provider: e.target.value })}>
            <option value="">Tous les fournisseurs</option>
            {['OVH', 'AWS', 'Azure', 'GCP', 'Scaleway', 'Autre'].map((p) => <option key={p}>{p}</option>)}
          </select>
          <select value={filters.projectId} onChange={(e) => setFilters({ ...filters, projectId: e.target.value })}>
            <option value="">Tous les projets</option>
            {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>

        <table>
          <thead>
            <tr><th>Nom</th><th>Fournisseur</th><th>Région</th><th>CPU</th><th>RAM</th><th>Stockage</th><th>IP</th><th>Statut</th><th>Projet</th><th></th></tr>
          </thead>
          <tbody>
            {servers.map((s) => (
              <tr key={s.id}>
                <td><Link href={`/servers/${s.id}`}>{s.name}</Link></td>
                <td>{s.provider}</td>
                <td>{s.region}</td>
                <td>{s.cpu} vCPU</td>
                <td>{s.ram} Go</td>
                <td>{s.storage} Go</td>
                <td>{s.ip}</td>
                <td><Badge value={s.status} /></td>
                <td>{s.project?.name ?? '-'}</td>
                <td>
                  <div className="actions">
                    <Link href={`/servers/${s.id}`}><button className="small secondary">Monitoring</button></Link>
                    {canEdit && <button className="small" onClick={() => edit(s)}>Modifier</button>}
                    {canEdit && <button className="danger small" onClick={() => remove(s.id)}>Supprimer</button>}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
