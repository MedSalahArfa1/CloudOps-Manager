'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api, formatDate, hasRole, patch } from '@/lib/api';
import { Badge } from '@/components/Shell';

// Historique des incidents + acquittement / résolution
export default function AlertsPage() {
  const [alerts, setAlerts] = useState([]);
  const [servers, setServers] = useState([]);
  const [filters, setFilters] = useState({ status: '', severity: '', serverId: '' });
  const canEdit = hasRole('ADMIN', 'DEVOPS');

  const load = () => api('/alerts?' + new URLSearchParams(filters)).then(setAlerts);

  useEffect(() => {
    api('/servers').then(setServers);
  }, []);

  useEffect(() => {
    load();
    const timer = setInterval(load, 10000);
    return () => clearInterval(timer);
  }, [filters]);

  async function setStatus(id: number, action: 'acknowledge' | 'resolve') {
    await patch(`/alerts/${id}/${action}`, {});
    load();
  }

  return (
    <>
      <h1>Alertes</h1>
      <p className="muted">Les seuils se configurent sur la page de chaque serveur (Serveurs → Monitoring).</p>

      <div className="card">
        <div className="row">
          <select value={filters.serverId} onChange={(e) => setFilters({ ...filters, serverId: e.target.value })}>
            <option value="">Tous les serveurs</option>
            {servers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          <select value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })}>
            <option value="">Tous les statuts</option>
            <option value="ACTIVE">ACTIVE</option>
            <option value="ACKNOWLEDGED">ACKNOWLEDGED</option>
            <option value="RESOLVED">RESOLVED</option>
          </select>
          <select value={filters.severity} onChange={(e) => setFilters({ ...filters, severity: e.target.value })}>
            <option value="">Toutes les gravités</option>
            {['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'].map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>

        <table>
          <thead><tr><th>Date</th><th>Serveur</th><th>Message</th><th>Gravité</th><th>Statut</th><th>Résolue le</th><th></th></tr></thead>
          <tbody>
            {alerts.map((a) => (
              <tr key={a.id}>
                <td>{formatDate(a.createdAt)}</td>
                <td><Link href={`/servers/${a.rule?.server?.id}`}>{a.rule?.server?.name}</Link></td>
                <td>{a.message}</td>
                <td><Badge value={a.severity} /></td>
                <td><Badge value={a.status} /></td>
                <td>{a.resolvedAt ? formatDate(a.resolvedAt) : '-'}</td>
                <td>
                  {canEdit && a.status !== 'RESOLVED' && (
                    <div className="actions">
                      {a.status === 'ACTIVE' && <button className="small secondary" onClick={() => setStatus(a.id, 'acknowledge')}>Acquitter</button>}
                      <button className="small" onClick={() => setStatus(a.id, 'resolve')}>Résoudre</button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
            {alerts.length === 0 && <tr><td colSpan={7} className="muted">Aucune alerte</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
