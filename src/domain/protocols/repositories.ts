import type { Dream, DreamAnalysis, UserProfile } from '../models';

export interface DreamRepositoryProtocol {
  fetchDreams(userId: string): Promise<Dream[]>;
  fetchDream(id: string): Promise<Dream>;
  saveDream(dream: Dream): Promise<Dream>;
  deleteDream(id: string): Promise<void>;
  setFavorite(dreamId: string, userId: string, isFavorite: boolean): Promise<void>;
  fetchFavorites(userId: string): Promise<Dream[]>;
}

export interface DreamAnalysisRepositoryProtocol {
  fetchAnalysis(dreamId: string): Promise<DreamAnalysis | null>;
  saveAnalysis(analysis: DreamAnalysis): Promise<DreamAnalysis>;
}

export interface UserRepositoryProtocol {
  fetchProfile(userId: string): Promise<UserProfile>;
  updateProfile(profile: UserProfile): Promise<UserProfile>;
}

export interface StorageServiceProtocol {
  uploadAvatar(data: Uint8Array, userId: string): Promise<string>;
  deleteAvatar(userId: string): Promise<void>;
}
