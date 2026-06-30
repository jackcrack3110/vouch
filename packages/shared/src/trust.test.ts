import { describe, expect, it } from 'vitest';
import { computeTrustScore, TRUST, type ScoredSubmission } from './trust';

const sub = (over: Partial<ScoredSubmission>): ScoredSubmission => ({
  signalKey: 'RESPECTFUL',
  polarity: 'POSITIVE',
  reviewerId: crypto.randomUUID(),
  reviewerVerifWeight: 1.0,
  createdAt: new Date(),
  ...over,
});

describe('computeTrustScore', () => {
  it('gives new users strong benefit of the doubt (prior m=0.75) and BUILDING state', () => {
    const r = computeTrustScore([]);
    expect(r.score).toBe(75);
    expect(r.confidence).toBe(0);
    expect(r.displayState).toBe('BUILDING');
  });

  it('stays BUILDING with very few signals', () => {
    const r = computeTrustScore([sub({}), sub({})]);
    expect(r.displayState).toBe('BUILDING');
    expect(r.confidence).toBeLessThan(TRUST.CONFIDENCE_THRESHOLD);
  });

  it('reaches SCORED with enough diverse positive signals', () => {
    const subs = Array.from({ length: 12 }, () => sub({}));
    const r = computeTrustScore(subs);
    expect(r.displayState).toBe('SCORED');
    expect(r.score).toBeGreaterThan(75);
  });

  it('negatives lower the score and the visibility modifier', () => {
    const subs = [
      ...Array.from({ length: 6 }, () => sub({})),
      ...Array.from({ length: 6 }, () => sub({ polarity: 'NEGATIVE', signalKey: 'GHOSTING' })),
    ];
    const r = computeTrustScore(subs);
    expect(r.score).toBeLessThan(75);
    expect(r.visibilityModifier).toBeLessThan(1);
  });

  it('applies recency decay (old positives count less than fresh ones)', () => {
    const old = new Date(Date.now() - 365 * 24 * 60 * 60 * 1000); // τ ago
    const fresh = computeTrustScore(Array.from({ length: 10 }, () => sub({})));
    const aged = computeTrustScore(Array.from({ length: 10 }, () => sub({ createdAt: old })));
    expect(aged.score).toBeLessThan(fresh.score);
  });

  it('reviewer diversity dampens confidence (one person stacking signals)', () => {
    const oneReviewer = 'same-reviewer';
    const stacked = computeTrustScore(
      Array.from({ length: 10 }, () => sub({ reviewerId: oneReviewer })),
    );
    const diverse = computeTrustScore(Array.from({ length: 10 }, () => sub({})));
    expect(stacked.confidence).toBeLessThan(diverse.confidence);
  });
});
