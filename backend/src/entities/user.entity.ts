import { Column, Entity, ManyToMany, PrimaryGeneratedColumn } from 'typeorm';
import { Role } from './role.enum';
import { Team } from './team.entity';

@Entity()
export class User {
  @PrimaryGeneratedColumn() id: number;

  @Column({ unique: true }) email: string;

  // select: false => le mot de passe n'est jamais renvoyé par défaut
  @Column({ select: false }) password: string;

  @Column() fullName: string;

  @Column({ type: 'enum', enum: Role, default: Role.VIEWER }) role: Role;

  @ManyToMany(() => Team, (team) => team.members) teams: Team[];
}
