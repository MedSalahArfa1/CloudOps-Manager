import { BadRequestException, ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { JwtService } from '@nestjs/jwt';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { Role, User } from '../entities';

@Injectable()
export class AuthService {
  constructor(@InjectRepository(User) private users: Repository<User>, private jwt: JwtService) {}

  // Inscription : un nouveau compte est Viewer par défaut (l'admin peut changer le rôle)
  async register(body: { email?: string; password?: string; fullName?: string }) {
    const email = body?.email?.trim().toLowerCase();
    const fullName = body?.fullName?.trim();
    const password = body?.password ?? '';

    if (!email || !password || !fullName) {
      throw new BadRequestException('email, password et fullName sont obligatoires');
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new BadRequestException('Adresse email invalide');
    }
    if (password.length < 6) {
      throw new BadRequestException('Le mot de passe doit contenir au moins 6 caractères');
    }
    if (await this.users.findOneBy({ email })) {
      throw new ConflictException('Email déjà utilisé');
    }
    const user = await this.users.save({
      email,
      fullName,
      password: await bcrypt.hash(password, 10),
      role: Role.VIEWER,
    });
    return this.buildToken(user);
  }

  async login(body: { email?: string; password?: string }) {
    const email = body?.email?.trim().toLowerCase();
    if (!email || !body?.password) {
      throw new BadRequestException('email et password sont obligatoires');
    }
    const user = await this.users.findOne({
      where: { email },
      select: ['id', 'email', 'password', 'fullName', 'role'],
    });
    if (!user || !(await bcrypt.compare(body.password, user.password))) {
      throw new UnauthorizedException('Email ou mot de passe incorrect');
    }
    return this.buildToken(user);
  }

  getProfile(userId: number) {
    return this.users.findOne({ where: { id: userId }, relations: ['teams'] });
  }

  async updateProfile(userId: number, body: { fullName?: string; password?: string }) {
    const changes: Partial<User> = {};
    if (body?.fullName !== undefined) {
      const name = body.fullName.trim();
      if (!name) throw new BadRequestException('Le nom complet ne peut pas être vide');
      changes.fullName = name;
    }
    if (body?.password) {
      if (body.password.length < 6) {
        throw new BadRequestException('Le mot de passe doit contenir au moins 6 caractères');
      }
      changes.password = await bcrypt.hash(body.password, 10);
    }
    if (Object.keys(changes).length > 0) {
      await this.users.update(userId, changes);
    }
    return this.getProfile(userId);
  }

  private buildToken(user: User) {
    const payload = { sub: user.id, email: user.email, role: user.role };
    return {
      token: this.jwt.sign(payload),
      user: { id: user.id, email: user.email, fullName: user.fullName, role: user.role },
    };
  }
}
