import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Alert, Application, Project, Server } from '../entities';
import { MonitoringModule } from '../monitoring/monitoring.module';
import { DashboardController } from './dashboard.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Server, Project, Application, Alert]), MonitoringModule],
  controllers: [DashboardController],
})
export class DashboardModule {}
