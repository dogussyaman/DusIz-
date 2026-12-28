import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import {
  isSupabaseConfigured,
  type AppEnvironment,
} from '../../core/config/appEnvironment';
import { AppError } from '../../core/errorHandling/appError';
import type { LoggingProtocol } from '../../core/utilities/privacySafeLogger';

export interface SupabaseClientProviding {
  readonly isConfigured: boolean;
  requireClient(): SupabaseClient;
}

/**
 * Manages lazy initialization of the Supabase JS client.
 * Never crashes when EXPO_PUBLIC_SUPABASE_URL / KEY are absent.
 */
export class SupabaseClientProvider implements SupabaseClientProviding {
  private readonly client: SupabaseClient | null;

  constructor(environment: AppEnvironment, logger: LoggingProtocol) {
    if (
      !isSupabaseConfigured(environment) ||
      !environment.supabaseUrl ||
      !environment.supabaseAnonKey
    ) {
      this.client = null;
      logger.info('Supabase client left uninitialized (missing credentials).', 'Supabase');
      return;
    }

    this.client = createClient(environment.supabaseUrl, environment.supabaseAnonKey, {
      auth: {
        persistSession: false, // Will be wired to expo-secure-store in Auth phase
        autoRefreshToken: false,
      },
    });
    logger.info('Supabase client configured successfully.', 'Supabase');
  }

  get isConfigured(): boolean {
    return this.client !== null;
  }

  requireClient(): SupabaseClient {
    if (!this.client) {
      throw AppError.notConfigured('Supabase');
    }
    return this.client;
  }
}
