import jwt from 'jsonwebtoken';

/**
 * Claims we rely on from a Supabase Auth access token.
 * Supabase signs access tokens with the project's JWT secret (HS256 by
 * default). We verify locally — no network round-trip per request.
 */
export interface SupabaseJwtClaims {
  sub: string; // auth user id (UUID)
  phone?: string;
  email?: string;
  role?: string; // supabase role, e.g. "authenticated"
  exp: number;
}

export function verifySupabaseJwt(token: string, secret: string): SupabaseJwtClaims {
  const decoded = jwt.verify(token, secret, { algorithms: ['HS256'] });
  if (typeof decoded === 'string' || !decoded.sub) {
    throw new Error('Malformed token');
  }
  return decoded as unknown as SupabaseJwtClaims;
}
