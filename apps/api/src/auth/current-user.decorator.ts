import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';
import type { AuthUser } from './auth-user.type';

/** Injects the authenticated principal into a controller method. */
export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthUser => {
    const req = ctx.switchToHttp().getRequest<Request>();
    // AuthGuard guarantees this is set; the cast is safe behind @UseGuards(AuthGuard).
    return req.user as AuthUser;
  },
);
