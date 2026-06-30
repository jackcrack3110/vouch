import { Injectable } from '@nestjs/common';
import { prisma } from '@vouch/database';
import type { AuthUser } from '../auth/auth-user.type';

const AUTH_SELECT = {
  id: true,
  role: true,
  status: true,
  highestVerification: true,
} as const;

@Injectable()
export class UsersService {
  /**
   * Find-or-create the public `users` row for an authenticated principal.
   * Normal path is a single read; the row is created lazily on first login.
   */
  async ensureFromAuth(authId: string): Promise<Omit<AuthUser, 'phone'>> {
    const existing = await prisma.user.findUnique({ where: { id: authId }, select: AUTH_SELECT });
    if (existing) return existing;

    // upsert guards against a race between concurrent first requests
    return prisma.user.upsert({
      where: { id: authId },
      create: { id: authId },
      update: {},
      select: AUTH_SELECT,
    });
  }

  /** Current user with profile, preferences, and completeness for routing. */
  async getMe(userId: string) {
    const user = await prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: {
        id: true,
        role: true,
        status: true,
        highestVerification: true,
        createdAt: true,
        profile: true,
        preference: true,
        subscription: { select: { plan: true, status: true, currentPeriodEnd: true } },
        _count: { select: { photos: true, prompts: true } },
      },
    });

    const profileComplete =
      Boolean(user.profile) &&
      Boolean(user.preference) &&
      user._count.prompts >= 1 &&
      user._count.photos >= 1;

    const sub = user.subscription;
    const premium =
      !!sub &&
      sub.plan === 'PREMIUM' &&
      sub.status === 'ACTIVE' &&
      (!sub.currentPeriodEnd || sub.currentPeriodEnd > new Date());

    return { ...user, profileComplete, premium };
  }
}
