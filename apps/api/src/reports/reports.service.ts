import { BadRequestException, Injectable } from '@nestjs/common';
import { prisma } from '@vouch/database';
import { MODERATION } from '@vouch/shared';
import { ModerationService } from '../moderation/moderation.service';
import { CreateReportDto } from './dto/create-report.dto';

@Injectable()
export class ReportsService {
  constructor(private readonly moderation: ModerationService) {}

  /** File a safety report. Crossing the threshold auto-opens a moderation case. */
  async create(reporterId: string, dto: CreateReportDto) {
    if (dto.subjectId === reporterId) throw new BadRequestException('You cannot report yourself');

    await prisma.report.create({
      data: {
        reporterId,
        subjectId: dto.subjectId,
        category: dto.category,
        contextRef: dto.contextRef ?? null,
      },
    });

    const openCount = await prisma.report.count({
      where: { subjectId: dto.subjectId, status: { in: ['OPEN', 'IN_REVIEW'] } },
    });
    // Serious categories escalate immediately; otherwise wait for the threshold.
    const urgent =
      dto.category === 'ABUSE' || dto.category === 'FRAUD_SCAM' || dto.category === 'HARASSMENT';
    if (urgent || openCount >= MODERATION.REPORTS_TO_OPEN_CASE) {
      await this.moderation.openOrAttachCase(dto.subjectId, 'report', urgent ? 3 : 2);
    }

    return { reported: true };
  }

  /** Block a user and close any match between you (mutual unmatch). */
  async block(blockerId: string, blockedId: string) {
    if (blockerId === blockedId) throw new BadRequestException('You cannot block yourself');
    await prisma.block.upsert({
      where: { blockerId_blockedId: { blockerId, blockedId } },
      create: { blockerId, blockedId },
      update: {},
    });
    const [a, b] = blockerId < blockedId ? [blockerId, blockedId] : [blockedId, blockerId];
    await prisma.match.updateMany({
      where: { userAId: a, userBId: b },
      data: { status: 'CLOSED' },
    });
    return { blocked: true };
  }

  async unblock(blockerId: string, blockedId: string) {
    await prisma.block.deleteMany({ where: { blockerId, blockedId } });
    return { unblocked: true };
  }
}
