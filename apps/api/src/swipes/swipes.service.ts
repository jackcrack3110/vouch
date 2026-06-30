import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { prisma, type Intent } from '@vouch/database';
import { MATCH_RULES, PLAN_LIMITS } from '@vouch/shared';
import { SubscriptionsService } from '../subscriptions/subscriptions.service';
import { CreateSwipeDto } from './dto/create-swipe.dto';

export interface SwipeResult {
  matched: boolean;
  matchId?: string;
}

@Injectable()
export class SwipesService {
  constructor(private readonly subs: SubscriptionsService) {}

  /**
   * Records a like/pass. A mutual like creates a Match with a mode-aware opener
   * rule + expiry: both DATING -> women-first / 24h; otherwise either-party / 72h.
   * Free users are capped at PLAN_LIMITS.FREE.dailyLikes likes per day.
   */
  async swipe(userId: string, dto: CreateSwipeDto): Promise<SwipeResult> {
    if (dto.targetId === userId) throw new BadRequestException('Cannot swipe yourself');

    const target = await prisma.user.findUnique({
      where: { id: dto.targetId },
      select: { id: true, profile: { select: { intent: true } } },
    });
    if (!target?.profile) throw new NotFoundException('User not found');

    if (dto.action === 'LIKE' && !(await this.subs.isPremium(userId))) {
      const startOfDay = new Date();
      startOfDay.setHours(0, 0, 0, 0);
      const todayLikes = await prisma.swipe.count({
        where: { actorId: userId, action: 'LIKE', createdAt: { gte: startOfDay } },
      });
      if (todayLikes >= PLAN_LIMITS.FREE.dailyLikes) {
        throw new ForbiddenException(
          'Daily like limit reached — upgrade to Premium for unlimited likes',
        );
      }
    }

    await prisma.swipe.upsert({
      where: { actorId_targetId: { actorId: userId, targetId: dto.targetId } },
      create: { actorId: userId, targetId: dto.targetId, action: dto.action },
      update: { action: dto.action },
    });

    if (dto.action !== 'LIKE') return { matched: false };

    const reciprocal = await prisma.swipe.findUnique({
      where: { actorId_targetId: { actorId: dto.targetId, targetId: userId } },
      select: { action: true },
    });
    if (reciprocal?.action !== 'LIKE') return { matched: false };

    const [userAId, userBId] =
      userId < dto.targetId ? [userId, dto.targetId] : [dto.targetId, userId];

    const existing = await prisma.match.findUnique({
      where: { userAId_userBId: { userAId, userBId } },
      select: { id: true },
    });
    if (existing) return { matched: true, matchId: existing.id };

    const mine = await prisma.profile.findUnique({
      where: { userId },
      select: { intent: true },
    });
    const intent: Intent =
      mine?.intent === 'DATING' && target.profile.intent === 'DATING' ? 'DATING' : 'RELATIONSHIP';
    const rule = MATCH_RULES[intent];
    const expiresAt = new Date(Date.now() + rule.expiryHours * 3_600_000);

    const match = await prisma.match.create({
      data: { userAId, userBId, intent, openerRule: rule.openerRule, expiresAt },
      select: { id: true },
    });
    return { matched: true, matchId: match.id };
  }

  /** Users who liked me and that I haven't swiped on yet. Premium reveals profiles. */
  async whoLikedMe(userId: string) {
    const [incoming, mine] = await Promise.all([
      prisma.swipe.findMany({
        where: { targetId: userId, action: 'LIKE' },
        select: { actorId: true },
      }),
      prisma.swipe.findMany({ where: { actorId: userId }, select: { targetId: true } }),
    ]);
    const swiped = new Set(mine.map((s) => s.targetId));
    const likerIds = [...new Set(incoming.map((i) => i.actorId))].filter((id) => !swiped.has(id));

    if (!(await this.subs.isPremium(userId))) {
      return { count: likerIds.length, locked: true, profiles: [] as unknown[] };
    }

    const profiles = await prisma.user.findMany({
      where: { id: { in: likerIds }, status: 'ACTIVE' },
      select: {
        id: true,
        profile: { select: { displayName: true, city: true } },
        photos: { take: 1, orderBy: { position: 'asc' }, select: { url: true } },
      },
    });
    return {
      count: likerIds.length,
      locked: false,
      profiles: profiles.map((p) => ({
        id: p.id,
        displayName: p.profile?.displayName ?? '',
        city: p.profile?.city ?? null,
        photo: p.photos[0]?.url ?? null,
      })),
    };
  }
}
