/**
 * Vouch Trust-Score engine — MVP (locked constants).
 *
 * Philosophy (locked): reward trustworthiness, do not publicly shame.
 *  - Negative signals are NEVER displayed publicly. They only lower the
 *    internal score + ranking and can trigger manual moderation.
 *  - New users get strong benefit of the doubt (high prior).
 *  - Old behavior fades (recency decay); reputation must be re-earned.
 *  - NOT a raw average: Bayesian-smoothed + confidence-gated display.
 *  - No graph/ring detection or ML in MVP.
 *
 * Locked constants (approved by founder):
 *   m (neutral prior)        = 0.75
 *   α (prior strength)       = 10
 *   τ (decay constant)       = 365 days
 *   C_min (confidence gate)  = 0.30
 */

export const TRUST = {
  NEUTRAL_PRIOR: 0.75, // m
  PRIOR_STRENGTH: 10, // α
  DECAY_TAU_DAYS: 365, // τ
  CONFIDENCE_THRESHOLD: 0.3, // C_min — below this, show "Building Reputation"
  CONFIDENCE_K: 8, // confidence growth rate vs interaction volume
  MIN_REVIEWERS_FOR_BADGE: 3, // distinct reviewers before a positive badge shows
  VERIFICATION_WEIGHT: {
    L1_PHONE: 0.8,
    L2_SELFIE: 1.0,
    L3_GOV_ID: 1.2, // future
  },
} as const;

const DAY_MS = 24 * 60 * 60 * 1000;

export type TrustDisplayState = 'BUILDING' | 'SCORED';

export interface ScoredSubmission {
  signalKey: string;
  polarity: 'POSITIVE' | 'NEGATIVE';
  reviewerId: string;
  /** weight snapshot from verification level at submission time (0.8 / 1.0 / 1.2) */
  reviewerVerifWeight: number;
  /** when the submission was made */
  createdAt: Date;
}

export interface TrustScoreResult {
  /** 0–100 internal score */
  score: number;
  /** 0–1 confidence */
  confidence: number;
  displayState: TrustDisplayState;
  /** P — weighted positive mass */
  positiveMass: number;
  /** N — weighted negative mass */
  negativeMass: number;
  /** ranking multiplier (negatives reduce reach; never shown as a number) */
  visibilityModifier: number;
}

/** recency weight: exp(-Δt / τ). τ = 365 days. */
export function recencyWeight(createdAt: Date, now: Date = new Date()): number {
  const ageDays = Math.max(0, (now.getTime() - createdAt.getTime()) / DAY_MS);
  return Math.exp(-ageDays / TRUST.DECAY_TAU_DAYS);
}

/**
 * Compute a user's trust score from their received submissions.
 * Pure function — no I/O. Called by the reputation worker (Sprint 4).
 */
export function computeTrustScore(
  submissions: ScoredSubmission[],
  now: Date = new Date(),
): TrustScoreResult {
  let P = 0;
  let N = 0;
  const reviewers = new Set<string>();

  for (const s of submissions) {
    const w = s.reviewerVerifWeight * recencyWeight(s.createdAt, now);
    if (s.polarity === 'POSITIVE') P += w;
    else N += w;
    reviewers.add(s.reviewerId);
  }

  const { NEUTRAL_PRIOR: m, PRIOR_STRENGTH: a, CONFIDENCE_K: k } = TRUST;

  // Bayesian-smoothed raw score in [0,1]; with few signals -> m (neutral).
  const raw = (P + a * m) / (P + N + a);
  const score = Math.round(100 * raw);

  // Confidence grows with volume, dampened by reviewer diversity.
  const total = P + N;
  const baseConfidence = 1 - Math.exp(-total / k);
  const diversity = submissions.length > 0 ? reviewers.size / submissions.length : 0;
  const confidence = Number((baseConfidence * diversity).toFixed(4));

  const displayState: TrustDisplayState =
    confidence < TRUST.CONFIDENCE_THRESHOLD ? 'BUILDING' : 'SCORED';

  // Visibility modifier: positives lift, negatives + flags reduce reach.
  // Clamped to [0.3, 1.5]. Never surfaced as a number to users.
  const denom = total + a;
  const pNorm = denom > 0 ? P / denom : 0;
  const nNorm = denom > 0 ? N / denom : 0;
  const visibilityModifier = clamp(1 + 0.5 * pNorm - 0.8 * nNorm, 0.3, 1.5);

  return {
    score,
    confidence,
    displayState,
    positiveMass: Number(P.toFixed(4)),
    negativeMass: Number(N.toFixed(4)),
    visibilityModifier: Number(visibilityModifier.toFixed(4)),
  };
}

function clamp(x: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, x));
}
