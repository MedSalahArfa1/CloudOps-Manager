import { Column, Entity, ManyToOne, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { Project } from './project.entity';
import { Application } from './application.entity';
import { Metric } from './metric.entity';
import { AlertRule } from './alert-rule.entity';

// Simple fiche en base : on ne crée pas de vrai serveur
@Entity()
export class Server {
  @PrimaryGeneratedColumn() id: number;

  @Column() name: string;

  @Column() provider: string; // OVH, AWS, Azure...

  @Column() region: string;

  @Column('int') cpu: number; // nombre de vCPU

  @Column('int') ram: number; // Go

  @Column('int') storage: number; // Go

  @Column() ip: string;

  @Column({ default: 'running' }) status: string; // running | stopped | maintenance

  @ManyToOne(() => Project, (project) => project.servers, { nullable: true, onDelete: 'SET NULL' })
  project: Project;

  @OneToMany(() => Application, (app) => app.server) applications: Application[];

  @OneToMany(() => Metric, (metric) => metric.server) metrics: Metric[];

  @OneToMany(() => AlertRule, (rule) => rule.server) alertRules: AlertRule[];
}
