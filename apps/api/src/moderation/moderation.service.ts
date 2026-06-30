import { Injectable, NotFoundException } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { prisma, type ModActionType, type UserStatus } from '@vouch/database';
import { ActOnCaseDto } from './dto/act-on-case.dto';

export const REPUTATION_LOW = 'reputation.low';

/** Maps a moderation action to the resulting user status (null = unchanged). */
const STATUS_FOR_ACTION: Record<ModActionType, UserStatus | null> = {
  WARN: null,
  RESTRICT: 'RESTRICTED',
  BAN: 'BANNED',
  REINSTATE: 'ACTIVE',
  DISMISS: null,
};

@Injectable()
export class ModerationService {
  /** Low trust score opens a case for human review (no automated penalties). */
  @OnEvent(REPUTATION_LOW)
  async onLowScore(payload: { userId: string }) {
    await this.openOrAttachCase(payload.userId, 'score_threshold', 2).catch(() => undefined);
  }

  /** Find an open case for the subject or create one; pull in pending reports. */
  async openOrAttachCase(subjectId: string, source: string, severity: number) {
    let c = await prisma.moderationCase.findFirst({
      where: { subjectId, state: { in: ['OPEN', 'IN_REVIEW'] } },
    });
    if (!c) {
      c = await prisma.moderationCase.create({
        data: { subjectId, source, severity, state: 'OPEN' },
      });
    }
    await prisma.report.updateMany({
      where: { subjectId, caseId: null, status: 'OPEN' },
      data: { caseId: c.id, status: 'IN_REVIEW' },
    });
    return c;
  }

  listCases() {
    return prisma.moderationCase.findMany({
      where: { state: { in: ['OPEN', 'IN_REVIEW'] } },
      orderBy: [{ severity: 'desc' }, { createdAt: 'asc' }],
      include: {
        subject: { select: { id: true, status: true, profile: { select: { displayName: true } } } },
        reports: { select: { category: true, createdAt: true } },
        actions: { select: { action: true, createdAt: true }, orderBy: { createdAt: 'desc' } },
      },
    });
  }

  /** Apply a moderator decision: log it, change user status, resolve the case. */
  async act(adminId: string, caseId: string, dto: ActOnCaseDto) {
    const c = await prisma.moderationCase.findUnique({ where: { id: caseId } });
    if (!c) throw new NotFoundException('Case not found');

    const newStatus = STATUS_FOR_ACTION[dto.action];
    const closes = dto.action === 'DISMISS' || dto.action === 'REINSTATE';

    await prisma.$transaction(async (tx) => {
      await tx.moderationAction.create({
        data: {
          caseId,
          moderatorId: adminId,
          action: dto.action,
          justification: dto.justification,
        },
      });
      if (newStatus) {
        await tx.user.update({ where: { id: c.subjectId }, data: { status: newStatus } });
      }
      await tx.moderationCase.update({
        where: { id: caseId },
        data: { state: closes ? 'CLOSED' : 'ACTIONED' },
      });
      if (dto.action === 'DISMISS') {
        await tx.report.updateMany({ where: { caseId }, data: { status: 'DISMISSED' } });
      } else {
        await tx.report.updateMany({ where: { caseId }, data: { status: 'RESOLVED' } });
      }
      await tx.auditLog.create({
        data: {
          actorId: adminId,
          action: `moderation.${dto.action.toLowerCase()}`,
          entity: 'user',
          entityId: c.subjectId,
          after: { action: dto.action, justification: dto.justification },
        },
      });
    });

    return { ok: true, action: dto.action };
  }
}
