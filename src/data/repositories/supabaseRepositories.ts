import { AppError } from '../../core/errorHandling/appError';
import type { Dream, DreamAnalysis, UserProfile } from '../../domain/models';
import type {
  DreamAnalysisRepositoryProtocol,
  DreamRepositoryProtocol,
  UserRepositoryProtocol,
} from '../../domain/protocols/repositories';
import type { SupabaseClientProviding } from '../../services/supabase/supabaseClientProvider';

/**
 * Skeleton Supabase repositories awaiting database migration and RLS deployment.
 * Never executes live queries until wired in a later phase.
 */
export class SupabaseDreamRepository implements DreamRepositoryProtocol {
  constructor(private readonly clientProvider: SupabaseClientProviding) {}

  async fetchDreams(): Promise<Dream[]> {
    this.clientProvider.requireClient();
    throw AppError.featureNotImplemented('Rüya listeleme (Supabase)');
  }

  async fetchDream(): Promise<Dream> {
    this.clientProvider.requireClient();
    throw AppError.featureNotImplemented('Rüya detayı (Supabase)');
  }

  async saveDream(): Promise<Dream> {
    this.clientProvider.requireClient();
    throw AppError.featureNotImplemented('Rüya kaydetme (Supabase)');
  }

  async deleteDream(): Promise<void> {
    this.clientProvider.requireClient();
    throw AppError.featureNotImplemented('Rüya silme (Supabase)');
  }

  async setFavorite(): Promise<void> {
    this.clientProvider.requireClient();
    throw AppError.featureNotImplemented('Favori güncelleme (Supabase)');
  }

  async fetchFavorites(): Promise<Dream[]> {
    this.clientProvider.requireClient();
    throw AppError.featureNotImplemented('Favori listesi (Supabase)');
  }
}

export class SupabaseDreamAnalysisRepository implements DreamAnalysisRepositoryProtocol {
  constructor(private readonly clientProvider: SupabaseClientProviding) {}

  async fetchAnalysis(): Promise<DreamAnalysis | null> {
    this.clientProvider.requireClient();
    throw AppError.featureNotImplemented('Rüya analizi getirme (Supabase)');
  }

  async saveAnalysis(): Promise<DreamAnalysis> {
    this.clientProvider.requireClient();
    throw AppError.featureNotImplemented('Rüya analizi kaydetme (Supabase)');
  }
}

export class SupabaseUserRepository implements UserRepositoryProtocol {
  constructor(private readonly clientProvider: SupabaseClientProviding) {}

  async fetchProfile(): Promise<UserProfile> {
    this.clientProvider.requireClient();
    throw AppError.featureNotImplemented('Profil getirme (Supabase)');
  }

  async updateProfile(): Promise<UserProfile> {
    this.clientProvider.requireClient();
    throw AppError.featureNotImplemented('Profil güncelleme (Supabase)');
  }
}
