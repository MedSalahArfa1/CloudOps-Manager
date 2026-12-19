import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ILike, Repository } from 'typeorm';
import { Environment, Project } from '../entities';

type ProjectBody = { name?: string; description?: string; teamId?: number | null };
const VALID_ENV_TYPES = ['dev', 'staging', 'prod'];

@Injectable()
export class ProjectsService {
  constructor(
    @InjectRepository(Project) private projects: Repository<Project>,
    @InjectRepository(Environment) private environments: Repository<Environment>,
  ) {}

  // ---------- Projets ----------

  // Filtres : search (nom), teamId, envType (dev / staging / prod)
  async findAll(query: { search?: string; teamId?: string; envType?: string }) {
    const where: any = {};
    if (query.search) where.name = ILike(`%${query.search}%`);
    if (query.teamId) where.team = { id: Number(query.teamId) };

    const list = await this.projects.find({
      where,
      relations: ['team', 'environments', 'servers'],
      order: { createdAt: 'DESC' },
    });
    if (!query.envType) return list;
    return list.filter((p) => p.environments.some((e) => e.type === query.envType));
  }

  async findOne(id: number) {
    const project = await this.projects.findOne({
      where: { id },
      relations: ['team', 'team.members', 'environments', 'servers'],
    });
    if (!project) throw new NotFoundException('Projet introuvable');
    return project;
  }

  create(body: ProjectBody) {
    const name = body?.name?.trim();
    if (!name) throw new BadRequestException('Le nom du projet est obligatoire');
    return this.projects.save({
      name,
      description: body.description?.trim() ?? '',
      team: body.teamId ? { id: Number(body.teamId) } : null,
    });
  }

  async update(id: number, body: ProjectBody) {
    const project = await this.findOne(id);
    if (body?.name !== undefined) {
      const name = body.name.trim();
      if (!name) throw new BadRequestException('Le nom du projet ne peut pas être vide');
      project.name = name;
    }
    if (body?.description !== undefined) project.description = body.description.trim();
    if (body?.teamId !== undefined) project.team = body.teamId ? ({ id: Number(body.teamId) } as any) : null;
    await this.projects.save(project);
    return this.findOne(id);
  }

  remove(id: number) {
    return this.projects.delete(id);
  }

  // ---------- Environnements ----------

  findEnvironments() {
    return this.environments.find({ relations: ['project'], order: { id: 'ASC' } });
  }

  async createEnvironment(body: { name?: string; type?: string; projectId?: number }) {
    const name = body?.name?.trim();
    if (!name || !body?.projectId) {
      throw new BadRequestException('name et projectId sont obligatoires');
    }
    if (!VALID_ENV_TYPES.includes(body.type ?? '')) {
      throw new BadRequestException(`Type d’environnement invalide (${VALID_ENV_TYPES.join(', ')})`);
    }
    await this.findOne(Number(body.projectId));
    return this.environments.save({ name, type: body.type, project: { id: Number(body.projectId) } });
  }

  async updateEnvironment(id: number, body: { name?: string; type?: string }) {
    const env = await this.environments.findOneBy({ id });
    if (!env) throw new NotFoundException('Environnement introuvable');
    if (body?.name !== undefined) {
      const name = body.name.trim();
      if (!name) throw new BadRequestException('Le nom de l’environnement ne peut pas être vide');
      env.name = name;
    }
    if (body?.type !== undefined) {
      if (!VALID_ENV_TYPES.includes(body.type)) {
        throw new BadRequestException(`Type d’environnement invalide (${VALID_ENV_TYPES.join(', ')})`);
      }
      env.type = body.type;
    }
    return this.environments.save(env);
  }

  removeEnvironment(id: number) {
    return this.environments.delete(id);
  }
}
