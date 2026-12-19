'use client';

import { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api, formatDate } from '@/lib/api';
import { Badge } from '@/components/Shell';

const STATUS_COLORS = { running: '#16a34a', stopped: '#dc2626', maintenance: '#f59e0b' };
const SEVERITY_COLORS = { LOW: '#16a34a', MEDIUM: '#f59e0b', HIGH: '#ea580c', CRITICAL: '#dc2626' };

export default function DashboardPage() {
  const [data, setData] = useState<any>(null);
  const [projects, setProjects] = useState([]);
  const [filters, setFilters] = useState({ projectId: '', status: '', provider: '' });

  useEffect(() => {
    api('/projects').then(setProjects);
  }, []);

  // Chargement + rafraîchissement automatique toutes les 10 s
  useEffect(() => {
    const query = new URLSearchParams(filters).toString();
    const load = () => api('/dashboard?' + query).then(setData);
    load();
    const timer = setInterval(load, 10000);
    return () => clearInterval(timer);
  }, [filters]);

  if (!data) return <p>Chargement...</p>;
  const c = data.counters;
  const statusPie = data.serversByStatus.filter((d) => d.value > 0);
  const severityPie = data.alertsBySeverity.filter((d) => d.value > 0);

  return (
    <>
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <h1>Dashboard</h1>
        <div className="row" style={{ marginBottom: 0 }}>
          <select value={filters.projectId} onChange={(e) => setFilters({ ...filters, projectId: e.target.value })}>
            <option value="">Tous les projets</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
          <select value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })}>
            <option value="">Tous les statuts</option>
            <option value="running">running</option>
            <option value="stopped">stopped</option>
            <option value="maintenance">maintenance</option>
          </select>
          <select value={filters.provider} onChange={(e) => setFilters({ ...filters, provider: e.target.value })}>
            <option value="">Tous les fournisseurs</option>
            {['OVH', 'AWS', 'Azure', 'GCP', 'Scaleway', 'Autre'].map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid">
        <Stat label="Projets" value={c.projects} />
        <Stat label="Serveurs" value={c.servers} />
        <Stat label="Serveurs actifs" value={c.runningServers} />
        <Stat label="Applications" value={c.applications} />
        <Stat label="Alertes actives" value={c.activeAlerts} color={c.activeAlerts ? '#dc2626' : undefined} />
      </div>

      <div className="card">
        <h2>Utilisation CPU / RAM (dernière mesure)</h2>
        {data.usageByServer.length > 0 ? (
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={data.usageByServer}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="server" />
              <YAxis domain={[0, 100]} unit="%" />
              <Tooltip />
              <Legend />
              <Bar dataKey="cpu" name="CPU %" fill="#2563eb" />
              <Bar dataKey="ram" name="RAM %" fill="#9333ea" />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <p className="muted">Aucun serveur correspondant aux filtres.</p>
        )}
      </div>

      <div className="grid-2">
        <div className="card">
          <h2>Serveurs par statut</h2>
          {statusPie.length > 0 ? (
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie data={statusPie} dataKey="value" nameKey="name" outerRadius={80} label>
                  {statusPie.map((d) => (
                    <Cell key={d.name} fill={STATUS_COLORS[d.name]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <p className="muted">Aucun serveur.</p>
          )}
        </div>

        <div className="card">
          <h2>Alertes ouvertes par gravité</h2>
          {severityPie.length > 0 ? (
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie data={severityPie} dataKey="value" nameKey="name" outerRadius={80} label>
                  {severityPie.map((d) => (
                    <Cell key={d.name} fill={SEVERITY_COLORS[d.name]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <p className="muted">Aucune alerte ouverte.</p>
          )}
        </div>
      </div>

      <div className="card">
        <h2>Dernières alertes</h2>
        <table>
          <thead>
            <tr><th>Date</th><th>Message</th><th>Gravité</th><th>Statut</th></tr>
          </thead>
          <tbody>
            {data.recentAlerts.map((a) => (
              <tr key={a.id}>
                <td>{formatDate(a.createdAt)}</td>
                <td>{a.message}</td>
                <td><Badge value={a.severity} /></td>
                <td><Badge value={a.status} /></td>
              </tr>
            ))}
            {data.recentAlerts.length === 0 && <tr><td colSpan={4} className="muted">Aucune alerte</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}

function Stat({ label, value, color }: { label: string; value: number; color?: string }) {
  return (
    <div className="stat">
      <div className="value" style={{ color }}>{value}</div>
      <div className="label">{label}</div>
    </div>
  );
}
