import { Column, CreateDateColumn, Entity, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { AlertRule } from './alert-rule.entity';

@Entity()
export class Alert {
  @PrimaryGeneratedColumn() id: number;

  @Column() message: string;

  @Column() severity: string; // LOW | MEDIUM | HIGH | CRITICAL

  @Column({ default: 'ACTIVE' }) status: string; // ACTIVE | ACKNOWLEDGED | RESOLVED

  @CreateDateColumn() createdAt: Date;

  @Column({ type: 'timestamp', nullable: true }) resolvedAt: Date;

  @ManyToOne(() => AlertRule, (rule) => rule.alerts, { onDelete: 'CASCADE' })
  rule: AlertRule;
}
