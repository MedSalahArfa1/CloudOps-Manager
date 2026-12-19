import { Injectable, Logger, OnApplicationBootstrap, OnModuleDestroy } from '@nestjs/common';
import { Interval } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Metric, Server } from '../entities';
import { AlertsService } from '../alerts/alerts.service';

const INTERVAL_MS = Number(process.env.METRICS_INTERVAL_MS) || 10000;
const random = (min: number, max: number) => Math.round((min + Math.random() * (max - min)) * 10) / 10;

@Injectable()
export class MonitoringService implements OnApplicationBootstrap, OnModuleDestroy {
  private logger = new Logger('Simulateur');
  private initialTimer?: ReturnType<typeof setTimeout>;

  constructor(
    @InjectRepository(Metric) private metrics: Repository<Metric>,
    @InjectRepository(Server) private servers: Repository<Server>,
    private alerts: AlertsService,
  ) {}

  // Génère une première série de mesures peu après le démarrage (après le seed)
  onApplicationBootstrap() {
    this.initialTimer = setTimeout(async () => {
      if ((await this.metrics.count()) === 0) {
        await this.generateMetrics();
      }
    }, 1500);
  }

  onModuleDestroy() {
    if (this.initialTimer) clearTimeout(this.initialTimer);
  }

  // Job NestJS : génère des fausses mesures CPU/RAM pour chaque serveur toutes les X secondes
  @Interval(INTERVAL_MS)
  async generateMetrics() {
    const servers = await this.servers.find();
    for (const server of servers) {
      // Un serveur "running" est disponible à 95 %, un serveur arrêté est toujours DOWN
      const isUp = server.status === 'running' && Math.random() > 0.05;
      const metric = await this.metrics.save({
        server,
        isUp,
        cpuUsage: isUp ? random(5, 100) : 0,
        ramUsage: isUp ? random(20, 95) : 0,
      });
      await this.alerts.checkMetric(server, metric);
    }
    this.logger.log(`${servers.length} mesure(s) générée(s)`);
  }

  // Historique d'un serveur + disponibilité (% de mesures "UP")
  async getServerMetrics(serverId: number, limit = 30) {
    const last = await this.metrics.find({
      where: { server: { id: serverId } },
      order: { timestamp: 'DESC' },
      take: limit,
    });
    const history = last.reverse(); // ordre chronologique pour le graphique
    const upCount = history.filter((m) => m.isUp).length;
    return {
      history,
      latest: history[history.length - 1] ?? null,
      availability: history.length ? Math.round((upCount / history.length) * 1000) / 10 : null,
    };
  }

  // Dernière mesure de chaque serveur (utilisée par le dashboard)
  async getLatestPerServer(servers: Server[]) {
    const result = [];
    for (const server of servers) {
      const latest = await this.metrics.findOne({
        where: { server: { id: server.id } },
        order: { timestamp: 'DESC' },
      });
      result.push({
        server: server.name,
        cpu: latest?.cpuUsage ?? 0,
        ram: latest?.ramUsage ?? 0,
        isUp: latest?.isUp ?? false,
      });
    }
    return result;
  }
}
