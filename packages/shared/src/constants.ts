/**
 * Vouch domain constants — single source of truth for product rules.
 * Mirrors the locked MVP decisions. Backend + frontend both import from here.
 */

import { SignalKey, SignalPolarity } from './enums';

// ---- Signal catalog (the ONLY structured "about-others" vocabulary) ----
// No free text about another person exists anywhere in the product.
export interface SignalMeta {
  polarity: SignalPolarity;
  /** publicly shown as a badge (positives only) */
  publicDisplay: boolean;
  label: string;
  /** minimum interaction tier required to submit this signal */
  minTier: 'TIER1' | 'TIER2';
}

export const SIGNAL_CATALOG: Record<SignalKey, SignalMeta> = {
  // POSITIVE — shown publicly once confidence threshold is met
  RESPECTFUL: { polarity: 'POSITIVE', publicDisplay: true, label: 'Respectful', minTier: 'TIER1' },
  GOOD_COMMUNICATION: {
    polarity: 'POSITIVE',
    publicDisplay: true,
    label: 'Good Communication',
    minTier: 'TIER1',
  },
  HONEST_PROFILE: {
    polarity: 'POSITIVE',
    publicDisplay: true,
    label: 'Honest Profile',
    minTier: 'TIER2',
  },
  SERIOUS_INTENTIONS: {
    polarity: 'POSITIVE',
    publicDisplay: true,
    label: 'Serious Intentions',
    minTier: 'TIER2',
  },
  // NEGATIVE — NEVER shown publicly. Internal score + ranking + moderation only.
  GHOSTING: { polarity: 'NEGATIVE', publicDisplay: false, label: 'Ghosted', minTier: 'TIER1' },
  MISLEADING_PROFILE: {
    polarity: 'NEGATIVE',
    publicDisplay: false,
    label: 'Misleading Profile',
    minTier: 'TIER2',
  },
  SPAM: { polarity: 'NEGATIVE', publicDisplay: false, label: 'Spam Behaviour', minTier: 'TIER1' },
};

export const PUBLIC_BADGES: SignalKey[] = (Object.keys(SIGNAL_CATALOG) as SignalKey[]).filter(
  (k) => SIGNAL_CATALOG[k].publicDisplay,
);

// ---- Interaction gating (system-verified; no mutual-consent loophole) ----
export const INTERACTION = {
  TIER1_MIN_MESSAGES: 20,
  TIER1_MIN_HOURS: 24,
  /** silent-verification window after a one-sided "We Met" declaration */
  MET_OBJECTION_WINDOW_HOURS: 48,
  /** double-blind review window once an interaction qualifies */
  REVIEW_WINDOW_DAYS: 7,
} as const;

// ---- Matching / opener rules (mode-aware) ----
export const MATCH_RULES = {
  DATING: { openerRule: 'WOMEN_FIRST', expiryHours: 24 },
  RELATIONSHIP: { openerRule: 'EITHER_PARTY', expiryHours: 72 },
  MARRIAGE: { openerRule: 'EITHER_PARTY', expiryHours: 72 },
} as const;

// ---- Manual moderation triggers (no ML in MVP) ----
export const MODERATION = {
  REPORTS_TO_OPEN_CASE: 3, // N reports on a user auto-opens a case
  SCORE_THRESHOLD: 40, // internal score below this opens a case
} as const;

// ---- Freemium limits (single PREMIUM tier) ----
export const PLAN_LIMITS = {
  FREE: { dailyLikes: 15, seeWhoLikedYou: false, advancedFilters: false },
  PREMIUM: { dailyLikes: Infinity, seeWhoLikedYou: true, advancedFilters: true },
} as const;

// ---- Eligibility ----
export const AGE = { MIN: 21, MAX: 40 } as const;

// ---- DPDP retention ----
export const RETENTION = {
  INACTIVE_ACCOUNT_MONTHS: 24,
  MESSAGE_RETENTION_DAYS: 365, // configurable
} as const;

export const APP_NAME = 'Vouch'; // working name — single place to rename later
