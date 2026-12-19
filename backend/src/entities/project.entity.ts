import { Column, CreateDateColumn, Entity, ManyToOne, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { Team } from './team.entity';
import { Environment } from './environment.entity';
import { Server } from './server.entity';

@Entity()
export class Project {
  @PrimaryGeneratedColumn() id: number;

  @Column() name: string;

  @Column({ default: '' }) description: string;

  @CreateDateColumn() createdAt: Date;

  @ManyToOne(() => Team, (team) => team.projects, { nullable: true, onDelete: 'SET NULL' })
  team: Team;

  // Composition : supprimer le projet supprime ses environnements
  @OneToMany(() => Environment, (env) => env.project) environments: Environment[];

  @OneToMany(() => Server, (server) => server.project) servers: Server[];
}
