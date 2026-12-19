'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api, del, hasRole, patch, post } from '@/lib/api';
import { Badge } from '@/components/Shell';

const EMPTY_RULE = { metricType: 'CPU', threshold: 90, severity: 'HIGH' };

// Page monitoring d'un serveur : graphique CPU/RAM, disponibilité, applications et seuils d'alerte
export default function ServerDetailPage() {
  const { id } = useParams();
  const [server, setServer] = useState<any>(null);
  const [monitoring, setMonitoring] = useState<any>(null);
  const [rule, setRule] = useState(EMPTY_RULE);
  const [editingRuleId, setEditingRuleId] = useState<number | null>(null);
  const [ruleError, setRuleError] = useState('');
  const canEdit = hasRole('ADMIN', 'DEVOPS');

  const loadServer = () => api('/servers/' + id).then(setServer);
  const loadMetrics = () => api(`/monitoring/servers/${id}?limit=30`).then(setMonitoring);

  useEffect(() => {
    loadServer();
    loadMetrics();
    const timer = setInterval(loadMetrics, 5000); // mise à jour périodique du graphique
    return () => clearInterval(timer);
  }, [id]);

  function editRule(r: any) {
    setEditingRuleId(r.id);
    setRule({ metricType: r.metricType, threshold: r.threshold, severity: r.severity });
    setRuleError('');
  }

  function resetRule() {
    setEditingRuleId(null);
    setRule(EMPTY_RULE);
    setRuleError('');
  }

  async function saveRule(e: React.FormEvent) {
    e.preventDefault();
    setRuleError('');
    try {
      const payload = { ...rule, threshold: Number(rule.threshold) };
      if (editingRuleId) await patch('/alerts/rules/' + editingRuleId, payload);
      else await post('/alerts/rules', { ...payload, serverId: Number(id) });
      resetRule();
      loadServer();
    } catch (err) {
      setRuleError(err.message);
    }
  }

  async function removeRule(ruleId: number) {
    await del('/alerts/rules/' + ruleId);
    if (editingRuleId === ruleId) resetRule();
    loadServer();
  }

  if (!server || !monitoring) return <p>Chargement...</p>;

  const chartData = monitoring.history.map((m) => ({
    time: new Date(m.timestamp).toLocaleTimeString('fr-FR'),
    cpu: m.cpuUsage,
    ram: m.ramUsage,
  }));
  const latest = monitoring.latest;

  return (
    <>
      <p><Link href="/servers">← Serveurs</Link></p>
      <h1>{server.name} <Badge value={server.status} /></h1>
      <p className="muted">
        {server.provider} · {server.region} · {server.ip} · {server.cpu} vCPU · {server.ram} Go RAM · {server.storage} Go · Projet : {server.project?.name ?? '-'}
      </p>

      <div className="grid">
        <div className="stat"><div className="value">{latest ? latest.cpuUsage + ' %' : '-'}</div><div className="label">CPU actuel</div></div>
        <div className="stat"><div className="value">{latest ? latest.ramUsage + ' %' : '-'}</div><div className="label">RAM actuelle</div></div>
        <div className="stat"><div className="value">{monitoring.availability ?? '-'} %</div><div className="label">Disponibilité (30 dernières mesures)</div></div>
        <div className="stat"><div className="value"><Badge value={latest?.isUp ? 'UP' : 'DOWN'} /></div><div className="label">État</div></div>
      </div>

      <div className="card">
        <h2>Historique CPU / RAM</h2>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="time" />
            <YAxis domain={[0, 100]} unit="%" />
            <Tooltip />
            <Legend />
            <Line type="monotone" dataKey="cpu" name="CPU %" stroke="#2563eb" dot={false} isAnimationActive={false} />
            <Line type="monotone" dataKey="ram" name="RAM %" stroke="#9333ea" dot={false} isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="grid-2">
        <div className="card">
          <h2>Applications hébergées</h2>
          <table>
            <thead><tr><th>Nom</th><th>Version</th><th>Environnement</th><th>Statut</th></tr></thead>
            <tbody>
              {server.applications.map((a) => (
                <tr key={a.id}>
                  <td>{a.name}</td>
                  <td>{a.version}</td>
                  <td>{a.environment ? <Badge value={a.environment.type} /> : '-'}</td>
                  <td><Badge value={a.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="card">
          <h2>Seuils d&apos;alerte</h2>
          <table>
            <tbody>
              {server.alertRules.map((r) => (
                <tr key={r.id}>
                  <td>{r.metricType} &gt; {r.threshold} %</td>
                  <td><Badge value={r.severity} /></td>
                  <td>
                    {canEdit && (
                      <div className="actions">
                        <button className="small" onClick={() => editRule(r)}>Modifier</button>
                        <button className="danger small" onClick={() => removeRule(r.id)}>Supprimer</button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
              {server.alertRules.length === 0 && (
                <tr><td colSpan={3} className="muted">Aucun seuil configuré</td></tr>
              )}
            </tbody>
          </table>
          {canEdit && (
            <form className="inline" onSubmit={saveRule} style={{ marginTop: 12 }}>
              <select value={rule.metricType} onChange={(e) => setRule({ ...rule, metricType: e.target.value })}>
                <option value="CPU">CPU</option>
                <option value="RAM">RAM</option>
              </select>
              <input type="number" min={1} max={100} value={rule.threshold} onChange={(e) => setRule({ ...rule, threshold: Number(e.target.value) })} />
              <select value={rule.severity} onChange={(e) => setRule({ ...rule, severity: e.target.value })}>
                {['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'].map((s) => <option key={s}>{s}</option>)}
              </select>
              <button>{editingRuleId ? 'Enregistrer' : 'Ajouter le seuil'}</button>
              {editingRuleId && <button type="button" className="secondary" onClick={resetRule}>Annuler</button>}
            </form>
          )}
          {ruleError && <div className="error">{ruleError}</div>}
        </div>
      </div>
    </>
  );
}
