import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { EventEmitter2 } from '@nestjs/event-emitter';
import {
  prisma,
  type InteractionTier,
  type SignalKey,
  type VerificationLevel,
} from '@vouch/database';
import {
  computeTrustScore,
  MODERATION,
  SIGNAL_CATALOG,
  TRUST,
  type ScoredSubmission,
} from '@vouch/shared';
import { InteractionService } from './interaction.service';

// Matches ModerationService's REPUTATION_LOW constant (decoupled via the bus).
const REPUTATION_LOW = 'reputation.low';

const TIER_RANK: Record<InteractionTier, number> = { NONE: 0, TIER1: 1, TIER2: 2 };

@Injectable()
export class ReputationService {
  constructor(
    private readonly interactions: InteractionService,
    private readonly events: EventEmitter2,
  ) {}

  private async match(matchId: string) {
    const m = await prisma.match.findUnique({
      where: { id: matchId },
      select: { userAId: true, userBId: true },
    });
    if (!m) throw new NotFoundException('Match not found');
    return m;
  }

  /** What the reviewer can do right now for this match. */
  async eligible(userId: string, matchId: string) {
    const m = await this.match(matchId);
    if (m.userAId !== userId && m.userBId !== userId)
      throw new ForbiddenException('Not your match');
    const otherId = m.userAId === userId ? m.userBId : m.userAId;

    const [tier, rec, counterpartProfile, counterpartTrust] = await Promise.all([
      this.interactions.tierFor(matchId),
      prisma.interactionRecord.findUnique({ where: { matchId } }),
      prisma.profile.findUnique({ where: { userId: otherId }, select: { displayName: true } }),
      this.trustFor(otherId),
    ]);

    const now = new Date();
    const windowOpen = !!rec?.reviewWindowClosesAt && now < rec.reviewWindowClosesAt;
    const alreadySubmitted = rec
      ? (await prisma.reputationSubmission.count({
          where: { interactionId: rec.id, reviewerId: userId },
        })) > 0
      : false;

    const eligibleSignals = (Object.keys(SIGNAL_CATALOG) as SignalKey[])
      .filter((k) => TIER_RANK[SIGNAL_CATALOG[k].minTier] <= TIER_RANK[tier])
      .map((k) => ({
        key: k,
        label: SIGNAL_CATALOG[k].label,
        polarity: SIGNAL_CATALOG[k].polarity,
      }));

    return {
      tier,
      windowOpen,
      alreadySubmitted,
      canReview: tier !== 'NONE' && windowOpen && !alreadySubmitted,
      metDeclared: !!rec?.metDeclaredAt,
      eligibleSignals,
      counterpart: {
        id: otherId,
        name: counterpartProfile?.displayName ?? '',
        trust: counterpartTrust,
      },
    };
  }

  /** Submit structured signals (double-blind, sealed until reveal). */
  async submit(userId: string, matchId: string, signals: SignalKey[]) {
    const m = await this.match(matchId);
    if (m.userAId !== userId && m.userBId !== userId)
      throw new ForbiddenException('Not your match');
    const subjectId = m.userAId === userId ? m.userBId : m.userAId;

    const rec = await prisma.interactionRecord.findUnique({ where: { matchId } });
    const tier = await this.interactions.tierFor(matchId);
    if (!rec || tier === 'NONE') throw new BadRequestException('No qualifying interaction yet');
    if (!rec.reviewWindowClosesAt || new Date() >= rec.reviewWindowClosesAt) {
      throw new BadRequestException('The review window has closed');
    }

    const already = await prisma.reputationSubmission.count({
      where: { interactionId: rec.id, reviewerId: userId },
    });
    if (already > 0) throw new BadRequestException('You already submitted for this interaction');

    for (const s of signals) {
      if (TIER_RANK[SIGNAL_CATALOG[s].minTier] > TIER_RANK[tier]) {
        throw new BadRequestException(`Signal ${s} requires a higher interaction tier`);
      }
    }

    const reviewer = await prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: { highestVerification: true },
    });
    const weight = TRUST.VERIFICATION_WEIGHT[reviewer.highestVerification as VerificationLevel];

    await prisma.reputationSubmission.createMany({
      data: signals.map((signalKey) => ({
        interactionId: rec.id,
        reviewerId: userId,
        subjectId,
        signalKey,
        tier,
        reviewerWeight: weight,
      })),
      skipDuplicates: true,
    });

    await this.maybeReveal(rec.id, m.userAId, m.userBId);
    return { submitted: true };
  }

  /** Reveal when BOTH parties have submitted; recompute affected scores. */
  private async maybeReveal(interactionId: string, userAId: string, userBId: string) {
    const reviewers = await prisma.reputationSubmission.findMany({
      where: { interactionId },
      distinct: ['reviewerId'],
      select: { reviewerId: true },
    });
    if (reviewers.length < 2) return; // still sealed (double-blind)

    await prisma.reputationSubmission.updateMany({
      where: { interactionId, sealed: true },
      data: { sealed: false, revealedAt: new Date() },
    });
    await Promise.all([this.recompute(userAId), this.recompute(userBId)]);
  }

  /** Recompute + persist a user's trust score from their revealed signals. */
  async recompute(userId: string) {
    const subs = await prisma.reputationSubmission.findMany({
      where: { subjectId: userId, sealed: false },
      select: { signalKey: true, reviewerId: true, reviewerWeight: true, createdAt: true },
    });

    const scored: ScoredSubmission[] = subs.map((s) => ({
      signalKey: s.signalKey,
      polarity: SIGNAL_CATALOG[s.signalKey].polarity,
      reviewerId: s.reviewerId,
      reviewerVerifWeight: s.reviewerWeight,
      createdAt: s.createdAt,
    }));

    const result = computeTrustScore(scored);

    // Positive badges: a positive signal earns a badge with enough distinct reviewers.
    const bySignal = new Map<SignalKey, Set<string>>();
    for (const s of subs) {
      if (SIGNAL_CATALOG[s.signalKey].polarity !== 'POSITIVE') continue;
      const set = bySignal.get(s.signalKey) ?? new Set<string>();
      set.add(s.reviewerId);
      bySignal.set(s.signalKey, set);
    }
    const badges = [...bySignal.entries()]
      .filter(
        ([k, reviewers]) =>
          SIGNAL_CATALOG[k].publicDisplay && reviewers.size >= TRUST.MIN_REVIEWERS_FOR_BADGE,
      )
      .map(([k]) => k);

    await prisma.$transaction([
      prisma.trustScore.upsert({
        where: { userId },
        create: {
          userId,
          score: result.score,
          confidence: result.confidence,
          displayState: result.displayState,
          positiveBadges: badges,
          visibilityModifier: result.visibilityModifier,
          positiveMass: result.positiveMass,
          negativeMass: result.negativeMass,
          lastComputedAt: new Date(),
        },
        update: {
          score: result.score,
          confidence: result.confidence,
          displayState: result.displayState,
          positiveBadges: badges,
          visibilityModifier: result.visibilityModifier,
          positiveMass: result.positiveMass,
          negativeMass: result.negativeMass,
          lastComputedAt: new Date(),
        },
      }),
      prisma.trustScoreHistory.create({
        data: { userId, score: result.score, confidence: result.confidence, reason: 'recompute' },
      }),
    ]);

    // A confidently low score opens a moderation case (human review, no auto-penalty).
    if (result.displayState === 'SCORED' && result.score < MODERATION.SCORE_THRESHOLD) {
      this.events.emit(REPUTATION_LOW, { userId });
    }

    return result;
  }

  /** Public-facing trust for a user (never exposes the rater or raw negatives). */
  async trustFor(userId: string): Promise<{ displayState: string; badges: SignalKey[] }> {
    const ts = await prisma.trustScore.findUnique({
      where: { userId },
      select: { displayState: true, positiveBadges: true },
    });
    if (!ts) return { displayState: 'BUILDING', badges: [] };
    return { displayState: ts.displayState, badges: ts.positiveBadges };
  }

  /** The signed-in user's own view (may include their numeric score as insight). */
  async myTrust(userId: string) {
    const ts = await prisma.trustScore.findUnique({ where: { userId } });
    if (!ts) {
      return { displayState: 'BUILDING', badges: [] as SignalKey[], score: null, confidence: 0 };
    }
    return {
      displayState: ts.displayState,
      badges: ts.positiveBadges,
      score: ts.displayState === 'SCORED' ? ts.score : null,
      confidence: ts.confidence,
    };
  }

  /**
   * Nightly: close lapsed windows (reveal whatever was submitted) and recompute
   * everyone with revealed signals — this re-applies recency decay (τ=365d).
   */
  @Cron(CronExpression.EVERY_DAY_AT_3AM)
  async nightlyMaintenance() {
    // Reveal sealed submissions whose window has closed (one-sided allowed).
    const lapsed = await prisma.interactionRecord.findMany({
      where: { reviewWindowClosesAt: { lt: new Date() }, submissions: { some: { sealed: true } } },
      select: { id: true },
    });
    for (const rec of lapsed) {
      await prisma.reputationSubmission.updateMany({
        where: { interactionId: rec.id, sealed: true },
        data: { sealed: false, revealedAt: new Date() },
      });
    }

    const subjects = await prisma.reputationSubmission.findMany({
      where: { sealed: false },
      distinct: ['subjectId'],
      select: { subjectId: true },
    });
    for (const s of subjects) {
      await this.recompute(s.subjectId).catch(() => undefined);
    }
  }
}
