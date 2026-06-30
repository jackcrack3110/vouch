import type { UserRole, UserStatus, VerificationLevel } from '@vouch/database';

/** The authenticated principal attached to each request by AuthGuard. */
export interface AuthUser {
  id: string; // == Supabase auth uid
  role: UserRole;
  status: UserStatus;
  highestVerification: VerificationLevel;
  phone?: string;
}

declare module 'express' {
  // eslint-disable-next-line @typescript-eslint/no-empty-interface
  interface Request {
    user?: AuthUser;
  }
}
