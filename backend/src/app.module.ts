import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ScheduleModule } from '@nestjs/schedule';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ENTITIES } from './entities';
import { AuthGuard } from './auth/auth.guard';
import { RolesGuard } from './auth/roles.guard';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { TeamsModule } from './teams/teams.module';
import { ProjectsModule } from './projects/projects.module';
import { ServersModule } from './servers/servers.module';
import { ApplicationsModule } from './applications/applications.module';
import { AlertsModule } from './alerts/alerts.module';
import { MonitoringModule } from './monitoring/monitoring.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { SeedService } from './seed.service';

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: process.env.DB_HOST ?? 'localhost',
      port: Number(process.env.DB_PORT ?? 5432),
      username: process.env.DB_USER ?? 'cloudops',
      password: process.env.DB_PASSWORD ?? 'cloudops',
      database: process.env.DB_NAME ?? 'cloudops',
      entities: ENTITIES,
      synchronize: true, // crée / met à jour les tables automatiquement (suffisant pour un mini-projet)
    }),
    ScheduleModule.forRoot(), // nécessaire pour le job @Interval du simulateur
    AuthModule,
    UsersModule,
    TeamsModule,
    ProjectsModule,
    ServersModule,
    ApplicationsModule,
    AlertsModule,
    MonitoringModule,
    DashboardModule,
  ],
  providers: [
    // Toutes les routes sont protégées par JWT puis par rôle (sauf @Public)
    { provide: APP_GUARD, useClass: AuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
    SeedService,
  ],
})
export class AppModule {}
