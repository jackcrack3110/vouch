import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!url || !anonKey) {
  // Surfaced early in dev so misconfiguration is obvious.
  // eslint-disable-next-line no-console
  console.warn('Supabase env not set — auth will not work until VITE_SUPABASE_* are configured.');
}

/** Single Supabase client. Handles phone OTP, session persistence, refresh. */
export const supabase = createClient(url ?? '', anonKey ?? '', {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    // true so the magic-link tokens in the redirect URL hash are consumed.
    detectSessionInUrl: true,
  },
});
