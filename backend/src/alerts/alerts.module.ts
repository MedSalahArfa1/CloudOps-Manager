import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Alert, AlertRule } from '../entities';
import { AlertsController } from './alerts.controller';
import { AlertsService } from './alerts.service';

@Module({
  imports: [TypeOrmModule.forFeature([AlertRule, Alert])],
  controllers: [AlertsController],
  providers: [AlertsService],
  exports: [AlertsService], // utilisé par le simulateur de monitoring
})
export class AlertsModule {}
