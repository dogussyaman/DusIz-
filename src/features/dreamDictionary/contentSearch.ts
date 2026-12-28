import type {
  DreamSymbolEntry,
  ExploreCatalogItem,
  ExploreCategoryFilter,
  SleepScienceArticle,
} from '@/domain/models/contentModels';

const TURKISH_CHAR_MAP: Record<string, string> = {
  ç: 'c',
  ğ: 'g',
  ı: 'i',
  İ: 'i',
  ö: 'o',
  ş: 's',
  ü: 'u',
};

/**
 * Normalizes Turkish text for forgiving, diacritic-insensitive search matching
 * (e.g. "yilan" matches "Yılan", "kabus" matches "Kâbuslar").
 */
export function normalizeTurkishSearch(input: string): string {
  return input
    .toLocaleLowerCase('tr-TR')
    .replace(/[çğıİöşü]/g, (char) => TURKISH_CHAR_MAP[char] ?? char)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function buildExploreCatalog(
  articles: SleepScienceArticle[],
  symbols: DreamSymbolEntry[],
): ExploreCatalogItem[] {
  const scienceItems: ExploreCatalogItem[] = articles.map((article) => ({
    id: article.id,
    slug: article.slug,
    kind: 'science',
    title: article.title,
    summary: article.summary,
    tags: article.tags,
    lastReviewedAt: article.lastReviewedAt,
  }));

  const symbolItems: ExploreCatalogItem[] = symbols.map((symbol) => ({
    id: symbol.id,
    slug: symbol.slug,
    kind: 'symbol',
    title: symbol.term,
    summary: symbol.shortSummary,
    tags: symbol.commonThemes,
    lastReviewedAt: symbol.lastReviewedAt,
  }));

  return [...scienceItems, ...symbolItems];
}

export function filterExploreCatalog(
  items: ExploreCatalogItem[],
  query: string,
  category: ExploreCategoryFilter,
): ExploreCatalogItem[] {
  const normalizedQuery = normalizeTurkishSearch(query);

  return items.filter((item) => {
    if (category !== 'all' && item.kind !== category) {
      return false;
    }
    if (!normalizedQuery) {
      return true;
    }
    const haystack = normalizeTurkishSearch(
      [item.title, item.summary, ...item.tags].join(' '),
    );
    return haystack.includes(normalizedQuery);
  });
}
