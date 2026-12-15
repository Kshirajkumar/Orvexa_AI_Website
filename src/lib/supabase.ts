import type { SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = __SUPABASE_URL__.trim();
const supabasePublishableKey = __SUPABASE_PUBLISHABLE_KEY__.trim();

/** True when public env config exists — cheap check, loads no library code. */
export const isSupabaseConfigured = Boolean(supabaseUrl && supabasePublishableKey);

let clientPromise: Promise<SupabaseClient | null> | undefined;

/**
 * Lazily loads supabase-js (218KB) only when a route actually needs it
 * (password reset). The landing page never calls this, so its visitors
 * never download the library.
 */
export function loadSupabase(): Promise<SupabaseClient | null> {
  clientPromise ??= import('@supabase/supabase-js').then(({ createClient }) =>
    isSupabaseConfigured ? createClient(supabaseUrl, supabasePublishableKey) : null,
  );
  return clientPromise;
}
