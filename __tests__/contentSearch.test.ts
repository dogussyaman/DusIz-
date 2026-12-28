import {
  buildExploreCatalog,
  filterExploreCatalog,
  normalizeTurkishSearch,
} from '@/features/dreamDictionary/contentSearch';
import type {
  DreamSymbolEntry,
  SleepScienceArticle,
} from '@/domain/models/contentModels';

const mockArticles: SleepScienceArticle[] = [
  {
    id: 'sci-1',
    slug: 'kabuslar',
    title: 'Kâbuslar',
    summary: 'Rahatsız edici rüyaların uykuyu bölme nedenleri.',
    bodyParagraphs: ['Paragraf'],
    keyTakeaways: ['Özet'],
    tags: ['stres', 'uyku'],
    contentKind: 'science',
    sources: [],
    lastReviewedAt: '2026-12-27',
  },
];

const mockSymbols: DreamSymbolEntry[] = [
  {
    id: 'sym-1',
    slug: 'yilan',
    term: 'Yılan',
    shortSummary: 'Dönüşüm veya kaygı çağrışımı taşıyabilen sembol.',
    commonThemes: ['Dönüşüm', 'Dikkat'],
    possibleContexts: ['Bağlam'],
    reflectionQuestions: ['Soru?'],
    scientificNote: 'Not',
    disclaimer: 'Semboliktir.',
    contentKind: 'symbol',
    sources: [],
    lastReviewedAt: '2026-12-27',
  },
];

describe('contentSearch (Turkish)', () => {
  it('normalizes Turkish diacritics and circumflex characters', () => {
    expect(normalizeTurkishSearch('Kâbuslar ve Çığlık')).toBe('kabuslar ve ciglik');
    expect(normalizeTurkishSearch('İSTANBUL')).toBe('istanbul');
  });

  it('filters catalog by category and diacritic-insensitive query', () => {
    const catalog = buildExploreCatalog(mockArticles, mockSymbols);

    expect(filterExploreCatalog(catalog, '', 'all')).toHaveLength(2);
    expect(filterExploreCatalog(catalog, '', 'science').map((i) => i.slug)).toEqual([
      'kabuslar',
    ]);
    expect(filterExploreCatalog(catalog, 'yilan', 'all').map((i) => i.slug)).toEqual([
      'yilan',
    ]);
    expect(filterExploreCatalog(catalog, 'kabus', 'symbol')).toHaveLength(0);
    expect(filterExploreCatalog(catalog, 'donusum', 'symbol').map((i) => i.slug)).toEqual([
      'yilan',
    ]);
  });
});
