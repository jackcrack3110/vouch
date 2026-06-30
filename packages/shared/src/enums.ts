/**
 * String-literal enums mirrored from the Prisma schema so the frontend (which
 * does not import Prisma) can share the exact same values. Keep in sync with
 * packages/database/prisma/schema.prisma.
 */

export const SignalKey = {
  RESPECTFUL: 'RESPECTFUL',
  HONEST_PROFILE: 'HONEST_PROFILE',
  SERIOUS_INTENTIONS: 'SERIOUS_INTENTIONS',
  GOOD_COMMUNICATION: 'GOOD_COMMUNICATION',
  GHOSTING: 'GHOSTING',
  MISLEADING_PROFILE: 'MISLEADING_PROFILE',
  SPAM: 'SPAM',
} as const;
export type SignalKey = (typeof SignalKey)[keyof typeof SignalKey];

export type SignalPolarity = 'POSITIVE' | 'NEGATIVE';

export const Intent = {
  DATING: 'DATING',
  RELATIONSHIP: 'RELATIONSHIP',
  MARRIAGE: 'MARRIAGE',
} as const;
export type Intent = (typeof Intent)[keyof typeof Intent];

export const Gender = { MALE: 'MALE', FEMALE: 'FEMALE' } as const;
export type Gender = (typeof Gender)[keyof typeof Gender];

export const VerificationLevel = {
  L1_PHONE: 'L1_PHONE',
  L2_SELFIE: 'L2_SELFIE',
  L3_GOV_ID: 'L3_GOV_ID',
} as const;
export type VerificationLevel = (typeof VerificationLevel)[keyof typeof VerificationLevel];

export const ReportCategory = {
  HARASSMENT: 'HARASSMENT',
  ABUSE: 'ABUSE',
  FRAUD_SCAM: 'FRAUD_SCAM',
  CATFISH_FAKE: 'CATFISH_FAKE',
  INAPPROPRIATE_CONTENT: 'INAPPROPRIATE_CONTENT',
  OTHER: 'OTHER',
} as const;
export type ReportCategory = (typeof ReportCategory)[keyof typeof ReportCategory];

export const SubPlan = { FREE: 'FREE', PREMIUM: 'PREMIUM' } as const;
export type SubPlan = (typeof SubPlan)[keyof typeof SubPlan];
