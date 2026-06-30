import { Injectable, NotFoundException } from '@nestjs/common';
import { prisma } from '@vouch/database';
import { StorageService } from '../storage/storage.service';
import { DecideDto } from './dto/decide.dto';

@Injectable()
export class AdminService {
  constructor(private readonly storage: StorageService) {}

  /** Pending L2 selfie reviews with short-lived signed image urls. */
  async pendingVerifications() {
    const rows = await prisma.verification.findMany({
      where: { level: 'L2_SELFIE', status: 'PENDING' },
      orderBy: { createdAt: 'asc' },
      select: {
        id: true,
        userId: true,
        evidenceRef: true,
        createdAt: true,
        user: { select: { profile: { select: { displayName: true, dob: true } } } },
      },
    });
    return Promise.all(
      rows.map(async (r) => ({
        id: r.id,
        userId: r.userId,
        displayName: r.user.profile?.displayName ?? null,
        createdAt: r.createdAt,
        selfieUrl: r.evidenceRef ? await this.storage.presignGet(r.evidenceRef) : null,
      })),
    );
  }

  /**
   * Approve or reject. On approve, upgrade the user to L2 (never downgrade).
   * The raw selfie is purged from R2 either way (DPDP minimization), and every
   * decision is written to the append-only audit log.
   */
  async decide(adminId: string, verificationId: string, dto: DecideDto) {
    const v = await prisma.verification.findUnique({ where: { id: verificationId } });
    if (!v || v.level !== 'L2_SELFIE') throw new NotFoundException('Verification not found');

    const approved = dto.decision === 'approve';

    await prisma.$transaction(async (tx) => {
      await tx.verification.update({
        where: { id: verificationId },
        data: {
          status: approved ? 'PASSED' : 'FAILED',
          reason: dto.reason ?? null,
          reviewedBy: adminId,
          decidedAt: new Date(),
          evidenceRef: null, // dereference the purged object
        },
      });
      if (approved) {
        await tx.user.update({
          where: { id: v.userId },
          data: { highestVerification: 'L2_SELFIE' },
        });
      }
      await tx.auditLog.create({
        data: {
          actorId: adminId,
          action: approved ? 'verification.approve' : 'verification.reject',
          entity: 'verification',
          entityId: verificationId,
          after: { status: approved ? 'PASSED' : 'FAILED', reason: dto.reason ?? null },
        },
      });
    });

    if (v.evidenceRef) {
      // best-effort purge; failure must not block the decision
      await this.storage.deleteObject(v.evidenceRef).catch(() => undefined);
    }

    return { id: verificationId, status: approved ? 'PASSED' : 'FAILED' };
  }
}
