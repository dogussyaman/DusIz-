import { AppConstants } from '../constants/appConstants';

export type AppEnvironmentKind = 'development' | 'staging' | 'production';

export interface AppEnvironment {
  kind: AppEnvironmentKind;
  brandDisplayName: string;
  supabaseUrl: string | null;
  supabaseAnonKey: string | null;
}

export function isSupabaseConfigured(env: AppEnvironment): boolean {
  if (!env.supabaseUrl || !env.supabaseAnonKey) {
    return false;
  }

  const trimmedKey = env.supabaseAnonKey.trim();
  if (!trimmedKey || trimmedKey.includes('PLACEHOLDER')) {
    return false;
  }

  try {
    const parsed = new URL(env.supabaseUrl.trim());
    const allowedSchemes = env.kind === 'production' ? ['https:'] : ['http:', 'https:'];
    return allowedSchemes.includes(parsed.protocol.toLowerCase()) && parsed.hostname.length > 0;
  } catch {
    return false;
  }
}

export function usesMockServices(env: AppEnvironment): boolean {
  return !isSupabaseConfigured(env);
}

/**
 * Loads safe public runtime configuration from EXPO_PUBLIC_* variables.
 * Never crashes when Supabase keys are missing or left empty.
 */
export function loadAppEnvironment(
  source: Record<string, string | undefined> = process.env,
): AppEnvironment {
  const rawKind = (source.EXPO_PUBLIC_APP_ENVIRONMENT ?? 'development').trim().toLowerCase();
  const kind: AppEnvironmentKind =
    rawKind === 'production' || rawKind === 'staging' ? rawKind : 'development';

  const brandDisplayName =
    source.EXPO_PUBLIC_APP_DISPLAY_NAME?.trim() || AppConstants.brand.defaultDisplayName;

  const supabaseUrl = source.EXPO_PUBLIC_SUPABASE_URL?.trim() || null;
  const supabaseAnonKey = source.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim() || null;

  return {
    kind,
    brandDisplayName,
    supabaseUrl,
    supabaseAnonKey,
  };
}
