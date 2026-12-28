import {
  isSupabaseConfigured,
  loadAppEnvironment,
  usesMockServices,
  type AppEnvironment,
} from '@/core/config/appEnvironment';
import { AppConstants } from '@/core/constants/appConstants';
import { createDependencies } from '@/di/DependencyProvider';
import { MockAuthenticationService } from '@/services/supabase/authAndStorageServices';
import { SQLiteDreamRepository } from '@/data/repositories/sqliteDreamRepository';

describe('AppEnvironment & DependencyProvider', () => {
  it('treats missing credentials as unconfigured and enables mock mode', () => {
    const env: AppEnvironment = {
      kind: 'development',
      brandDisplayName: AppConstants.brand.defaultDisplayName,
      supabaseUrl: null,
      supabaseAnonKey: null,
    };

    expect(isSupabaseConfigured(env)).toBe(false);
    expect(usesMockServices(env)).toBe(true);
  });

  it('rejects placeholder keys', () => {
    const env: AppEnvironment = {
      kind: 'development',
      brandDisplayName: AppConstants.brand.defaultDisplayName,
      supabaseUrl: 'https://example.supabase.co',
      supabaseAnonKey: 'PLACEHOLDER_KEY',
    };

    expect(isSupabaseConfigured(env)).toBe(false);
  });

  it('rejects insecure http URLs in production', () => {
    const env: AppEnvironment = {
      kind: 'production',
      brandDisplayName: AppConstants.brand.defaultDisplayName,
      supabaseUrl: 'http://example.supabase.co',
      supabaseAnonKey: 'public-anon-value',
    };

    expect(isSupabaseConfigured(env)).toBe(false);
  });

  it('accepts valid https URL and public key in production', () => {
    const env: AppEnvironment = {
      kind: 'production',
      brandDisplayName: AppConstants.brand.defaultDisplayName,
      supabaseUrl: 'https://project.supabase.co',
      supabaseAnonKey: 'public-anon-value',
    };

    expect(isSupabaseConfigured(env)).toBe(true);
    expect(usesMockServices(env)).toBe(false);
  });

  it('loads default display name safely when env vars are absent', () => {
    const env = loadAppEnvironment({});
    expect(env.kind).toBe('development');
    expect(env.brandDisplayName).toBe(AppConstants.brand.defaultDisplayName);
    expect(isSupabaseConfigured(env)).toBe(false);
  });

  it('wires mock repositories when Supabase is unconfigured', () => {
    const deps = createDependencies(loadAppEnvironment({}));
    expect(deps.isMockMode).toBe(true);
    expect(deps.supabaseProvider.isConfigured).toBe(false);
    expect(deps.authService).toBeInstanceOf(MockAuthenticationService);
    expect(deps.dreamRepository).toBeInstanceOf(SQLiteDreamRepository);
  });
});
