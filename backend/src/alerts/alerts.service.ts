import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Alert, AlertRule, Metric, Server } from '../entities';

const VALID_METRICS = ['CPU', 'RAM'];
const VALID_SEVERITIES = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];

@Injectable()
export class AlertsService {
  constructor(
    @InjectRepository(AlertRule) private rules: Repository<AlertRule>,
    @InjectRepository(Alert) private alerts: Repository<Alert>,
  ) {}

  // ---------- Seuils (règles) ----------

  findRules(serverId?: string) {
    const where: any = serverId ? { server: { id: Number(serverId) } } : {};
    return this.rules.find({ where, relations: ['server'], order: { id: 'ASC' } });
  }

  createRule(body: { serverId?: number; metricType?: string; threshold?: number; severity?: string }) {
    if (!body?.serverId) throw new BadRequestException('serverId est obligatoire');
    this.validateRule(body, true);
    return this.rules.save({
      metricType: body.metricType,
      threshold: Number(body.threshold),
      severity: body.severity,
      server: { id: Number(body.serverId) },
    });
  }

  async updateRule(id: number, body: { metricType?: string; threshold?: number; severity?: string }) {
    const rule = await this.rules.findOneBy({ id });
    if (!rule) throw new NotFoundException('Règle introuvable');
    this.validateRule(body, false);
    if (body.metricType) rule.metricType = body.metricType;
    if (body.threshold !== undefined) rule.threshold = Number(body.threshold);
    if (body.severity) rule.severity = body.severity;
    return this.rules.save(rule);
  }

  private validateRule(body: { metricType?: string; threshold?: number; severity?: string }, isCreate: boolean) {
    if ((isCreate || body?.metricType !== undefined) && !VALID_METRICS.includes(body?.metricType ?? '')) {
      throw new BadRequestException(`metricType invalide (${VALID_METRICS.join(', ')})`);
    }
    if ((isCreate || body?.severity !== undefined) && !VALID_SEVERITIES.includes(body?.severity ?? '')) {
      throw new BadRequestException(`severity invalide (${VALID_SEVERITIES.join(', ')})`);
    }
    if (isCreate || body?.threshold !== undefined) {
      const t = Number(body?.threshold);
      if (Number.isNaN(t) || t < 1 || t > 100) {
        throw new BadRequestException('threshold doit être compris entre 1 et 100');
      }
    }
  }

  removeRule(id: number) {
    return this.rules.delete(id);
  }

  // ---------- Alertes (historique des incidents) ----------

  findAlerts(query: { status?: string; severity?: string; serverId?: string }) {
    const where: any = {};
    if (query.status) where.status = query.status;
    if (query.severity) where.severity = query.severity;
    if (query.serverId) where.rule = { server: { id: Number(query.serverId) } };
    return this.alerts.find({ where, relations: ['rule', 'rule.server'], order: { createdAt: 'DESC' }, take: 200 });
  }

  async setStatus(id: number, status: 'ACKNOWLEDGED' | 'RESOLVED') {
    const alert = await this.alerts.findOneBy({ id });
    if (!alert) throw new NotFoundException('Alerte introuvable');
    alert.status = status;
    if (status === 'RESOLVED') alert.resolvedAt = new Date();
    return this.alerts.save(alert);
  }

  // Appelé par le simulateur à chaque nouvelle mesure :
  // si une valeur dépasse un seuil => on crée une alerte (sauf si une alerte est déjà ouverte pour cette règle)
  async checkMetric(server: Server, metric: Metric) {
    const rules = await this.rules.find({ where: { server: { id: server.id } } });

    for (const rule of rules) {
      const value = rule.metricType === 'CPU' ? metric.cpuUsage : metric.ramUsage;
      if (value <= rule.threshold) continue;

      const alreadyOpen = await this.alerts.findOne({
        where: { rule: { id: rule.id }, status: In(['ACTIVE', 'ACKNOWLEDGED']) },
      });
      if (alreadyOpen) continue;

      await this.alerts.save({
        message: `${rule.metricType} à ${value.toFixed(1)} % sur ${server.name} (seuil ${rule.threshold} %)`,
        severity: rule.severity,
        status: 'ACTIVE',
        rule,
      });
    }
  }
}
