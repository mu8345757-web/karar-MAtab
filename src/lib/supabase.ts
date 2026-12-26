import { createClient, SupabaseClient } from '@supabase/supabase-js';

declare global {
  interface Window {
    __KARAR_ENV__?: {
      supabaseUrl?: string;
      supabaseAnonKey?: string;
    };
  }
}

const FALLBACK_PUBLIC_SUPABASE_URL = 'https://esnwsvxpkztdkezcgjtk.supabase.co';
const FALLBACK_PUBLIC_SUPABASE_KEY =
  'sb_publishable_CSgON6Dml6iaak5PfA-0QA_7ROG-iis';

function readRuntimeOrBuildConfig() {
  const winEnv = typeof window !== 'undefined' ? window.__KARAR_ENV__ : undefined;

  const rawUrl = (
    winEnv?.supabaseUrl ||
    (import.meta.env.VITE_SUPABASE_URL as string | undefined) ||
    FALLBACK_PUBLIC_SUPABASE_URL
  ).trim();

  const rawAnonKey = (
    winEnv?.supabaseAnonKey ||
    (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) ||
    (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined) ||
    FALLBACK_PUBLIC_SUPABASE_KEY
  ).trim();

  const looksValidUrl =
    /^https?:\/\//i.test(rawUrl) && !rawUrl.includes('YOUR_PROJECT_ID');
  const looksValidKey =
    rawAnonKey.length > 20 && !rawAnonKey.includes('YOUR_SUPABASE_ANON_KEY');

  return {
    url: looksValidUrl ? rawUrl : '',
    anonKey: looksValidKey ? rawAnonKey : '',
    configured: Boolean(looksValidUrl && looksValidKey),
  };
}

let cachedClient: SupabaseClient | null = null;
let configPromise: Promise<SupabaseClient | null> | null = null;

function initSyncClient(): SupabaseClient | null {
  if (cachedClient) return cachedClient;
  const cfg = readRuntimeOrBuildConfig();
  if (!cfg.configured) return null;
  cachedClient = createClient(cfg.url, cfg.anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      storage: typeof window !== 'undefined' ? window.localStorage : undefined,
      storageKey: 'karar-matab-auth-session',
    },
  });
  return cachedClient;
}

export const supabase: SupabaseClient | null = initSyncClient();
export const isSupabaseConfigured = Boolean(supabase);

export async function getSupabaseClient(): Promise<SupabaseClient | null> {
  const existing = initSyncClient();
  if (existing) return existing;
  if (typeof window === 'undefined') return null;

  if (!configPromise) {
    configPromise = fetch('/api/config', { cache: 'no-store' })
      .then(async (res) => {
        if (!res.ok) return null;
        const json = (await res.json()) as {
          supabaseUrl?: string;
          supabaseAnonKey?: string;
          configured?: boolean;
        };
        if (json.configured && json.supabaseUrl && json.supabaseAnonKey) {
          window.__KARAR_ENV__ = {
            supabaseUrl: json.supabaseUrl,
            supabaseAnonKey: json.supabaseAnonKey,
          };
          return initSyncClient();
        }
        return null;
      })
      .catch(() => null)
      .finally(() => {
        if (!cachedClient) {
          configPromise = null;
        }
      });
  }

  return configPromise;
}
