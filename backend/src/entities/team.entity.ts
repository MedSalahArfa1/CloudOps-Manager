import { Column, Entity, JoinTable, ManyToMany, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { User } from './user.entity';
import { Project } from './project.entity';

@Entity()
export class Team {
  @PrimaryGeneratedColumn() id: number;

  @Column() name: string;

  // Team "membres" User (* - *)
  @ManyToMany(() => User, (user) => user.teams)
  @JoinTable()
  members: User[];

  // Team "gère" Project (1 - *)
  @OneToMany(() => Project, (project) => project.team) projects: Project[];
}
