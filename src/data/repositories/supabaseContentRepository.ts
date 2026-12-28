import { AppError } from '../../core/errorHandling/appError';
import type {
  ContentCatalogSnapshot,
  GuideArticle,
  GuideCategory,
  GuideSymbol,
  ScientificFact,
  SourceRecord,
} from '../../domain/models/contentModels';
import type { ContentRepositoryProtocol } from '../../domain/protocols/contentRepository';
import type { SupabaseClientProviding } from '../../services/supabase/supabaseClientProvider';

/**
 * Skeleton Supabase content repository awaiting remote schema deployment
 * (guide_categories, guide_articles, dream_symbols, content_sources, scientific_facts).
 * Matches SupabaseDreamRepository error conventions; executes no live queries yet.
 */
export class SupabaseContentRepository implements ContentRepositoryProtocol {
  constructor(private readonly clientProvider: SupabaseClientProviding) {}

  async fetchCategories(): Promise<GuideCategory[]> {
    this.clientProvider.requireClient();
    throw AppError.featureNotImplemented('Rüya rehberi kategorileri (Supabase)');
  }

  async fetchArticles(): Promise<GuideArticle[]> {
    this.clientProvider.requireClient();
    throw AppError.featureNotImplemented('Rüya rehberi makaleleri (Supabase)');
  }

  async fetchArticleBySlug(): Promise<GuideArticle | null> {
    this.clientProvider.requireClient();
    throw AppError.featureNotImplemented('Rüya rehberi makale detayı (Supabase)');
  }

  async fetchSymbols(): Promise<GuideSymbol[]> {
    this.clientProvider.requireClient();
    throw AppError.featureNotImplemented('Rüya sembol sözlüğü (Supabase)');
  }

  async fetchSymbolBySlug(): Promise<GuideSymbol | null> {
    this.clientProvider.requireClient();
    throw AppError.featureNotImplemented('Rüya sembol detayı (Supabase)');
  }

  async fetchSources(): Promise<SourceRecord[]> {
    this.clientProvider.requireClient();
    throw AppError.featureNotImplemented('Bilimsel kaynak listesi (Supabase)');
  }

  async fetchSourceById(): Promise<SourceRecord | null> {
    this.clientProvider.requireClient();
    throw AppError.featureNotImplemented('Bilimsel kaynak detayı (Supabase)');
  }

  async fetchScienceFacts(): Promise<ScientificFact[]> {
    this.clientProvider.requireClient();
    throw AppError.featureNotImplemented('Bilimsel bilgi bankası (Supabase)');
  }

  async fetchScienceFactBySlug(): Promise<ScientificFact | null> {
    this.clientProvider.requireClient();
    throw AppError.featureNotImplemented('Bilimsel bilgi detayı (Supabase)');
  }

  async fetchCatalogSnapshot(): Promise<ContentCatalogSnapshot> {
    this.clientProvider.requireClient();
    throw AppError.featureNotImplemented('İçerik kataloğu senkronizasyonu (Supabase)');
  }
}
