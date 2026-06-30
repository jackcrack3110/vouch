import { Injectable } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { prisma } from '@vouch/database';
import { RETENTION } from '@vouch/shared';
import { ConsentDto } from './dto/consent.dto';

@Injectable()
export class PrivacyService {
  recordConsent(userId: string, dto: ConsentDto) {
    return prisma.consentRecord.create({
      data: { userId, purpose: dto.purpose, granted: dto.granted, version: dto.version },
    });
  }

  listConsents(userId: string) {
    return prisma.consentRecord.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
  }

  /** DPDP data-access right: everything we hold about the user, as JSON. */
  async exportData(userId: string) {
    const [user, photos, prompts, consents, subscription, matches, messages] = await Promise.all([
      prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          createdAt: true,
          status: true,
          highestVerification: true,
          profile: true,
          preference: true,
        },
      }),
      prisma.photo.findMany({ where: { userId }, select: { url: true, position: true } }),
      prisma.prompt.findMany({ where: { userId }, select: { promptKey: true, answer: true } }),
      prisma.consentRecord.findMany({ where: { userId } }),
      prisma.subscription.findUnique({ where: { userId } }),
      prisma.match.findMany({
        where: { OR: [{ userAId: userId }, { userBId: userId }] },
        select: { id: true, status: true, intent: true, createdAt: true },
      }),
      prisma.message.findMany({
        where: { senderId: userId, deletedAt: null },
        select: { body: true, createdAt: true },
      }),
    ]);

    return {
      exportedAt: new Date().toISOString(),
      account: user,
      photos,
      prompts,
      consents,
      subscription,
      matches,
      messagesSent: messages,
    };
  }

  /**
   * DPDP erasure: anonymize the profile, drop content, soft-delete the account.
   * (Supabase auth user removal is a follow-up via the admin API.)
   */
  async deleteAccount(userId: string) {
    await prisma.$transaction([
      prisma.profile.updateMany({
        where: { userId },
        data: {
          displayName: 'Deleted user',
          bio: null,
          city: null,
          religion: null,
          community: null,
          languages: [],
        },
      }),
      prisma.photo.deleteMany({ where: { userId } }),
      prisma.prompt.deleteMany({ where: { userId } }),
      prisma.user.update({
        where: { id: userId },
        data: { status: 'DELETED', deletedAt: new Date() },
      }),
      prisma.auditLog.create({
        data: { actorId: userId, action: 'privacy.delete', entity: 'user', entityId: userId },
      }),
    ]);
    return { deleted: true };
  }

  /** Daily retention sweeps: purge inactive accounts and stale messages. */
  @Cron(CronExpression.EVERY_DAY_AT_4AM)
  async retentionSweep() {
    const now = Date.now();
    const inactiveCutoff = new Date(now - RETENTION.INACTIVE_ACCOUNT_MONTHS * 30 * 86_400_000);
    const stale = await prisma.user.findMany({
      where: { status: 'ACTIVE', lastActiveAt: { lt: inactiveCutoff } },
      select: { id: true },
    });
    for (const u of stale) {
      await this.deleteAccount(u.id).catch(() => undefined);
    }

    const msgCutoff = new Date(now - RETENTION.MESSAGE_RETENTION_DAYS * 86_400_000);
    await prisma.message.deleteMany({ where: { createdAt: { lt: msgCutoff } } });
  }
}
