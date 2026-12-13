import { createClient } from '@supabase/supabase-js';

// Server-only: uses the service-role key, which must NEVER be exposed to the browser.
export function db() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error('Supabase is not configured');
  return createClient(url, key, { auth: { persistSession: false } });
}
