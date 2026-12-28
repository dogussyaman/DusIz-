import type {
  ContentCatalogSnapshot,
  EvidenceLevel,
  GuideArticle,
  GuideCategory,
  GuideCategoryId,
  GuideSymbol,
  ScientificFact,
  SourceRecord,
} from '../../domain/models/contentModels';
import type { ContentRepositoryProtocol } from '../../domain/protocols/contentRepository';
import { CONTENT_CATALOG_V2 } from './contentCatalog';

/**
 * Offline-first repository backed by bundled Turkish JSON content catalogs.
 * Populated incrementally in phases İ-2 through İ-4 without changing UI callers.
 */
export class LocalJsonContentRepository implements ContentRepositoryProtocol {
  private readonly categories: GuideCategory[];
  private readonly publishedArticles: GuideArticle[];
  private readonly symbols: GuideSymbol[];
  private readonly sources: SourceRecord[];
  private readonly scienceFacts: ScientificFact[];

  constructor(snapshot: ContentCatalogSnapshot = CONTENT_CATALOG_V2) {
    this.categories = [...snapshot.categories].sort((a, b) => a.sortOrder - b.sortOrder);
    this.publishedArticles = snapshot.articles.filter((article) => article.status === 'published');
    this.symbols = [...snapshot.symbols];
    this.sources = [...snapshot.sources];
    this.scienceFacts = [...snapshot.scienceFacts];
  }

  async fetchCategories(): Promise<GuideCategory[]> {
    return [...this.categories];
  }

  async fetchArticles(categoryId?: GuideCategoryId): Promise<GuideArticle[]> {
    if (!categoryId) {
      return [...this.publishedArticles];
    }
    return this.publishedArticles.filter((article) => article.categoryId === categoryId);
  }

  async fetchArticleBySlug(slug: string): Promise<GuideArticle | null> {
    return this.publishedArticles.find((article) => article.slug === slug) ?? null;
  }

  async fetchSymbols(): Promise<GuideSymbol[]> {
    return [...this.symbols];
  }

  async fetchSymbolBySlug(slug: string): Promise<GuideSymbol | null> {
    return this.symbols.find((symbol) => symbol.slug === slug) ?? null;
  }

  async fetchSources(): Promise<SourceRecord[]> {
    return [...this.sources];
  }

  async fetchSourceById(id: string): Promise<SourceRecord | null> {
    return this.sources.find((source) => source.id === id) ?? null;
  }

  async fetchScienceFacts(evidenceLevel?: EvidenceLevel): Promise<ScientificFact[]> {
    if (!evidenceLevel) {
      return [...this.scienceFacts];
    }
    return this.scienceFacts.filter((fact) => fact.evidenceLevel === evidenceLevel);
  }

  async fetchScienceFactBySlug(slug: string): Promise<ScientificFact | null> {
    return this.scienceFacts.find((fact) => fact.slug === slug) ?? null;
  }

  async fetchCatalogSnapshot(): Promise<ContentCatalogSnapshot> {
    return {
      categories: [...this.categories],
      articles: [...this.publishedArticles],
      symbols: [...this.symbols],
      sources: [...this.sources],
      scienceFacts: [...this.scienceFacts],
    };
  }
}
