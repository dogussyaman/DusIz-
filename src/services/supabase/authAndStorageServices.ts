import { AppError } from '../../core/errorHandling/appError';
import type { LoggingProtocol } from '../../core/utilities/privacySafeLogger';
import type { UserProfile } from '../../domain/models';
import type { StorageServiceProtocol } from '../../domain/protocols/repositories';
import type { SupabaseClientProviding } from './supabaseClientProvider';

export interface AuthenticationServiceProtocol {
  currentUser(): Promise<UserProfile | null>;
  signIn(email: string, password: string): Promise<UserProfile>;
  signUp(email: string, password: string, displayName?: string): Promise<UserProfile>;
  signOut(): Promise<void>;
}

export class MockAuthenticationService implements AuthenticationServiceProtocol {
  async currentUser(): Promise<UserProfile | null> {
    return null;
  }

  async signIn(): Promise<UserProfile> {
    throw AppError.notConfigured('Kimlik Doğrulama');
  }

  async signUp(): Promise<UserProfile> {
    throw AppError.notConfigured('Kimlik Doğrulama');
  }

  async signOut(): Promise<void> {
    throw AppError.notConfigured('Kimlik Doğrulama');
  }
}

export class SupabaseAuthenticationService implements AuthenticationServiceProtocol {
  constructor(
    private readonly clientProvider: SupabaseClientProviding,
    private readonly logger: LoggingProtocol,
  ) {}

  async currentUser(): Promise<UserProfile | null> {
    if (!this.clientProvider.isConfigured) {
      return null;
    }
    this.logger.info('Supabase auth session check requested (skeleton).', 'Supabase');
    return null;
  }

  async signIn(): Promise<UserProfile> {
    this.clientProvider.requireClient();
    throw AppError.featureNotImplemented('Giriş Yapma (Supabase Auth)');
  }

  async signUp(): Promise<UserProfile> {
    this.clientProvider.requireClient();
    throw AppError.featureNotImplemented('Kayıt Olma (Supabase Auth)');
  }

  async signOut(): Promise<void> {
    this.clientProvider.requireClient();
    throw AppError.featureNotImplemented('Çıkış Yapma (Supabase Auth)');
  }
}

export class SupabaseStorageService implements StorageServiceProtocol {
  constructor(private readonly clientProvider: SupabaseClientProviding) {}

  async uploadAvatar(): Promise<string> {
    this.clientProvider.requireClient();
    throw AppError.featureNotImplemented('Profil fotoğrafı yükleme (Supabase Storage)');
  }

  async deleteAvatar(): Promise<void> {
    this.clientProvider.requireClient();
    throw AppError.featureNotImplemented('Profil fotoğrafı silme (Supabase Storage)');
  }
}
