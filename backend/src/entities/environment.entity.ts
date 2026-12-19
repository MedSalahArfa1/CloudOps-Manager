import { Column, Entity, ManyToOne, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { Project } from './project.entity';
import { Application } from './application.entity';

@Entity()
export class Environment {
  @PrimaryGeneratedColumn() id: number;

  @Column() name: string;

  @Column() type: string; // dev | staging | prod

  @ManyToOne(() => Project, (project) => project.environments, { onDelete: 'CASCADE' })
  project: Project;

  @OneToMany(() => Application, (app) => app.environment) applications: Application[];
}
