import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { Role, User } from '../entities';

const VALID_ROLES = Object.values(Role);

@Injectable()
export class UsersService {
  constructor(@InjectRepository(User) private repo: Repository<User>) {}

  findAll() {
    return this.repo.find({ relations: ['teams'], order: { id: 'ASC' } });
  }

  async create(body: Partial<User>) {
    const email = body?.email?.trim().toLowerCase();
    const fullName = body?.fullName?.trim();
    const password = body?.password ?? '';
    const role = body?.role ?? Role.VIEWER;

    if (!email || !fullName || !password) {
      throw new BadRequestException('email, fullName et password sont obligatoires');
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new BadRequestException('Adresse email invalide');
    }
    if (password.length < 6) {
      throw new BadRequestException('Le mot de passe doit contenir au moins 6 caractères');
    }
    if (!VALID_ROLES.includes(role)) {
      throw new BadRequestException(`Rôle invalide (${VALID_ROLES.join(', ')})`);
    }
    if (await this.repo.findOneBy({ email })) throw new ConflictException('Email déjà utilisé');

    const user = await this.repo.save({
      email,
      fullName,
      role,
      password: await bcrypt.hash(password, 10),
    });
    delete user.password;
    return user;
  }

  // L'admin peut changer le nom, le rôle ou réinitialiser le mot de passe
  async update(id: number, body: Partial<User>, currentUserId?: number) {
    const existing = await this.repo.findOneBy({ id });
    if (!existing) throw new NotFoundException('Utilisateur introuvable');

    const changes: Partial<User> = {};
    if (body?.fullName !== undefined) {
      const name = body.fullName.trim();
      if (!name) throw new BadRequestException('Le nom complet ne peut pas être vide');
      changes.fullName = name;
    }
    if (body?.role !== undefined) {
      if (!VALID_ROLES.includes(body.role)) {
        throw new BadRequestException(`Rôle invalide (${VALID_ROLES.join(', ')})`);
      }
      if (currentUserId === id && body.role !== existing.role) {
        throw new BadRequestException('Impossible de modifier votre propre rôle');
      }
      changes.role = body.role;
    }
    if (body?.password) {
      if (body.password.length < 6) {
        throw new BadRequestException('Le mot de passe doit contenir au moins 6 caractères');
      }
      changes.password = await bcrypt.hash(body.password, 10);
    }

    if (Object.keys(changes).length > 0) {
      await this.repo.update(id, changes);
    }
    return this.repo.findOne({ where: { id }, relations: ['teams'] });
  }

  async remove(id: number, currentUserId?: number) {
    if (currentUserId === id) {
      throw new BadRequestException('Impossible de supprimer votre propre compte');
    }
    return this.repo.delete(id);
  }
}
