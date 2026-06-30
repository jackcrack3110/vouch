import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import { UsersService } from '../users/users.service';
import { verifySupabaseJwt } from './jwt.util';

/**
 * Verifies the Supabase access token, ensures a public `users` row exists for
 * the principal, blocks BANNED accounts, and attaches `req.user`.
 */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly users: UsersService) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest<Request>();
    const header = req.headers.authorization;
    if (!header?.startsWith('Bearer ')) {
      throw new UnauthorizedException('Missing bearer token');
    }
    const token = header.slice('Bearer '.length).trim();

    const secret = process.env.SUPABASE_JWT_SECRET;
    if (!secret) throw new UnauthorizedException('Auth not configured');

    let claims;
    try {
      claims = verifySupabaseJwt(token, secret);
    } catch {
      throw new UnauthorizedException('Invalid or expired token');
    }

    const user = await this.users.ensureFromAuth(claims.sub);
    if (user.status === 'BANNED') {
      throw new ForbiddenException('Account banned');
    }

    req.user = { ...user, phone: claims.phone };
    return true;
  }
}
