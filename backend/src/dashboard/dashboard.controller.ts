import { Controller, Get, Query } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Alert, Application, Project, Server } from '../entities';
import { MonitoringService } from '../monitoring/monitoring.service';

// Vue globale : compteurs, indicateurs et données pour les graphiques
// Filtres optionnels : ?projectId=1&status=running&provider=OVH
@Controller('dashboard')
export class DashboardController {
  constructor(
    @InjectRepository(Server) private servers: Repository<Server>,
    @InjectRepository(Project) private projects: Repository<Project>,
    @InjectRepository(Application) private applications: Repository<Application>,
    @InjectRepository(Alert) private alerts: Repository<Alert>,
    private monitoring: MonitoringService,
  ) {}

  @Get()
  async overview(
    @Query('projectId') projectId?: string,
    @Query('status') status?: string,
    @Query('provider') provider?: string,
  ) {
    const where: any = {};
    if (projectId) where.project = { id: Number(projectId) };
    if (status) where.status = status;
    if (provider) where.provider = provider;

    const servers = await this.servers.find({ where });
    const serverIds = servers.map((s) => s.id);

    const applications = serverIds.length
      ? await this.applications.count({ where: { server: { id: In(serverIds) } } })
      : 0;

    const openAlerts = serverIds.length
      ? await this.alerts.find({
          where: { status: In(['ACTIVE', 'ACKNOWLEDGED']), rule: { server: { id: In(serverIds) } } },
        })
      : [];

    const recentAlerts = serverIds.length
      ? await this.alerts.find({
          where: { rule: { server: { id: In(serverIds) } } },
          relations: ['rule', 'rule.server'],
          order: { createdAt: 'DESC' },
          take: 5,
        })
      : [];

    const countBy = (list: any[], key: string, values: string[]) =>
      values.map((v) => ({ name: v, value: list.filter((x) => x[key] === v).length }));

    return {
      counters: {
        projects: projectId ? 1 : await this.projects.count(),
        servers: servers.length,
        runningServers: servers.filter((s) => s.status === 'running').length,
        applications,
        activeAlerts: openAlerts.filter((a) => a.status === 'ACTIVE').length,
      },
      serversByStatus: countBy(servers, 'status', ['running', 'stopped', 'maintenance']),
      alertsBySeverity: countBy(openAlerts, 'severity', ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']),
      usageByServer: await this.monitoring.getLatestPerServer(servers),
      recentAlerts,
    };
  }
}
