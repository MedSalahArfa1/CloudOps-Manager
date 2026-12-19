import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { DataSource } from 'typeorm';
import { User } from '../entities';
import { IS_PUBLIC } from './decorators';

// Guard global : vérifie le JWT envoyé dans "Authorization: Bearer <token>"
// et recharge le rôle courant depuis la base (un changement de rôle ou une suppression prend effet immédiatement)
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private jwt: JwtService,
    private reflector: Reflector,
    private db: DataSource,
  ) {}

  async canActivate(ctx: ExecutionContext) {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, [ctx.getHandler(), ctx.getClass()]);
    if (isPublic) return true;

    const req = ctx.switchToHttp().getRequest();
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) throw new UnauthorizedException('Token manquant');

    let payload: { sub: number; email: string; role: string };
    try {
      payload = await this.jwt.verifyAsync(token);
    } catch {
      throw new UnauthorizedException('Token invalide ou expiré');
    }

    const user = await this.db.getRepository(User).findOneBy({ id: payload.sub });
    if (!user) throw new UnauthorizedException('Utilisateur introuvable ou supprimé');

    req.user = { sub: user.id, email: user.email, role: user.role };
    return true;
  }
}
