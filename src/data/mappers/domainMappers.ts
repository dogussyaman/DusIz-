import { AppConstants } from '../../core/constants/appConstants';
import type {
  Dream,
  DreamAnalysis,
  DreamMood,
  SubscriptionTier,
  UserProfile,
} from '../../domain/models';
import type { DreamAnalysisResponse } from '../../services/ai/dreamAnalysisService';
import type { DreamAnalysisDTO, DreamDTO, UserProfileDTO } from '../dtos/supabaseDTOs';

const VALID_MOODS: ReadonlySet<string> = new Set<DreamMood>([
  'calm',
  'curious',
  'joyful',
  'anxious',
  'mysterious',
  'reflective',
  'unsettling',
]);

function parseMood(raw: string | null): DreamMood | null {
  if (raw && VALID_MOODS.has(raw)) {
    return raw as DreamMood;
  }
  return null;
}

function parseTier(raw: string): SubscriptionTier {
  return raw === 'premium' ? 'premium' : 'free';
}

export const DomainMappers = {
  userProfileToDomain(dto: UserProfileDTO): UserProfile {
    return {
      id: dto.id,
      displayName: dto.display_name,
      email: dto.email,
      avatarUrl: dto.avatar_url,
      subscriptionTier: parseTier(dto.subscription_tier),
    };
  },

  userProfileToDTO(model: UserProfile): UserProfileDTO {
    return {
      id: model.id,
      display_name: model.displayName,
      email: model.email,
      avatar_url: model.avatarUrl,
      subscription_tier: model.subscriptionTier,
    };
  },

  dreamToDomain(dto: DreamDTO, isFavorite: boolean): Dream {
    return {
      id: dto.id,
      userId: dto.user_id,
      title: dto.title,
      content: dto.content,
      mood: parseMood(dto.mood),
      createdAt: dto.created_at,
      updatedAt: dto.updated_at,
      isFavorite,
    };
  },

  dreamToDTO(model: Dream): DreamDTO {
    return {
      id: model.id,
      user_id: model.userId,
      title: model.title,
      content: model.content,
      mood: model.mood,
      created_at: model.createdAt,
      updated_at: model.updatedAt,
    };
  },

  analysisToDomain(dto: DreamAnalysisDTO): DreamAnalysis {
    return {
      id: dto.id,
      dreamId: dto.dream_id,
      summary: dto.summary,
      interpretation: dto.interpretation,
      symbols: dto.symbols.map((s) => ({
        id: s.id,
        name: s.name,
        explanation: s.explanation,
      })),
      emotionalThemes: dto.emotional_themes,
      reflectionQuestions: dto.reflection_questions,
      disclaimer: dto.disclaimer.trim() || AppConstants.legal.interpretationDisclaimer,
      createdAt: dto.created_at,
    };
  },

  analysisResponseToDomain(response: DreamAnalysisResponse, dreamId: string): DreamAnalysis {
    return {
      id: `local-${Date.now()}`,
      dreamId,
      summary: response.summary,
      interpretation: response.interpretation,
      symbols: response.symbols.map((s, index) => ({
        id: `sym-${index}-${Date.now()}`,
        name: s.name,
        explanation: s.explanation,
      })),
      emotionalThemes: response.emotional_themes,
      reflectionQuestions: response.reflection_questions,
      disclaimer: response.disclaimer.trim() || AppConstants.legal.interpretationDisclaimer,
      createdAt: new Date().toISOString(),
    };
  },
};
