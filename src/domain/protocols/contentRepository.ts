import type {
  ContentCatalogSnapshot,
  EvidenceLevel,
  GuideArticle,
  GuideCategory,
  GuideCategoryId,
  GuideSymbol,
  ScientificFact,
  SourceRecord,
} from '../models/contentModels';

/**
 * Backend-agnostic contract for Rüya Rehberi, Sembol Sözlüğü, and Bilimsel Bilgi Bankası.
 * Screens consume this protocol through DependencyProvider so migrating from bundled
 * Turkish JSON files to Supabase later requires no screen rewrites.
 */
export interface ContentRepositoryProtocol {
  fetchCategories(): Promise<GuideCategory[]>;
  fetchArticles(categoryId?: GuideCategoryId): Promise<GuideArticle[]>;
  fetchArticleBySlug(slug: string): Promise<GuideArticle | null>;
  fetchSymbols(): Promise<GuideSymbol[]>;
  fetchSymbolBySlug(slug: string): Promise<GuideSymbol | null>;
  fetchSources(): Promise<SourceRecord[]>;
  fetchSourceById(id: string): Promise<SourceRecord | null>;
  fetchScienceFacts(evidenceLevel?: EvidenceLevel): Promise<ScientificFact[]>;
  fetchScienceFactBySlug(slug: string): Promise<ScientificFact | null>;
  fetchCatalogSnapshot(): Promise<ContentCatalogSnapshot>;
}
