import { Injectable } from '@nestjs/common';
import { prisma } from '@vouch/database';

@Injectable()
export class VerificationService {
  /**
   * Submit a selfie for L2 review. Supersedes any existing PENDING L2 request
   * so a user can re-submit after a rejection. Manual founder review follows.
   */
  async submitSelfie(userId: string, key: string) {
    await prisma.verification.deleteMany({
      where: { userId, level: 'L2_SELFIE', status: 'PENDING' },
    });
    const v = await prisma.verification.create({
      data: { userId, level: 'L2_SELFIE', status: 'PENDING', evidenceRef: key },
      select: { id: true, level: true, status: true, createdAt: true },
    });
    return v;
  }

  async status(userId: string) {
    const [latest, user] = await Promise.all([
      prisma.verification.findFirst({
        where: { userId, level: 'L2_SELFIE' },
        orderBy: { createdAt: 'desc' },
        select: { status: true, reason: true, decidedAt: true, createdAt: true },
      }),
      prisma.user.findUniqueOrThrow({
        where: { id: userId },
        select: { highestVerification: true },
      }),
    ]);
    return {
      highestVerification: user.highestVerification,
      l2: latest ?? null,
    };
  }
}
