import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { prisma, type Gender } from '@vouch/database';

@Injectable()
export class MatchesService {
  /**
   * Sweep PENDING_OPEN matches whose opener window lapsed -> EXPIRED.
   * Single-instance in-process cron (no Redis/queue in MVP). Reads also
   * apply lazy expiry so the UI is never stale between sweeps.
   */
  @Cron(CronExpression.EVERY_10_MINUTES)
  async expireStale() {
    await prisma.match.updateMany({
      where: { status: 'PENDING_OPEN', expiresAt: { lt: new Date() } },
      data: { status: 'EXPIRED' },
    });
  }

  async list(userId: string) {
    const me = await prisma.profile.findUnique({
      where: { userId },
      select: { gender: true },
    });
    const myGender = me?.gender;

    const matches = await prisma.match.findMany({
      where: {
        OR: [{ userAId: userId }, { userBId: userId }],
        status: { in: ['PENDING_OPEN', 'ACTIVE'] },
      },
      orderBy: { createdAt: 'desc' },
      include: {
        userA: {
          select: {
            id: true,
            profile: { select: { displayName: true } },
            photos: { take: 1, orderBy: { position: 'asc' }, select: { url: true } },
          },
        },
        userB: {
          select: {
            id: true,
            profile: { select: { displayName: true } },
            photos: { take: 1, orderBy: { position: 'asc' }, select: { url: true } },
          },
        },
        conversation: {
          select: {
            lastMsgAt: true,
            messages: {
              take: 1,
              orderBy: { createdAt: 'desc' },
              select: { body: true, senderId: true },
            },
          },
        },
      },
    });

    const now = new Date();
    return matches
      .filter((m) => !(m.status === 'PENDING_OPEN' && m.expiresAt < now))
      .map((m) => {
        const other = m.userAId === userId ? m.userB : m.userA;
        const last = m.conversation?.messages[0];
        return {
          matchId: m.id,
          status: m.status,
          openerRule: m.openerRule,
          expiresAt: m.expiresAt,
          counterpart: {
            id: other.id,
            displayName: other.profile?.displayName ?? '',
            photo: other.photos[0]?.url ?? null,
          },
          canOpen: m.status === 'PENDING_OPEN' ? canUserOpen(m.openerRule, myGender) : false,
          lastMessage: last ? { body: last.body, fromMe: last.senderId === userId } : null,
        };
      });
  }

  async detail(userId: string, matchId: string) {
    const match = await prisma.match.findUnique({ where: { id: matchId } });
    if (!match) throw new NotFoundException('Match not found');
    if (match.userAId !== userId && match.userBId !== userId) {
      throw new ForbiddenException('Not your match');
    }
    return match;
  }
}

/** Who may send the first message under each opener rule. */
export function canUserOpen(
  openerRule: 'WOMEN_FIRST' | 'EITHER_PARTY',
  gender: Gender | undefined,
): boolean {
  if (openerRule === 'WOMEN_FIRST') return gender === 'FEMALE';
  return true;
}
