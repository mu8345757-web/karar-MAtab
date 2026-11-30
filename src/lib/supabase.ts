import { createClient, SupabaseClient } from '@supabase/supabase-js';

const rawUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ?? '';
const rawAnonKey =
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ?? '';

const looksValidUrl =
  /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(rawUrl) ||
  (/^https?:\/\//i.test(rawUrl) && !rawUrl.includes('YOUR_PROJECT_ID'));

const looksValidKey =
  rawAnonKey.length > 20 && !rawAnonKey.includes('YOUR_SUPABASE_ANON_KEY');

export const isSupabaseConfigured = Boolean(looksValidUrl && looksValidKey);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(rawUrl, rawAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;
