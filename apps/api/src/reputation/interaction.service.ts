import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { Cron, CronExpression } from '@nestjs/schedule';
import { prisma, type InteractionTier } from '@vouch/database';
import { INTERACTION } from '@vouch/shared';
import { MESSAGE_CREATED, type MessageCreatedEvent } from '../chat/chat.service';

const DAY = 86_400_000;
const HOUR = 3_600_000;

/**
 * Tracks the system-verified interaction tier for a match. Tier gates which
 * reputation signals may be submitted — there is no mutual-consent loophole.
 */
@Injectable()
export class InteractionService {
  /** Effective tier, accounting for a confirmed "We Met". */
  async tierFor(matchId: string): Promise<InteractionTier> {
    const rec = await prisma.interactionRecord.findUnique({
      where: { matchId },
      select: { tier: true, metConfirmedAt: true },
    });
    if (!rec) return 'NONE';
    if (rec.metConfirmedAt) return 'TIER2';
    return rec.tier;
  }

  /** T1: match + 20+ messages exchanged over a 24h+ span. Runs on each message. */
  @OnEvent(MESSAGE_CREATED)
  async onMessage(event: MessageCreatedEvent) {
    await this.maybeQualifyTier1(event.matchId).catch(() => undefined);
  }

  async maybeQualifyTier1(matchId: string) {
    const convo = await prisma.conversation.findUnique({
      where: { matchId },
      select: { id: true },
    });
    if (!convo) return;

    const agg = await prisma.message.aggregate({
      where: { conversationId: convo.id, deletedAt: null },
      _count: true,
      _min: { createdAt: true },
      _max: { createdAt: true },
    });
    const { _min, _max } = agg;
    if (agg._count < INTERACTION.TIER1_MIN_MESSAGES || !_min.createdAt || !_max.createdAt) return;

    const spanHours = (_max.createdAt.getTime() - _min.createdAt.getTime()) / HOUR;
    if (spanHours < INTERACTION.TIER1_MIN_HOURS) return;

    const existing = await prisma.interactionRecord.findUnique({ where: { matchId } });
    if (existing && existing.tier !== 'NONE') return; // already T1+

    const now = new Date();
    const closes = new Date(now.getTime() + INTERACTION.REVIEW_WINDOW_DAYS * DAY);
    await prisma.interactionRecord.upsert({
      where: { matchId },
      create: {
        matchId,
        tier: 'TIER1',
        t1QualifiedAt: now,
        reviewWindowOpensAt: now,
        reviewWindowClosesAt: closes,
      },
      update: { tier: 'TIER1', t1QualifiedAt: now },
    });
  }

  private async assertParticipant(userId: string, matchId: string) {
    const m = await prisma.match.findUnique({
      where: { id: matchId },
      select: { userAId: true, userBId: true },
    });
    if (!m) throw new NotFoundException('Match not found');
    if (m.userAId !== userId && m.userBId !== userId)
      throw new ForbiddenException('Not your match');
    return m;
  }

  /** T2 step 1: one party declares "We Met". */
  async declareMet(userId: string, matchId: string) {
    await this.assertParticipant(userId, matchId);
    const rec = await prisma.interactionRecord.findUnique({ where: { matchId } });
    if (!rec || rec.tier === 'NONE') {
      throw new BadRequestException('Keep chatting — Tier 1 unlocks this');
    }
    if (rec.metDeclaredAt) return { ok: true }; // idempotent
    await prisma.interactionRecord.update({
      where: { matchId },
      data: { metDeclaredById: userId, metDeclaredAt: new Date() },
    });
    return { ok: true };
  }

  /** T2 step 2 (silent verification): the OTHER party may object, blocking T2. */
  async objectMet(userId: string, matchId: string) {
    const m = await this.assertParticipant(userId, matchId);
    const rec = await prisma.interactionRecord.findUnique({ where: { matchId } });
    if (!rec?.metDeclaredAt) throw new BadRequestException('Nothing to object to');
    if (rec.metDeclaredById === userId) throw new BadRequestException('You made this declaration');
    void m;
    await prisma.interactionRecord.update({
      where: { matchId },
      data: { metObjectionAt: new Date() },
    });
    return { ok: true };
  }

  /** Confirm "We Met" after the objection window lapses with no objection -> TIER2. */
  @Cron(CronExpression.EVERY_30_MINUTES)
  async confirmDueMet() {
    const cutoff = new Date(Date.now() - INTERACTION.MET_OBJECTION_WINDOW_HOURS * HOUR);
    const due = await prisma.interactionRecord.findMany({
      where: {
        metConfirmedAt: null,
        metObjectionAt: null,
        metDeclaredAt: { not: null, lt: cutoff },
      },
      select: { id: true },
    });
    for (const r of due) {
      await prisma.interactionRecord.update({
        where: { id: r.id },
        data: { tier: 'TIER2', metConfirmedAt: new Date() },
      });
    }
  }
}
