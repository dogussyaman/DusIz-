import { CONTENT_CATALOG_V2 } from '@/data/content/contentCatalog';
import { validateContentCatalog } from '@/data/content/contentCatalogValidator';
import { LocalJsonContentRepository } from '@/data/content/localJsonContentRepository';

describe('Turkish content catalog v2 (İ-2)', () => {
  it('passes strict referential, date, HTTPS URL, and licensing validation', () => {
    expect(validateContentCatalog(CONTENT_CATALOG_V2)).toEqual([]);
  });

  it('contains all 5 ordered Rüya Rehberi categories', async () => {
    const repo = new LocalJsonContentRepository();
    const categories = await repo.fetchCategories();

    expect(categories).toHaveLength(5);
    expect(categories.map((c) => c.slug)).toEqual([
      'ruyalari-taniyalim',
      'ruyalarin-bilimi',
      'ilginc-ruya-gercekleri',
      'kabuslar-ve-tekrarlayan-ruyalar',
      'ruya-yorumlama-rehberi',
    ]);
  });

  it('contains verified sources with explicit copyright/license metadata and no duplicate DOIs', async () => {
    const repo = new LocalJsonContentRepository();
    const sources = await repo.fetchSources();

    expect(sources.length).toBeGreaterThanOrEqual(20);
    const nonNullDois = sources
      .map((s) => s.doi)
      .filter((doi): doi is string => doi !== null);
    expect(new Set(nonNullDois).size).toBe(nonNullDois.length);

    for (const source of sources) {
      expect(source.url.startsWith('https://')).toBe(true);
      expect(source.authorOrGroup.trim().length).toBeGreaterThan(2);
      expect(source.licenseNote.trim().length).toBeGreaterThan(15);
    }
  });

  it('contains scientific knowledge bank records linked to valid sources with evidence levels', async () => {
    const repo = new LocalJsonContentRepository();
    const facts = await repo.fetchScienceFacts();

    expect(facts).toHaveLength(19);
    const clinical = await repo.fetchScienceFacts('clinical_guideline');
    expect(clinical.map((f) => f.id)).toContain('fact-nightmare-irt-guideline');

    const exploratory = await repo.fetchScienceFacts('exploratory_hypothesis');
    expect(exploratory.map((f) => f.id)).toContain('fact-longest-rem-record-caveat');
  });

  it('contains all 35 published Rüya Rehberi articles and preserves all 8 legacy slugs', async () => {
    const repo = new LocalJsonContentRepository();
    const articles = await repo.fetchArticles();
    expect(articles).toHaveLength(35);

    expect(await repo.fetchArticles('cat-basics')).toHaveLength(7);
    expect(await repo.fetchArticles('cat-science')).toHaveLength(7);
    expect(await repo.fetchArticles('cat-facts')).toHaveLength(8);
    expect(await repo.fetchArticles('cat-nightmares')).toHaveLength(7);
    expect(await repo.fetchArticles('cat-interpretation')).toHaveLength(6);

    const legacySlugs = [
      'rem-ve-nrem-uykusu',
      'ruyalarin-olusumu',
      'ruyalari-hatirlama-ve-unutma',
      'duygular-ve-ruyalar',
      'uyku-ve-hafiza',
      'kabuslar',
      'tekrarlayan-ruyalar',
      'uyku-donguleri',
    ];
    for (const slug of legacySlugs) {
      expect(await repo.fetchArticleBySlug(slug)).not.toBeNull();
    }
  });

  it('contains all 15 enriched dream symbols with cultural perspectives and disclaimers', async () => {
    const repo = new LocalJsonContentRepository();
    const symbols = await repo.fetchSymbols();
    expect(symbols).toHaveLength(15);

    const requiredSlugs = [
      'su-ve-deniz',
      'yilan',
      'ucmak',
      'dusmek',
      'kovalanmak',
      'dis-dokulmesi',
      'olum',
      'bebek',
      'ev',
      'kapi',
      'orman',
      'hayvanlar',
      'ates',
      'araba',
      'merdiven',
    ];
    for (const slug of requiredSlugs) {
      const entry = await repo.fetchSymbolBySlug(slug);
      expect(entry).not.toBeNull();
      expect(entry?.culturalPerspectives.length).toBeGreaterThanOrEqual(2);
      expect(entry?.contextVariations.length).toBeGreaterThanOrEqual(2);
      expect(entry?.disclaimer.length).toBeGreaterThan(20);
      expect(entry?.sourceIds.length).toBeGreaterThanOrEqual(1);
    }
  });
});
