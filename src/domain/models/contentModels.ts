/**
 * @deprecated Legacy v1 source type kept until İ-5 migrates Explore screens to `SourceRecord`.
 */
export interface ContentSource {
  id: string;
  title: string;
  organization: string;
  url: string;
  type: 'scientific' | 'reference';
}

/**
 * @deprecated Legacy v1 article type kept until İ-5 migrates Explore screens to `GuideArticle`.
 */
export interface SleepScienceArticle {
  id: string;
  slug: string;
  title: string;
  summary: string;
  bodyParagraphs: string[];
  keyTakeaways: string[];
  tags: string[];
  contentKind: 'science';
  sources: ContentSource[];
  lastReviewedAt: string;
}

/**
 * @deprecated Legacy v1 symbol type kept until İ-5 migrates Explore screens to `GuideSymbol`.
 */
export interface DreamSymbolEntry {
  id: string;
  slug: string;
  term: string;
  shortSummary: string;
  commonThemes: string[];
  possibleContexts: string[];
  reflectionQuestions: string[];
  scientificNote: string;
  disclaimer: string;
  contentKind: 'symbol';
  sources: ContentSource[];
  lastReviewedAt: string;
}

export type ExploreCategoryFilter = 'all' | 'science' | 'symbol';

export interface ExploreCatalogItem {
  id: string;
  slug: string;
  kind: 'science' | 'symbol';
  title: string;
  summary: string;
  tags: string[];
  lastReviewedAt: string;
}

/* -------------------------------------------------------------------------- */
/*  v2 Content Infrastructure (Rüya Rehberi · Sembol Sözlüğü · Bilimsel Bank) */
/* -------------------------------------------------------------------------- */

export type ExploreSection = 'guide' | 'dictionary' | 'science_bank';

export type ContentKind = 'science' | 'guide' | 'interpretive';

export type GuideCategoryId =
  | 'cat-basics'
  | 'cat-science'
  | 'cat-facts'
  | 'cat-nightmares'
  | 'cat-interpretation';

export type GuideCategoryTone = 'lavender' | 'peach' | 'mist';

export interface GuideCategory {
  id: GuideCategoryId;
  slug: string;
  title: string;
  description: string;
  icon: string;
  sortOrder: number;
  tone: GuideCategoryTone;
}

export interface GuideArticleSection {
  heading?: string;
  paragraphs: string[];
}

export interface GuideArticle {
  id: string;
  slug: string;
  categoryId: GuideCategoryId;
  title: string;
  summary: string;
  sections: GuideArticleSection[];
  keyTakeaways: string[];
  tags: string[];
  contentKind: ContentKind;
  readingTimeMinutes: number;
  evidenceSummary?: string;
  disclaimer?: string;
  scienceFactIds: string[];
  relatedArticleIds: string[];
  relatedSymbolIds: string[];
  sourceIds: string[];
  updatedAt: string;
  lastReviewedAt: string;
  status: 'published' | 'draft';
}

export interface SymbolContextVariation {
  context: string;
  possibleMeaning: string;
}

export interface CulturalPerspective {
  regionOrTradition: string;
  note: string;
}

export interface GuideSymbol {
  id: string;
  slug: string;
  term: string;
  shortSummary: string;
  generalDescription: string;
  symbolicAssociations: string[];
  contextVariations: SymbolContextVariation[];
  culturalPerspectives: CulturalPerspective[];
  reflectionQuestions: string[];
  scientificNote: string;
  disclaimer: string;
  relatedSymbolIds: string[];
  scienceFactIds: string[];
  sourceIds: string[];
  readingTimeMinutes: number;
  updatedAt: string;
  lastReviewedAt: string;
}

export type EvidenceLevel =
  | 'clinical_guideline'
  | 'systematic_review'
  | 'peer_reviewed_study'
  | 'institutional_summary'
  | 'exploratory_hypothesis';

export type SourceAccessType =
  | 'open_access'
  | 'public_domain'
  | 'copyrighted_reference';

export interface SourceRecord {
  id: string;
  name: string;
  organization: string;
  authorOrGroup: string;
  publishedAt: string | null;
  doi: string | null;
  url: string;
  licenseNote: string;
  accessType: SourceAccessType;
  lastReviewedAt: string;
}

export interface ScientificFact {
  id: string;
  slug: string;
  title: string;
  description: string;
  evidenceLevel: EvidenceLevel;
  sourceId: string;
  limitationsNote?: string;
  tags: string[];
  lastReviewedAt: string;
}

export interface ContentCatalogSnapshot {
  categories: GuideCategory[];
  articles: GuideArticle[];
  symbols: GuideSymbol[];
  sources: SourceRecord[];
  scienceFacts: ScientificFact[];
}
