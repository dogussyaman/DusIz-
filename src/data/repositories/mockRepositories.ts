import { AppError } from '../../core/errorHandling/appError';
import type { Dream, DreamAnalysis, UserProfile } from '../../domain/models';
import type {
  DreamAnalysisRepositoryProtocol,
  DreamRepositoryProtocol,
  StorageServiceProtocol,
  UserRepositoryProtocol,
} from '../../domain/protocols/repositories';

/**
 * In-memory mock repositories used when Supabase is not configured.
 * Never fabricates real user data or pretends backend persistence succeeded.
 */
export class MockDreamRepository implements DreamRepositoryProtocol {
  private readonly dreams = new Map<string, Dream>();
  private readonly favoriteIds = new Set<string>();

  constructor(initialDreams: Dream[] = []) {
    for (const dream of initialDreams) {
      this.dreams.set(dream.id, dream);
      if (dream.isFavorite) {
        this.favoriteIds.add(dream.id);
      }
    }
  }

  async fetchDreams(userId: string): Promise<Dream[]> {
    return [...this.dreams.values()]
      .filter((d) => d.userId === userId)
      .map((d) => ({ ...d, isFavorite: this.favoriteIds.has(d.id) }))
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  }

  async fetchDream(id: string): Promise<Dream> {
    const dream = this.dreams.get(id);
    if (!dream) {
      throw AppError.notFound();
    }
    return { ...dream, isFavorite: this.favoriteIds.has(id) };
  }

  async saveDream(dream: Dream): Promise<Dream> {
    this.dreams.set(dream.id, dream);
    if (dream.isFavorite) {
      this.favoriteIds.add(dream.id);
    } else {
      this.favoriteIds.delete(dream.id);
    }
    return dream;
  }

  async deleteDream(id: string): Promise<void> {
    this.dreams.delete(id);
    this.favoriteIds.delete(id);
  }

  async setFavorite(dreamId: string, userId: string, isFavorite: boolean): Promise<void> {
    const existing = this.dreams.get(dreamId);
    if (!existing || existing.userId !== userId) {
      throw AppError.notFound();
    }
    if (isFavorite) {
      this.favoriteIds.add(dreamId);
    } else {
      this.favoriteIds.delete(dreamId);
    }
  }

  async fetchFavorites(userId: string): Promise<Dream[]> {
    const all = await this.fetchDreams(userId);
    return all.filter((d) => d.isFavorite);
  }
}

export class MockDreamAnalysisRepository implements DreamAnalysisRepositoryProtocol {
  private readonly analyses = new Map<string, DreamAnalysis>();

  async fetchAnalysis(dreamId: string): Promise<DreamAnalysis | null> {
    return this.analyses.get(dreamId) ?? null;
  }

  async saveAnalysis(analysis: DreamAnalysis): Promise<DreamAnalysis> {
    this.analyses.set(analysis.dreamId, analysis);
    return analysis;
  }
}

export class MockUserRepository implements UserRepositoryProtocol {
  private readonly profiles = new Map<string, UserProfile>();

  async fetchProfile(userId: string): Promise<UserProfile> {
    const profile = this.profiles.get(userId);
    if (!profile) {
      throw AppError.notFound();
    }
    return profile;
  }

  async updateProfile(profile: UserProfile): Promise<UserProfile> {
    this.profiles.set(profile.id, profile);
    return profile;
  }
}

export class MockStorageService implements StorageServiceProtocol {
  async uploadAvatar(): Promise<string> {
    throw AppError.notConfigured('Supabase Storage');
  }

  async deleteAvatar(): Promise<void> {
    throw AppError.notConfigured('Supabase Storage');
  }
}
