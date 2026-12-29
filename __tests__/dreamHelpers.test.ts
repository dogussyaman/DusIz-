import { AppConstants } from '@/core/constants/appConstants';
import type { Dream } from '@/domain/models';
import { validateDreamDraft } from '@/features/dreamEntry/dreamValidation';
import {
  calculateMoodBalance,
  classifyMoodPolarity,
  filterDreamsByRange,
  groupDreamsByDay,
} from '@/features/dreamHistory/dreamStats';

function makeDream(overrides: Partial<Dream>): Dream {
  return {
    id: 'd1',
    userId: AppConstants.defaults.localUserId,
    title: 'Sessiz Deniz',
    content: 'Ay ışığında sakin bir deniz gördüm.',
    mood: 'calm',
    createdAt: '2026-12-27T10:00:00Z',
    updatedAt: '2026-12-27T10:00:00Z',
    isFavorite: false,
    ...overrides,
  };
}

describe('validateDreamDraft', () => {
  it('trims and accepts a valid draft', () => {
    const result = validateDreamDraft({
      title: '  Yıldızlı Gece  ',
      content: '  Gökyüzünde parlayan yıldızlar gördüm.  ',
      mood: 'calm',
    });

    expect(result.isValid).toBe(true);
    expect(result.error).toBeNull();
    expect(result.normalizedTitle).toBe('Yıldızlı Gece');
  });

  it('rejects too-short title and content', () => {
    expect(
      validateDreamDraft({ title: ' A ', content: 'Yeterince uzun bir metin.', mood: 'calm' })
        .error,
    ).toBe('titleTooShort');

    expect(
      validateDreamDraft({ title: 'Geçerli Başlık', content: 'kısa', mood: 'calm' }).error,
    ).toBe('contentTooShort');
  });

  it('rejects over-length title and content', () => {
    expect(
      validateDreamDraft({
        title: 'a'.repeat(AppConstants.validation.maxDreamTitleLength + 1),
        content: 'Yeterince uzun bir rüya metni.',
        mood: 'calm',
      }).error,
    ).toBe('titleTooLong');

    expect(
      validateDreamDraft({
        title: 'Geçerli',
        content: 'a'.repeat(AppConstants.validation.maxDreamContentLength + 1),
        mood: 'calm',
      }).error,
    ).toBe('contentTooLong');
  });
});

describe('dreamStats', () => {
  it('returns zeroed balance for empty list', () => {
    expect(calculateMoodBalance([])).toEqual({
      total: 0,
      positiveCount: 0,
      neutralCount: 0,
      negativeCount: 0,
      positivePercent: 0,
      neutralPercent: 0,
      negativePercent: 0,
    });
  });

  it('classifies moods and computes percentages summing to 100', () => {
    expect(classifyMoodPolarity('joyful')).toBe('positive');
    expect(classifyMoodPolarity('anxious')).toBe('negative');
    expect(classifyMoodPolarity('mysterious')).toBe('neutral');
    expect(classifyMoodPolarity(null)).toBe('neutral');

    const balance = calculateMoodBalance([
      makeDream({ id: '1', mood: 'calm' }),
      makeDream({ id: '2', mood: 'joyful' }),
      makeDream({ id: '3', mood: 'mysterious' }),
      makeDream({ id: '4', mood: 'anxious' }),
    ]);

    expect(balance.total).toBe(4);
    expect(balance.positivePercent).toBe(50);
    expect(balance.neutralPercent).toBe(25);
    expect(balance.negativePercent).toBe(25);
    expect(balance.positivePercent + balance.neutralPercent + balance.negativePercent).toBe(100);
  });

  it('filters dreams by week, month, and allTime', () => {
    const now = new Date('2026-12-27T12:00:00Z');
    const list = [
      makeDream({ id: 'recent', createdAt: '2026-12-25T12:00:00Z' }),
      makeDream({ id: 'thisMonth', createdAt: '2026-12-05T12:00:00Z' }),
      makeDream({ id: 'old', createdAt: '2026-09-01T12:00:00Z' }),
    ];

    expect(filterDreamsByRange(list, 'week', now).map((d) => d.id)).toEqual(['recent']);
    expect(filterDreamsByRange(list, 'month', now).map((d) => d.id)).toEqual([
      'recent',
      'thisMonth',
    ]);
    expect(filterDreamsByRange(list, 'allTime', now)).toHaveLength(3);
  });

  it('groups dreams by local calendar day, newest first', () => {
    const morning = new Date(2026, 11, 27, 8).toISOString();
    const evening = new Date(2026, 11, 27, 20).toISOString();
    const previousDay = new Date(2026, 11, 26, 20).toISOString();
    const groups = groupDreamsByDay([
      makeDream({ id: 'previous', createdAt: previousDay }),
      makeDream({ id: 'morning', createdAt: morning }),
      makeDream({ id: 'evening', createdAt: evening }),
    ]);

    expect(groups).toHaveLength(2);
    expect(groups[0].dreams.map((dream) => dream.id)).toEqual(['evening', 'morning']);
    expect(groups[1].dreams.map((dream) => dream.id)).toEqual(['previous']);
  });
});
