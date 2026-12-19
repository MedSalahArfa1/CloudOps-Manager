import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ILike, Repository } from 'typeorm';
import { Application } from '../entities';

const VALID_STATUSES = ['running', 'stopped', 'error'];

@Injectable()
export class ApplicationsService {
  constructor(@InjectRepository(Application) private repo: Repository<Application>) {}

  // Filtres : search (nom), serverId, status, envType
  findAll(query: { search?: string; serverId?: string; status?: string; envType?: string }) {
    const where: any = {};
    if (query.search) where.name = ILike(`%${query.search}%`);
    if (query.serverId) where.server = { id: Number(query.serverId) };
    if (query.status) where.status = query.status;
    if (query.envType) where.environment = { type: query.envType };
    return this.repo.find({ where, relations: ['server', 'environment', 'environment.project'], order: { id: 'ASC' } });
  }

  async findOne(id: number) {
    const app = await this.repo.findOne({ where: { id }, relations: ['server', 'environment'] });
    if (!app) throw new NotFoundException('Application introuvable');
    return app;
  }

  create(body) {
    this.validate(body, true);
    return this.repo.save(this.toEntity(body));
  }

  async update(id: number, body) {
    await this.findOne(id);
    this.validate(body, false);
    await this.repo.save({ id, ...this.toEntity(body) });
    return this.findOne(id);
  }

  remove(id: number) {
    return this.repo.delete(id);
  }

  private validate(body: any, isCreate: boolean) {
    if (isCreate && (!body?.name?.trim() || !body?.version?.trim() || !body?.serverId)) {
      throw new BadRequestException('name, version et serverId sont obligatoires');
    }
    if (body?.name !== undefined && !body.name.trim()) throw new BadRequestException('Le nom ne peut pas être vide');
    if (body?.version !== undefined && !body.version.trim()) throw new BadRequestException('La version ne peut pas être vide');
    if (body?.status !== undefined && !VALID_STATUSES.includes(body.status)) {
      throw new BadRequestException(`Statut invalide (${VALID_STATUSES.join(', ')})`);
    }
  }

  // serverId / environmentId (envoyés par le front) => relations TypeORM
  private toEntity(body) {
    const entity: any = {};
    if (body.name !== undefined) entity.name = body.name.trim();
    if (body.version !== undefined) entity.version = body.version.trim();
    if (body.status !== undefined) entity.status = body.status;
    if (body.serverId !== undefined) entity.server = { id: Number(body.serverId) };
    if (body.environmentId !== undefined) entity.environment = body.environmentId ? { id: Number(body.environmentId) } : null;
    return entity;
  }
}
