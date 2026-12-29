import type {
  ContentCatalogSnapshot,
  ContentKind,
  EvidenceLevel,
  GuideArticle,
  GuideArticleSection,
  GuideCategory,
  GuideCategoryId,
  GuideCategoryTone,
  GuideSymbol,
  ScientificFact,
  SourceAccessType,
  SourceRecord,
} from '../../domain/models/contentModels';
import type { ContentRepositoryProtocol } from '../../domain/protocols/contentRepository';
import type { SupabaseClientProviding } from '../../services/supabase/supabaseClientProvider';
import { LocalJsonContentRepository } from '../content/localJsonContentRepository';

/**
 * Live Supabase implementation of ContentRepositoryProtocol reading the normalized
 * Turkish content catalog (`guide_categories`, `guide_articles`, `dream_symbols`,
 * `content_sources`, `scientific_facts` + `*_translations` + junction tables).
 * Falls back gracefully to the bundled LocalJsonContentRepository when offline.
 */
export class SupabaseContentRepository implements ContentRepositoryProtocol {
  private readonly fallback = new LocalJsonContentRepository();
  private cachedSnapshot: ContentCatalogSnapshot | null = null;
  private inflightPromise: Promise<ContentCatalogSnapshot> | null = null;

  constructor(
    private readonly clientProvider: SupabaseClientProviding,
    private readonly locale: string = 'tr',
  ) {}

  private async loadSnapshotFromSupabase(): Promise<ContentCatalogSnapshot> {
    const client = this.clientProvider.requireClient();

    const [
      catRes,
      srcRes,
      factRes,
      factTagRes,
      artRes,
      artSrcRes,
      artFactRes,
      artSymRes,
      artRelRes,
      artTagRes,
      symRes,
      symCtxRes,
      symCultRes,
      symSrcRes,
      symFactRes,
      symRelRes,
    ] = await Promise.all([
      client
        .from('guide_categories')
        .select('id, external_key, slug, icon, tone, sort_order, guide_category_translations(locale, title, description)')
        .eq('is_active', true)
        .order('sort_order', { ascending: true }),
      client
        .from('content_sources')
        .select('id, external_key, name, organization, author_or_group, published_at, doi, url, license_note, access_type, last_verified_at'),
      client
        .from('scientific_facts')
        .select('id, external_key, slug, evidence_level, primary_source_id, last_verified_at, scientific_fact_translations(locale, title, description, limitations_note)')
        .eq('status', 'published'),
      client
        .from('scientific_fact_tags')
        .select('fact_id, content_tags(content_tag_translations(locale, label))'),
      client
        .from('guide_articles')
        .select('id, external_key, slug, category_id, content_kind, reading_time_minutes, status, updated_at, last_reviewed_at, guide_article_translations(locale, title, summary, sections, key_takeaways, evidence_summary, disclaimer)')
        .eq('status', 'published'),
      client.from('guide_article_sources').select('article_id, source_id'),
      client.from('guide_article_science_facts').select('article_id, fact_id'),
      client.from('guide_article_symbols').select('article_id, symbol_id'),
      client.from('guide_article_relations').select('article_id, related_article_id'),
      client
        .from('guide_article_tags')
        .select('article_id, content_tags(content_tag_translations(locale, label))'),
      client
        .from('dream_symbols')
        .select('id, external_key, slug, reading_time_minutes, updated_at, last_reviewed_at, dream_symbol_translations(locale, term, short_summary, general_description, symbolic_associations, reflection_questions, scientific_note, disclaimer)')
        .eq('status', 'published'),
      client
        .from('dream_symbol_contexts')
        .select('symbol_id, locale, context_label, possible_meaning, sort_order')
        .eq('locale', this.locale)
        .order('sort_order', { ascending: true }),
      client
        .from('dream_symbol_cultural_perspectives')
        .select('symbol_id, locale, region_or_tradition, note, sort_order')
        .eq('locale', this.locale)
        .order('sort_order', { ascending: true }),
      client.from('dream_symbol_sources').select('symbol_id, source_id'),
      client.from('dream_symbol_science_facts').select('symbol_id, fact_id'),
      client.from('dream_symbol_relations').select('symbol_id, related_symbol_id'),
    ]);

    if (catRes.error || srcRes.error || factRes.error || artRes.error || symRes.error) {
      throw new Error('Supabase content catalog fetch failed.');
    }

    const pickTr = <T extends { locale?: string }>(rows: T[] | null | undefined): T | undefined => {
      if (!rows || rows.length === 0) return undefined;
      return rows.find((r) => r.locale === this.locale) ?? rows.find((r) => r.locale === 'tr') ?? rows[0];
    };

    const catKeyByUuid = new Map<string, string>();
    const categories: GuideCategory[] = (catRes.data ?? []).map((row) => {
      const key = (row.external_key as string | null) ?? (row.id as string);
      catKeyByUuid.set(row.id as string, key);
      const tr = pickTr(
        row.guide_category_translations as { locale: string; title: string; description: string }[],
      );
      return {
        id: key as GuideCategoryId,
        slug: row.slug as string,
        title: tr?.title ?? '',
        description: tr?.description ?? '',
        icon: row.icon as string,
        sortOrder: Number(row.sort_order ?? 0),
        tone: (row.tone as GuideCategoryTone) ?? 'lavender',
      };
    });

    const srcKeyByUuid = new Map<string, string>();
    const sources: SourceRecord[] = (srcRes.data ?? []).map((row) => {
      const key = (row.external_key as string | null) ?? (row.id as string);
      srcKeyByUuid.set(row.id as string, key);
      return {
        id: key,
        name: row.name as string,
        organization: row.organization as string,
        authorOrGroup: row.author_or_group as string,
        publishedAt: (row.published_at as string | null) ?? null,
        doi: (row.doi as string | null) ?? null,
        url: row.url as string,
        licenseNote: row.license_note as string,
        accessType: (row.access_type as SourceAccessType) ?? 'copyrighted_reference',
        lastReviewedAt: row.last_verified_at as string,
      };
    });

    const factTagsByUuid = new Map<string, string[]>();
    for (const row of factTagRes.data ?? []) {
      const factId = row.fact_id as string;
      const tagObj = row.content_tags as
        | { content_tag_translations?: { locale: string; label: string }[] }
        | null;
      const label = pickTr(tagObj?.content_tag_translations)?.label;
      if (!label) continue;
      const list = factTagsByUuid.get(factId) ?? [];
      list.push(label);
      factTagsByUuid.set(factId, list);
    }

    const factKeyByUuid = new Map<string, string>();
    const scienceFacts: ScientificFact[] = (factRes.data ?? []).map((row) => {
      const uuid = row.id as string;
      const key = (row.external_key as string | null) ?? uuid;
      factKeyByUuid.set(uuid, key);
      const tr = pickTr(
        row.scientific_fact_translations as {
          locale: string;
          title: string;
          description: string;
          limitations_note: string | null;
        }[],
      );
      return {
        id: key,
        slug: row.slug as string,
        title: tr?.title ?? '',
        description: tr?.description ?? '',
        evidenceLevel: row.evidence_level as EvidenceLevel,
        sourceId: srcKeyByUuid.get(row.primary_source_id as string) ?? (row.primary_source_id as string),
        limitationsNote: tr?.limitations_note ?? undefined,
        tags: factTagsByUuid.get(uuid) ?? [],
        lastReviewedAt: row.last_verified_at as string,
      };
    });

    const symKeyByUuid = new Map<string, string>();
    for (const row of symRes.data ?? []) {
      symKeyByUuid.set(row.id as string, (row.external_key as string | null) ?? (row.id as string));
    }

    const artKeyByUuid = new Map<string, string>();
    for (const row of artRes.data ?? []) {
      artKeyByUuid.set(row.id as string, (row.external_key as string | null) ?? (row.id as string));
    }

    const pushMap = (map: Map<string, string[]>, key: string, value: string | undefined) => {
      if (!value) return;
      const list = map.get(key) ?? [];
      list.push(value);
      map.set(key, list);
    };

    const symCtxMap = new Map<string, { context: string; possibleMeaning: string }[]>();
    for (const row of symCtxRes.data ?? []) {
      const id = row.symbol_id as string;
      const list = symCtxMap.get(id) ?? [];
      list.push({
        context: row.context_label as string,
        possibleMeaning: row.possible_meaning as string,
      });
      symCtxMap.set(id, list);
    }

    const symCultMap = new Map<string, { regionOrTradition: string; note: string }[]>();
    for (const row of symCultRes.data ?? []) {
      const id = row.symbol_id as string;
      const list = symCultMap.get(id) ?? [];
      list.push({
        regionOrTradition: row.region_or_tradition as string,
        note: row.note as string,
      });
      symCultMap.set(id, list);
    }

    const symSrcMap = new Map<string, string[]>();
    for (const row of symSrcRes.data ?? []) {
      pushMap(symSrcMap, row.symbol_id as string, srcKeyByUuid.get(row.source_id as string));
    }
    const symFactMap = new Map<string, string[]>();
    for (const row of symFactRes.data ?? []) {
      pushMap(symFactMap, row.symbol_id as string, factKeyByUuid.get(row.fact_id as string));
    }
    const symRelMap = new Map<string, string[]>();
    for (const row of symRelRes.data ?? []) {
      pushMap(symRelMap, row.symbol_id as string, symKeyByUuid.get(row.related_symbol_id as string));
    }

    const symbols: GuideSymbol[] = (symRes.data ?? []).map((row) => {
      const uuid = row.id as string;
      const key = symKeyByUuid.get(uuid) ?? uuid;
      const tr = pickTr(
        row.dream_symbol_translations as {
          locale: string;
          term: string;
          short_summary: string;
          general_description: string;
          symbolic_associations: string[];
          reflection_questions: string[];
          scientific_note: string;
          disclaimer: string;
        }[],
      );
      return {
        id: key,
        slug: row.slug as string,
        term: tr?.term ?? '',
        shortSummary: tr?.short_summary ?? '',
        generalDescription: tr?.general_description ?? '',
        symbolicAssociations: tr?.symbolic_associations ?? [],
        contextVariations: symCtxMap.get(uuid) ?? [],
        culturalPerspectives: symCultMap.get(uuid) ?? [],
        reflectionQuestions: tr?.reflection_questions ?? [],
        scientificNote: tr?.scientific_note ?? '',
        disclaimer: tr?.disclaimer ?? '',
        relatedSymbolIds: symRelMap.get(uuid) ?? [],
        scienceFactIds: symFactMap.get(uuid) ?? [],
        sourceIds: symSrcMap.get(uuid) ?? [],
        readingTimeMinutes: Number(row.reading_time_minutes ?? 2),
        updatedAt: String(row.updated_at).slice(0, 10),
        lastReviewedAt: row.last_reviewed_at as string,
      };
    });

    const artSrcMap = new Map<string, string[]>();
    for (const row of artSrcRes.data ?? []) {
      pushMap(artSrcMap, row.article_id as string, srcKeyByUuid.get(row.source_id as string));
    }
    const artFactMap = new Map<string, string[]>();
    for (const row of artFactRes.data ?? []) {
      pushMap(artFactMap, row.article_id as string, factKeyByUuid.get(row.fact_id as string));
    }
    const artSymMap = new Map<string, string[]>();
    for (const row of artSymRes.data ?? []) {
      pushMap(artSymMap, row.article_id as string, symKeyByUuid.get(row.symbol_id as string));
    }
    const artRelMap = new Map<string, string[]>();
    for (const row of artRelRes.data ?? []) {
      pushMap(artRelMap, row.article_id as string, artKeyByUuid.get(row.related_article_id as string));
    }
    const artTagMap = new Map<string, string[]>();
    for (const row of artTagRes.data ?? []) {
      const tagObj = row.content_tags as
        | { content_tag_translations?: { locale: string; label: string }[] }
        | null;
      pushMap(artTagMap, row.article_id as string, pickTr(tagObj?.content_tag_translations)?.label);
    }

    const articles: GuideArticle[] = (artRes.data ?? []).map((row) => {
      const uuid = row.id as string;
      const key = artKeyByUuid.get(uuid) ?? uuid;
      const tr = pickTr(
        row.guide_article_translations as {
          locale: string;
          title: string;
          summary: string;
          sections: GuideArticleSection[];
          key_takeaways: string[];
          evidence_summary: string | null;
          disclaimer: string | null;
        }[],
      );
      return {
        id: key,
        slug: row.slug as string,
        categoryId: (catKeyByUuid.get(row.category_id as string) ?? row.category_id) as GuideCategoryId,
        title: tr?.title ?? '',
        summary: tr?.summary ?? '',
        sections: tr?.sections ?? [],
        keyTakeaways: tr?.key_takeaways ?? [],
        tags: artTagMap.get(uuid) ?? [],
        contentKind: row.content_kind as ContentKind,
        readingTimeMinutes: Number(row.reading_time_minutes ?? 2),
        evidenceSummary: tr?.evidence_summary ?? undefined,
        disclaimer: tr?.disclaimer ?? undefined,
        scienceFactIds: artFactMap.get(uuid) ?? [],
        relatedArticleIds: artRelMap.get(uuid) ?? [],
        relatedSymbolIds: artSymMap.get(uuid) ?? [],
        sourceIds: artSrcMap.get(uuid) ?? [],
        updatedAt: String(row.updated_at).slice(0, 10),
        lastReviewedAt: row.last_reviewed_at as string,
        status: 'published',
      };
    });

    if (categories.length === 0 || articles.length === 0) {
      return this.fallback.fetchCatalogSnapshot();
    }

    return { categories, articles, symbols, sources, scienceFacts };
  }

  async fetchCatalogSnapshot(): Promise<ContentCatalogSnapshot> {
    // Fail loudly when Supabase itself is unconfigured (explicit contract).
    this.clientProvider.requireClient();

    if (this.cachedSnapshot) {
      return this.cachedSnapshot;
    }
    if (this.inflightPromise) {
      return this.inflightPromise;
    }

    this.inflightPromise = this.loadSnapshotFromSupabase()
      .then((snapshot) => {
        this.cachedSnapshot = snapshot;
        return snapshot;
      })
      .catch(() => this.fallback.fetchCatalogSnapshot())
      .finally(() => {
        this.inflightPromise = null;
      });

    return this.inflightPromise;
  }

  async fetchCategories(): Promise<GuideCategory[]> {
    return (await this.fetchCatalogSnapshot()).categories;
  }

  async fetchArticles(categoryId?: GuideCategoryId): Promise<GuideArticle[]> {
    const articles = (await this.fetchCatalogSnapshot()).articles;
    return categoryId ? articles.filter((a) => a.categoryId === categoryId) : articles;
  }

  async fetchArticleBySlug(slug: string): Promise<GuideArticle | null> {
    const articles = (await this.fetchCatalogSnapshot()).articles;
    return articles.find((a) => a.slug === slug) ?? null;
  }

  async fetchSymbols(): Promise<GuideSymbol[]> {
    return (await this.fetchCatalogSnapshot()).symbols;
  }

  async fetchSymbolBySlug(slug: string): Promise<GuideSymbol | null> {
    const symbols = (await this.fetchCatalogSnapshot()).symbols;
    return symbols.find((s) => s.slug === slug) ?? null;
  }

  async fetchSources(): Promise<SourceRecord[]> {
    return (await this.fetchCatalogSnapshot()).sources;
  }

  async fetchSourceById(id: string): Promise<SourceRecord | null> {
    const sources = (await this.fetchCatalogSnapshot()).sources;
    return sources.find((s) => s.id === id) ?? null;
  }

  async fetchScienceFacts(evidenceLevel?: EvidenceLevel): Promise<ScientificFact[]> {
    const facts = (await this.fetchCatalogSnapshot()).scienceFacts;
    return evidenceLevel ? facts.filter((f) => f.evidenceLevel === evidenceLevel) : facts;
  }

  async fetchScienceFactBySlug(slug: string): Promise<ScientificFact | null> {
    const facts = (await this.fetchCatalogSnapshot()).scienceFacts;
    return facts.find((f) => f.slug === slug) ?? null;
  }
}
