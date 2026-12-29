import { AppConstants } from '../../core/constants/appConstants';
import { AppError } from '../../core/errorHandling/appError';
import type {
  Dream,
  DreamAnalysis,
  DreamMood,
  UserProfile,
} from '../../domain/models';
import type {
  DreamAnalysisRepositoryProtocol,
  DreamRepositoryProtocol,
  UserRepositoryProtocol,
} from '../../domain/protocols/repositories';
import type { SupabaseClientProviding } from '../../services/supabase/supabaseClientProvider';

interface SupabaseDreamRow {
  id: string;
  user_id: string;
  title: string;
  content: string;
  primary_mood: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

interface SupabaseFavoriteRow {
  dream_id: string;
  deleted_at: string | null;
}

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
  return raw && VALID_MOODS.has(raw) ? (raw as DreamMood) : null;
}

function rowToDream(row: SupabaseDreamRow, isFavorite: boolean): Dream {
  return {
    id: row.id,
    userId: row.user_id,
    title: row.title,
    content: row.content,
    mood: parseMood(row.primary_mood),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    isFavorite,
  };
}

/**
 * Live Supabase implementation of DreamRepositoryProtocol targeting our deployed
 * PostgreSQL schema (`dreams` + `dream_favorites` with soft delete & RLS).
 */
export class SupabaseDreamRepository implements DreamRepositoryProtocol {
  constructor(private readonly clientProvider: SupabaseClientProviding) {}

  async fetchDreams(userId: string): Promise<Dream[]> {
    const client = this.clientProvider.requireClient();
    const [dreamsRes, favsRes] = await Promise.all([
      client
        .from('dreams')
        .select('id, user_id, title, content, primary_mood, created_at, updated_at, deleted_at')
        .eq('user_id', userId)
        .is('deleted_at', null)
        .order('created_at', { ascending: false }),
      client
        .from('dream_favorites')
        .select('dream_id, deleted_at')
        .eq('user_id', userId)
        .is('deleted_at', null),
    ]);

    if (dreamsRes.error) {
      throw AppError.serverError();
    }

    const favoriteIds = new Set<string>(
      ((favsRes.data ?? []) as SupabaseFavoriteRow[]).map((f) => f.dream_id),
    );

    return ((dreamsRes.data ?? []) as SupabaseDreamRow[]).map((row) =>
      rowToDream(row, favoriteIds.has(row.id)),
    );
  }

  async fetchDream(id: string): Promise<Dream> {
    const client = this.clientProvider.requireClient();
    const { data, error } = await client
      .from('dreams')
      .select('id, user_id, title, content, primary_mood, created_at, updated_at, deleted_at')
      .eq('id', id)
      .is('deleted_at', null)
      .maybeSingle();

    if (error) {
      throw AppError.serverError();
    }
    if (!data) {
      throw AppError.notFound();
    }

    const row = data as SupabaseDreamRow;
    const favRes = await client
      .from('dream_favorites')
      .select('dream_id')
      .eq('user_id', row.user_id)
      .eq('dream_id', row.id)
      .is('deleted_at', null)
      .maybeSingle();

    return rowToDream(row, Boolean(favRes.data));
  }

  async saveDream(dream: Dream): Promise<Dream> {
    const client = this.clientProvider.requireClient();
    const dreamDate = dream.createdAt.slice(0, 10);

    const { data, error } = await client
      .from('dreams')
      .upsert(
        {
          id: dream.id,
          user_id: dream.userId,
          title: dream.title,
          content: dream.content,
          primary_mood: dream.mood,
          dream_date: dreamDate,
          client_updated_at: dream.updatedAt,
          deleted_at: null,
        },
        { onConflict: 'id' },
      )
      .select('id, user_id, title, content, primary_mood, created_at, updated_at, deleted_at')
      .single();

    if (error || !data) {
      throw AppError.serverError();
    }

    await this.setFavorite(dream.id, dream.userId, dream.isFavorite);
    return rowToDream(data as SupabaseDreamRow, dream.isFavorite);
  }

  async deleteDream(id: string): Promise<void> {
    const client = this.clientProvider.requireClient();
    const nowIso = new Date().toISOString();
    const { error } = await client
      .from('dreams')
      .update({ deleted_at: nowIso })
      .eq('id', id);

    if (error) {
      throw AppError.serverError();
    }

    await client
      .from('dream_favorites')
      .update({ deleted_at: nowIso })
      .eq('dream_id', id);
  }

  async setFavorite(dreamId: string, userId: string, isFavorite: boolean): Promise<void> {
    const client = this.clientProvider.requireClient();
    const { error } = await client.from('dream_favorites').upsert(
      {
        user_id: userId,
        dream_id: dreamId,
        deleted_at: isFavorite ? null : new Date().toISOString(),
      },
      { onConflict: 'user_id,dream_id' },
    );

    if (error) {
      throw AppError.serverError();
    }
  }

  async fetchFavorites(userId: string): Promise<Dream[]> {
    const all = await this.fetchDreams(userId);
    return all.filter((dream) => dream.isFavorite);
  }
}

/**
 * Reads the latest immutable dream analysis for a dream (1:N schema).
 * Writing analyses is strictly performed by trusted Edge Functions (`service_role`).
 */
export class SupabaseDreamAnalysisRepository implements DreamAnalysisRepositoryProtocol {
  constructor(private readonly clientProvider: SupabaseClientProviding) {}

  async fetchAnalysis(dreamId: string): Promise<DreamAnalysis | null> {
    const client = this.clientProvider.requireClient();
    const { data, error } = await client
      .from('dream_analyses')
      .select(
        `
        id,
        dream_id,
        summary,
        interpretation,
        reflection_questions,
        disclaimer,
        created_at,
        dream_analysis_symbols (id, raw_name, explanation, salience_rank),
        dream_analysis_themes (label, kind)
        `,
      )
      .eq('dream_id', dreamId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error || !data) {
      return null;
    }

    const symbols = Array.isArray(data.dream_analysis_symbols)
      ? data.dream_analysis_symbols
          .sort(
            (a: { salience_rank?: number }, b: { salience_rank?: number }) =>
              (a.salience_rank ?? 1) - (b.salience_rank ?? 1),
          )
          .map((s: { id: string; raw_name: string; explanation: string }) => ({
            id: s.id,
            name: s.raw_name,
            explanation: s.explanation,
          }))
      : [];

    const emotionalThemes = Array.isArray(data.dream_analysis_themes)
      ? data.dream_analysis_themes.map((t: { label: string }) => t.label)
      : [];

    return {
      id: data.id,
      dreamId: data.dream_id,
      summary: data.summary,
      interpretation: data.interpretation,
      symbols,
      emotionalThemes,
      reflectionQuestions: Array.isArray(data.reflection_questions)
        ? data.reflection_questions
        : [],
      disclaimer:
        typeof data.disclaimer === 'string' && data.disclaimer.trim()
          ? data.disclaimer
          : AppConstants.legal.interpretationDisclaimer,
      createdAt: data.created_at,
    };
  }

  async saveAnalysis(analysis: DreamAnalysis): Promise<DreamAnalysis> {
    // The Edge Function performs the trusted write; fetch the canonical persisted row here.
    const saved = await this.fetchAnalysis(analysis.dreamId);
    if (!saved) {
      throw AppError.serverError();
    }
    return saved;
  }
}

/**
 * Reads and updates only user-editable profile fields (`display_name`, `avatar_path`).
 * Never writes `email` or server-verified `subscription_tier`.
 */
export class SupabaseUserRepository implements UserRepositoryProtocol {
  constructor(private readonly clientProvider: SupabaseClientProviding) {}

  async fetchProfile(userId: string): Promise<UserProfile> {
    const client = this.clientProvider.requireClient();
    const { data, error } = await client
      .from('profiles')
      .select('id, display_name, avatar_path')
      .eq('id', userId)
      .maybeSingle();

    if (error) {
      throw AppError.serverError();
    }
    if (!data) {
      throw AppError.notFound();
    }

    return {
      id: data.id,
      displayName: data.display_name,
      email: null,
      avatarUrl: data.avatar_path,
      subscriptionTier: 'free',
    };
  }

  async updateProfile(profile: UserProfile): Promise<UserProfile> {
    const client = this.clientProvider.requireClient();
    const { data, error } = await client
      .from('profiles')
      .update({
        display_name: profile.displayName,
        avatar_path: profile.avatarUrl,
      })
      .eq('id', profile.id)
      .select('id, display_name, avatar_path')
      .single();

    if (error || !data) {
      throw AppError.serverError();
    }

    return {
      id: data.id,
      displayName: data.display_name,
      email: profile.email,
      avatarUrl: data.avatar_path,
      subscriptionTier: 'free',
    };
  }
}
