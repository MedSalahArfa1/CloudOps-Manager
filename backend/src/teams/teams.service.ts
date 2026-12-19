import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Team, User } from '../entities';

type TeamBody = { name?: string; memberIds?: number[] };

@Injectable()
export class TeamsService {
  constructor(@InjectRepository(Team) private repo: Repository<Team>) {}

  findAll() {
    return this.repo.find({ relations: ['members', 'projects'], order: { id: 'ASC' } });
  }

  create(body: TeamBody) {
    const name = body?.name?.trim();
    if (!name) throw new BadRequestException('Le nom de l’équipe est obligatoire');
    return this.repo.save({ name, members: this.toUsers(body.memberIds) });
  }

  async update(id: number, body: TeamBody) {
    const team = await this.repo.findOneBy({ id });
    if (!team) throw new NotFoundException('Équipe introuvable');
    if (body?.name !== undefined) {
      const name = body.name.trim();
      if (!name) throw new BadRequestException('Le nom de l’équipe ne peut pas être vide');
      team.name = name;
    }
    if (body?.memberIds) team.members = this.toUsers(body.memberIds);
    return this.repo.save(team);
  }

  remove(id: number) {
    return this.repo.delete(id);
  }

  private toUsers(ids: number[] = []) {
    return ids.map((id) => ({ id: Number(id) }) as User);
  }
}
