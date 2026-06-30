import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { SetMetadata } from '@nestjs/common';
import type { VerificationLevel } from '@vouch/database';

export const MIN_VERIFICATION_KEY = 'minVerification';

/**
 * Gate a route behind a minimum verification level. Scaffolded now; enforced
 * on discovery/messaging in Sprint 2 (L2 selfie required before matching).
 */
export const MinVerification = (level: VerificationLevel) =>
  SetMetadata(MIN_VERIFICATION_KEY, level);

const RANK: Record<VerificationLevel, number> = {
  L1_PHONE: 1,
  L2_SELFIE: 2,
  L3_GOV_ID: 3,
};

@Injectable()
export class MinVerificationGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(ctx: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<VerificationLevel | undefined>(
      MIN_VERIFICATION_KEY,
      [ctx.getHandler(), ctx.getClass()],
    );
    if (!required) return true;

    const req = ctx.switchToHttp().getRequest<Request>();
    const current = req.user?.highestVerification;
    if (!current || RANK[current] < RANK[required]) {
      throw new ForbiddenException(`Requires ${required} verification`);
    }
    return true;
  }
}
