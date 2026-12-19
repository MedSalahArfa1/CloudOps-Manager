import { Column, Entity, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Server } from './server.entity';
import { Environment } from './environment.entity';

@Entity()
export class Application {
  @PrimaryGeneratedColumn() id: number;

  @Column() name: string;

  @Column() version: string;

  @Column({ default: 'running' }) status: string; // running | stopped | error

  // Server "héberge" Application (1 - *)
  @ManyToOne(() => Server, (server) => server.applications, { onDelete: 'CASCADE' })
  server: Server;

  @ManyToOne(() => Environment, (env) => env.applications, { nullable: true, onDelete: 'SET NULL' })
  environment: Environment;
}
