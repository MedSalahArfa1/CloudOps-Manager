import { Column, Entity, ManyToOne, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { Server } from './server.entity';
import { Alert } from './alert.entity';

// Seuil configurable, ex : CPU > 90 %
@Entity()
export class AlertRule {
  @PrimaryGeneratedColumn() id: number;

  @Column() metricType: string; // CPU | RAM

  @Column('float') threshold: number;

  @Column() severity: string; // LOW | MEDIUM | HIGH | CRITICAL

  @ManyToOne(() => Server, (server) => server.alertRules, { onDelete: 'CASCADE' })
  server: Server;

  // AlertRule "déclenche" Alert (1 - *)
  @OneToMany(() => Alert, (alert) => alert.rule) alerts: Alert[];
}
