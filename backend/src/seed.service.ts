import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { DataSource } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { AlertRule, Application, Environment, Project, Role, Server, Team, User } from './entities';

// Au démarrage :
//  1. crée le compte administrateur s'il n'existe aucun admin
//  2. si SEED_DEMO=true et que la base est vide, ajoute quelques données de démonstration
@Injectable()
export class SeedService implements OnApplicationBootstrap {
  private logger = new Logger('Seed');

  constructor(private db: DataSource) {}

  async onApplicationBootstrap() {
    const users = this.db.getRepository(User);

    if (!(await users.findOneBy({ role: Role.ADMIN }))) {
      const email = process.env.ADMIN_EMAIL ?? 'admin@cloudops.local';
      await users.save({
        email,
        fullName: 'Administrateur',
        password: await bcrypt.hash(process.env.ADMIN_PASSWORD ?? 'admin123', 10),
        role: Role.ADMIN,
      });
      this.logger.log(`Compte admin créé : ${email}`);
    }

    if (process.env.SEED_DEMO !== 'false' && (await this.db.getRepository(Server).count()) === 0) {
      await this.seedDemo();
      this.logger.log('Données de démonstration ajoutées');
    }
  }

  private async seedDemo() {
    const hash = await bcrypt.hash('password123', 10);
    const users = this.db.getRepository(User);
    const devops = await users.save({ email: 'devops@cloudops.local', fullName: 'Dev Ops', password: hash, role: Role.DEVOPS });
    const viewer = await users.save({ email: 'viewer@cloudops.local', fullName: 'Lecteur', password: hash, role: Role.VIEWER });

    const team = await this.db.getRepository(Team).save({ name: 'Équipe Web', members: [devops, viewer] });

    const project = await this.db.getRepository(Project).save({
      name: 'Site e-commerce',
      description: 'Boutique en ligne principale',
      team,
    });

    const envRepo = this.db.getRepository(Environment);
    const prod = await envRepo.save({ name: 'Production', type: 'prod', project });
    const staging = await envRepo.save({ name: 'Pré-production', type: 'staging', project });
    await envRepo.save({ name: 'Développement', type: 'dev', project });

    const serverRepo = this.db.getRepository(Server);
    const web = await serverRepo.save({
      name: 'web-01', provider: 'OVH', region: 'GRA', cpu: 4, ram: 8, storage: 80, ip: '51.38.10.1', status: 'running', project,
    });
    const db = await serverRepo.save({
      name: 'db-01', provider: 'AWS', region: 'eu-west-3', cpu: 8, ram: 32, storage: 500, ip: '13.37.20.2', status: 'running', project,
    });
    await serverRepo.save({
      name: 'test-01', provider: 'OVH', region: 'SBG', cpu: 2, ram: 4, storage: 40, ip: '51.38.10.9', status: 'stopped', project,
    });

    const appRepo = this.db.getRepository(Application);
    await appRepo.save({ name: 'frontend-shop', version: '2.3.1', status: 'running', server: web, environment: prod });
    await appRepo.save({ name: 'api-shop', version: '1.8.0', status: 'running', server: web, environment: staging });
    await appRepo.save({ name: 'postgresql', version: '16', status: 'running', server: db, environment: prod });

    const ruleRepo = this.db.getRepository(AlertRule);
    await ruleRepo.save({ metricType: 'CPU', threshold: 90, severity: 'HIGH', server: web });
    await ruleRepo.save({ metricType: 'RAM', threshold: 85, severity: 'MEDIUM', server: db });
  }
}
