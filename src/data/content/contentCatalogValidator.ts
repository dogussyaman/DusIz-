import type { ContentCatalogSnapshot } from '../../domain/models/contentModels';

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const PARTIAL_DATE_RE = /^\d{4}(-\d{2}(-\d{2})?)?$/;
const HTTPS_URL_RE = /^https:\/\/[^\s/$.?#].[^\s]*$/i;

function checkUnique(
  items: { id: string; slug?: string }[],
  label: string,
  errors: string[],
): { ids: Set<string>; slugs: Set<string> } {
  const ids = new Set<string>();
  const slugs = new Set<string>();

  for (const item of items) {
    if (!item.id.trim()) {
      errors.push(`${label}: empty id found.`);
    } else if (ids.has(item.id)) {
      errors.push(`${label}: duplicate id "${item.id}".`);
    } else {
      ids.add(item.id);
    }

    if (item.slug !== undefined) {
      if (!item.slug.trim()) {
        errors.push(`${label} (${item.id}): empty slug.`);
      } else if (slugs.has(item.slug)) {
        errors.push(`${label}: duplicate slug "${item.slug}".`);
      } else {
        slugs.add(item.slug);
      }
    }
  }

  return { ids, slugs };
}

/**
 * Validates referential integrity, date formats, HTTPS URLs, licensing metadata,
 * reading time, and mandatory disclaimers across a ContentCatalogSnapshot.
 * Returns an empty array when the catalog is valid.
 */
export function validateContentCatalog(snapshot: ContentCatalogSnapshot): string[] {
  const errors: string[] = [];

  const categoryKeys = checkUnique(snapshot.categories, 'category', errors);
  const sourceKeys = checkUnique(snapshot.sources, 'source', errors);
  const factKeys = checkUnique(snapshot.scienceFacts, 'scienceFact', errors);
  const articleKeys = checkUnique(snapshot.articles, 'article', errors);
  const symbolKeys = checkUnique(snapshot.symbols, 'symbol', errors);

  for (const source of snapshot.sources) {
    if (!HTTPS_URL_RE.test(source.url)) {
      errors.push(`source (${source.id}): url must be a valid https URL.`);
    }
    if (!source.licenseNote.trim()) {
      errors.push(`source (${source.id}): licenseNote is required.`);
    }
    if (source.publishedAt !== null && !PARTIAL_DATE_RE.test(source.publishedAt)) {
      errors.push(`source (${source.id}): invalid publishedAt "${source.publishedAt}".`);
    }
    if (!ISO_DATE_RE.test(source.lastReviewedAt)) {
      errors.push(`source (${source.id}): invalid lastReviewedAt "${source.lastReviewedAt}".`);
    }
  }

  for (const fact of snapshot.scienceFacts) {
    if (!sourceKeys.ids.has(fact.sourceId)) {
      errors.push(`scienceFact (${fact.id}): unknown sourceId "${fact.sourceId}".`);
    }
    if (!ISO_DATE_RE.test(fact.lastReviewedAt)) {
      errors.push(`scienceFact (${fact.id}): invalid lastReviewedAt "${fact.lastReviewedAt}".`);
    }
  }

  for (const article of snapshot.articles) {
    if (!categoryKeys.ids.has(article.categoryId)) {
      errors.push(`article (${article.id}): unknown categoryId "${article.categoryId}".`);
    }
    if (article.readingTimeMinutes < 1 || !Number.isInteger(article.readingTimeMinutes)) {
      errors.push(`article (${article.id}): readingTimeMinutes must be an integer >= 1.`);
    }
    if (!ISO_DATE_RE.test(article.updatedAt)) {
      errors.push(`article (${article.id}): invalid updatedAt "${article.updatedAt}".`);
    }
    if (!ISO_DATE_RE.test(article.lastReviewedAt)) {
      errors.push(`article (${article.id}): invalid lastReviewedAt "${article.lastReviewedAt}".`);
    }
    if (article.sections.length === 0) {
      errors.push(`article (${article.id}): must have at least one section.`);
    }
    if (article.contentKind === 'interpretive' && !article.disclaimer?.trim()) {
      errors.push(`article (${article.id}): interpretive article requires a disclaimer.`);
    }
    for (const sourceId of article.sourceIds) {
      if (!sourceKeys.ids.has(sourceId)) {
        errors.push(`article (${article.id}): unknown sourceId "${sourceId}".`);
      }
    }
    for (const factId of article.scienceFactIds) {
      if (!factKeys.ids.has(factId)) {
        errors.push(`article (${article.id}): unknown scienceFactId "${factId}".`);
      }
    }
    for (const relatedId of article.relatedArticleIds) {
      if (!articleKeys.ids.has(relatedId)) {
        errors.push(`article (${article.id}): unknown relatedArticleId "${relatedId}".`);
      }
    }
    for (const symbolId of article.relatedSymbolIds) {
      if (!symbolKeys.ids.has(symbolId)) {
        errors.push(`article (${article.id}): unknown relatedSymbolId "${symbolId}".`);
      }
    }
  }

  for (const symbol of snapshot.symbols) {
    if (!symbol.disclaimer.trim()) {
      errors.push(`symbol (${symbol.id}): disclaimer is required.`);
    }
    if (symbol.readingTimeMinutes < 1 || !Number.isInteger(symbol.readingTimeMinutes)) {
      errors.push(`symbol (${symbol.id}): readingTimeMinutes must be an integer >= 1.`);
    }
    if (!ISO_DATE_RE.test(symbol.updatedAt)) {
      errors.push(`symbol (${symbol.id}): invalid updatedAt "${symbol.updatedAt}".`);
    }
    if (!ISO_DATE_RE.test(symbol.lastReviewedAt)) {
      errors.push(`symbol (${symbol.id}): invalid lastReviewedAt "${symbol.lastReviewedAt}".`);
    }
    for (const sourceId of symbol.sourceIds) {
      if (!sourceKeys.ids.has(sourceId)) {
        errors.push(`symbol (${symbol.id}): unknown sourceId "${sourceId}".`);
      }
    }
    for (const factId of symbol.scienceFactIds) {
      if (!factKeys.ids.has(factId)) {
        errors.push(`symbol (${symbol.id}): unknown scienceFactId "${factId}".`);
      }
    }
    for (const relatedId of symbol.relatedSymbolIds) {
      if (!symbolKeys.ids.has(relatedId)) {
        errors.push(`symbol (${symbol.id}): unknown relatedSymbolId "${relatedId}".`);
      }
    }
  }

  return errors;
}
