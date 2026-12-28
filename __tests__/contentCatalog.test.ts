import { DREAM_SYMBOLS } from '@/data/content/dreamSymbols';
import { SLEEP_SCIENCE_ARTICLES } from '@/data/content/sleepScienceArticles';

describe('Turkish content catalog integrity', () => {
  it('contains all 8 sleep science articles with unique slugs, sources, and review dates', () => {
    expect(SLEEP_SCIENCE_ARTICLES).toHaveLength(8);
    const slugs = new Set(SLEEP_SCIENCE_ARTICLES.map((a) => a.slug));
    expect(slugs.size).toBe(8);

    for (const article of SLEEP_SCIENCE_ARTICLES) {
      expect(article.sources.length).toBeGreaterThan(0);
      expect(article.lastReviewedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(article.bodyParagraphs.length).toBeGreaterThanOrEqual(2);
      expect(article.keyTakeaways.length).toBeGreaterThanOrEqual(2);
    }
  });

  it('contains all 15 dream symbols with unique slugs, disclaimers, and review dates', () => {
    expect(DREAM_SYMBOLS).toHaveLength(15);
    const slugs = new Set(DREAM_SYMBOLS.map((s) => s.slug));
    expect(slugs.size).toBe(15);

    for (const symbol of DREAM_SYMBOLS) {
      expect(symbol.disclaimer.length).toBeGreaterThan(20);
      expect(symbol.sources.length).toBeGreaterThan(0);
      expect(symbol.lastReviewedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(symbol.commonThemes.length).toBeGreaterThanOrEqual(2);
      expect(symbol.reflectionQuestions.length).toBeGreaterThanOrEqual(1);
    }
  });
});
