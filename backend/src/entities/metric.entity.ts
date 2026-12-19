import { Column, CreateDateColumn, Entity, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Server } from './server.entity';

@Entity()
export class Metric {
  @PrimaryGeneratedColumn() id: number;

  @Column('float') cpuUsage: number; // %

  @Column('float') ramUsage: number; // %

  @Column() isUp: boolean;

  @CreateDateColumn() timestamp: Date;

  // Composition : supprimer le serveur supprime ses mesures
  @ManyToOne(() => Server, (server) => server.metrics, { onDelete: 'CASCADE' })
  server: Server;
}
