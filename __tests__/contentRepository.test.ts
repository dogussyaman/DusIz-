import { AppError } from '@/core/errorHandling/appError';
import { validateContentCatalog } from '@/data/content/contentCatalogValidator';
import { LocalJsonContentRepository } from '@/data/content/localJsonContentRepository';
import { SupabaseContentRepository } from '@/data/repositories/supabaseContentRepository';
import type { ContentCatalogSnapshot, GuideCategoryId } from '@/domain/models/contentModels';
import type { SupabaseClientProviding } from '@/services/supabase/supabaseClientProvider';

function buildSampleCatalog(): ContentCatalogSnapshot {
  return {
    categories: [
      {
        id: 'cat-science',
        slug: 'ruyalarin-bilimi',
        title: 'Rüyaların Bilimi',
        description: 'Uyku evreleri ve bilimsel bulgular.',
        icon: 'moon-outline',
        sortOrder: 2,
        tone: 'lavender',
      },
      {
        id: 'cat-basics',
        slug: 'ruyalari-taniyalim',
        title: 'Rüyaları Tanıyalım',
        description: 'Temel sorular ve açıklamalar.',
        icon: 'book-outline',
        sortOrder: 1,
        tone: 'peach',
      },
    ],
    sources: [
      {
        id: 'src-dement-1957',
        name: 'The relation of eye movements during sleep to dream activity',
        organization: 'Journal of Experimental Psychology',
        authorOrGroup: 'W. Dement & N. Kleitman',
        publishedAt: '1957',
        doi: '10.1037/h0048189',
        url: 'https://pubmed.ncbi.nlm.nih.gov/13428941/',
        licenseNote: 'Telifli akademik yayın; yalnızca olgusal atıf ve bağlantı verilir.',
        accessType: 'copyrighted_reference',
        lastReviewedAt: '2026-12-27',
      },
    ],
    scienceFacts: [
      {
        id: 'fact-rem-dreams',
        slug: 'rem-ve-ruya-iliskisi',
        title: 'REM uykusu ve rüya etkinliği',
        description: 'Göz hareketleri olan REM evresinde uyanan kişiler rüyalarını sık bildirir.',
        evidenceLevel: 'peer_reviewed_study',
        sourceId: 'src-dement-1957',
        tags: ['rem', 'süre'],
        lastReviewedAt: '2026-12-27',
      },
      {
        id: 'fact-hypothesis',
        slug: 'ornek-hipotez',
        title: 'Örnek keşif hipotezi',
        description: 'Sınırlı veriyle desteklenen araştırma fikri.',
        evidenceLevel: 'exploratory_hypothesis',
        sourceId: 'src-dement-1957',
        tags: ['hipotez'],
        lastReviewedAt: '2026-12-27',
      },
    ],
    articles: [
      {
        id: 'art-rem',
        slug: 'rem-uykusu',
        categoryId: 'cat-science',
        title: 'REM ve NREM Uykusu',
        summary: 'İki temel uyku durumunun özeti.',
        sections: [{ paragraphs: ['Örnek bilimsel açıklama paragrafı.'] }],
        keyTakeaways: ['REM canlı rüyalarla ilişkilidir.'],
        tags: ['rem', 'nrem'],
        contentKind: 'science',
        readingTimeMinutes: 3,
        scienceFactIds: ['fact-rem-dreams'],
        relatedArticleIds: [],
        relatedSymbolIds: ['sym-su'],
        sourceIds: ['src-dement-1957'],
        updatedAt: '2026-12-27',
        lastReviewedAt: '2026-12-27',
        status: 'published',
      },
      {
        id: 'art-draft',
        slug: 'taslak-makale',
        categoryId: 'cat-basics',
        title: 'Taslak Makale',
        summary: 'Yayınlanmamış örnek.',
        sections: [{ paragraphs: ['Gizli taslak.'] }],
        keyTakeaways: ['Görünmemeli.'],
        tags: [],
        contentKind: 'guide',
        readingTimeMinutes: 2,
        scienceFactIds: [],
        relatedArticleIds: [],
        relatedSymbolIds: [],
        sourceIds: ['src-dement-1957'],
        updatedAt: '2026-12-27',
        lastReviewedAt: '2026-12-27',
        status: 'draft',
      },
    ],
    symbols: [
      {
        id: 'sym-su',
        slug: 'su-ve-deniz',
        term: 'Su / Deniz',
        shortSummary: 'Duygu hâliyle ilişkilendirilen sembol.',
        generalDescription: 'Kültürel ve kişisel çağrışımlara açık genel açıklama.',
        symbolicAssociations: ['Duygu', 'Akış'],
        contextVariations: [
          { context: 'Durgun su', possibleMeaning: 'İçsel sakinlik hissi.' },
        ],
        culturalPerspectives: [
          { regionOrTradition: 'Genel', note: 'Kültürden kültüre değişir.' },
        ],
        reflectionQuestions: ['Su sakin miydi?'],
        scientificNote: 'Evrensel tek bir nörobiyolojik anlamı yoktur.',
        disclaimer: 'Bu açıklama sembolik bir bakış açısı sunar; bilimsel gerçek değildir.',
        relatedSymbolIds: [],
        scienceFactIds: ['fact-rem-dreams'],
        sourceIds: ['src-dement-1957'],
        readingTimeMinutes: 2,
        updatedAt: '2026-12-27',
        lastReviewedAt: '2026-12-27',
      },
    ],
  };
}

describe('LocalJsonContentRepository', () => {
  it('sorts categories by sortOrder and hides draft articles', async () => {
    const repo = new LocalJsonContentRepository(buildSampleCatalog());

    const categories = await repo.fetchCategories();
    expect(categories.map((c) => c.id)).toEqual(['cat-basics', 'cat-science']);

    const articles = await repo.fetchArticles();
    expect(articles.map((a) => a.id)).toEqual(['art-rem']);
    expect(await repo.fetchArticleBySlug('taslak-makale')).toBeNull();
    expect((await repo.fetchArticleBySlug('rem-uykusu'))?.title).toBe('REM ve NREM Uykusu');
  });

  it('filters articles by category and science facts by evidence level', async () => {
    const repo = new LocalJsonContentRepository(buildSampleCatalog());

    expect(await repo.fetchArticles('cat-basics')).toHaveLength(0);
    expect(await repo.fetchArticles('cat-science')).toHaveLength(1);

    const peerReviewed = await repo.fetchScienceFacts('peer_reviewed_study');
    expect(peerReviewed.map((f) => f.id)).toEqual(['fact-rem-dreams']);

    expect((await repo.fetchSymbolBySlug('su-ve-deniz'))?.term).toBe('Su / Deniz');
    expect((await repo.fetchSourceById('src-dement-1957'))?.doi).toBe('10.1037/h0048189');
  });
});

describe('validateContentCatalog', () => {
  it('passes for a valid snapshot', () => {
    expect(validateContentCatalog(buildSampleCatalog())).toEqual([]);
  });

  it('reports broken references, non-https urls, missing disclaimers, and invalid dates', () => {
    const broken = buildSampleCatalog();
    broken.sources[0].url = 'http://insecure.example.com';
    broken.scienceFacts[0].sourceId = 'missing-src';
    broken.articles[0].categoryId = 'missing-cat' as GuideCategoryId;
    broken.articles[0].contentKind = 'interpretive';
    broken.articles[0].readingTimeMinutes = 0;
    broken.symbols[0].disclaimer = '   ';
    broken.symbols[0].updatedAt = '27-12-2026';

    const errors = validateContentCatalog(broken);
    expect(errors.some((e) => e.includes('https URL'))).toBe(true);
    expect(errors.some((e) => e.includes('unknown sourceId "missing-src"'))).toBe(true);
    expect(errors.some((e) => e.includes('unknown categoryId "missing-cat"'))).toBe(true);
    expect(errors.some((e) => e.includes('interpretive article requires a disclaimer'))).toBe(true);
    expect(errors.some((e) => e.includes('readingTimeMinutes'))).toBe(true);
    expect(errors.some((e) => e.includes('symbol (sym-su): disclaimer is required'))).toBe(true);
    expect(errors.some((e) => e.includes('invalid updatedAt'))).toBe(true);
  });
});

describe('SupabaseContentRepository', () => {
  it('fails cleanly with notConfigured when client is unavailable', async () => {
    const unconfiguredProvider: SupabaseClientProviding = {
      isConfigured: false,
      requireClient: () => {
        throw AppError.notConfigured('Supabase');
      },
    };
    const repo = new SupabaseContentRepository(unconfiguredProvider);

    await expect(repo.fetchCategories()).rejects.toMatchObject({ kind: 'notConfigured' });
    await expect(repo.fetchCatalogSnapshot()).rejects.toMatchObject({ kind: 'notConfigured' });
  });
});
