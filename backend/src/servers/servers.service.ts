import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ILike, Repository } from 'typeorm';
import { Server } from '../entities';

const VALID_STATUSES = ['running', 'stopped', 'maintenance'];

@Injectable()
export class ServersService {
  constructor(@InjectRepository(Server) private repo: Repository<Server>) {}

  // Filtres : search (nom), status, provider, projectId
  findAll(query: { search?: string; status?: string; provider?: string; projectId?: string }) {
    const where: any = {};
    if (query.search) where.name = ILike(`%${query.search}%`);
    if (query.status) where.status = query.status;
    if (query.provider) where.provider = query.provider;
    if (query.projectId) where.project = { id: Number(query.projectId) };
    return this.repo.find({ where, relations: ['project'], order: { id: 'ASC' } });
  }

  async findOne(id: number) {
    const server = await this.repo.findOne({
      where: { id },
      relations: ['project', 'applications', 'applications.environment', 'alertRules'],
    });
    if (!server) throw new NotFoundException('Serveur introuvable');
    return server;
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
    if (isCreate && (!body?.name?.trim() || !body?.provider?.trim() || !body?.region?.trim() || !body?.ip?.trim())) {
      throw new BadRequestException('name, provider, region et ip sont obligatoires');
    }
    if (body?.name !== undefined && !body.name.trim()) throw new BadRequestException('Le nom ne peut pas être vide');
    if (body?.status !== undefined && !VALID_STATUSES.includes(body.status)) {
      throw new BadRequestException(`Statut invalide (${VALID_STATUSES.join(', ')})`);
    }
    for (const key of ['cpu', 'ram', 'storage'] as const) {
      if (isCreate || body?.[key] !== undefined) {
        const val = Number(body?.[key]);
        if (!Number.isInteger(val) || val < 1) {
          throw new BadRequestException(`${key} doit être un entier positif`);
        }
      }
    }
  }

  // Transforme projectId (envoyé par le front) en relation TypeORM
  private toEntity(body) {
    const entity: any = {};
    if (body.name !== undefined) entity.name = body.name.trim();
    if (body.provider !== undefined) entity.provider = body.provider.trim();
    if (body.region !== undefined) entity.region = body.region.trim();
    if (body.ip !== undefined) entity.ip = body.ip.trim();
    if (body.status !== undefined) entity.status = body.status;
    if (body.cpu !== undefined) entity.cpu = Number(body.cpu);
    if (body.ram !== undefined) entity.ram = Number(body.ram);
    if (body.storage !== undefined) entity.storage = Number(body.storage);
    if (body.projectId !== undefined) entity.project = body.projectId ? { id: Number(body.projectId) } : null;
    return entity;
  }
}
