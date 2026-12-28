import type {
  ContentCatalogSnapshot,
  GuideArticle,
  GuideCategory,
  GuideSymbol,
  ScientificFact,
  SourceRecord,
} from '../../domain/models/contentModels';
import basicsArticlesJson from './json/articles/basics.json';
import factsArticlesJson from './json/articles/facts.json';
import interpretationArticlesJson from './json/articles/interpretation.json';
import nightmaresArticlesJson from './json/articles/nightmares.json';
import scienceArticlesJson from './json/articles/science.json';
import categoriesJson from './json/categories.json';
import scienceFactsJson from './json/scienceFacts.json';
import sourcesJson from './json/sources.json';
import symbolsJson from './json/symbols.json';

/**
 * Bundled Turkish content catalog assembled from typed local JSON files.
 * Phase İ-2: categories, verified sources, scientific knowledge base.
 * Phase İ-3: 35 Rüya Rehberi articles across 5 categories.
 * Phase İ-4: 15 enriched Turkish dream symbols.
 */
export const CONTENT_CATALOG_V2: ContentCatalogSnapshot = {
  categories: categoriesJson as GuideCategory[],
  sources: sourcesJson as SourceRecord[],
  scienceFacts: scienceFactsJson as ScientificFact[],
  articles: [
    ...(basicsArticlesJson as GuideArticle[]),
    ...(scienceArticlesJson as GuideArticle[]),
    ...(factsArticlesJson as GuideArticle[]),
    ...(nightmaresArticlesJson as GuideArticle[]),
    ...(interpretationArticlesJson as GuideArticle[]),
  ],
  symbols: symbolsJson as GuideSymbol[],
};
