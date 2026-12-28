import type { Dream, DreamMood } from '@/domain/models';

export type DreamStatsRange = 'week' | 'month' | 'allTime';
export type MoodPolarity = 'positive' | 'neutral' | 'negative';

export interface MoodBalanceSummary {
  total: number;
  positiveCount: number;
  neutralCount: number;
  negativeCount: number;
  positivePercent: number;
  neutralPercent: number;
  negativePercent: number;
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function classifyMoodPolarity(mood: DreamMood | null): MoodPolarity {
  switch (mood) {
    case 'calm':
    case 'joyful':
    case 'curious':
      return 'positive';
    case 'anxious':
    case 'unsettling':
      return 'negative';
    case 'mysterious':
    case 'reflective':
    case null:
      return 'neutral';
  }
}

export function filterDreamsByRange(
  dreams: Dream[],
  range: DreamStatsRange,
  now: Date = new Date(),
): Dream[] {
  if (range === 'allTime') {
    return dreams;
  }
  const days = range === 'week' ? 7 : 30;
  const cutoffMs = now.getTime() - days * MS_PER_DAY;
  return dreams.filter((dream) => {
    const ts = Date.parse(dream.createdAt);
    return Number.isFinite(ts) && ts >= cutoffMs;
  });
}

export function calculateMoodBalance(dreams: Dream[]): MoodBalanceSummary {
  let positiveCount = 0;
  let neutralCount = 0;
  let negativeCount = 0;

  for (const dream of dreams) {
    const polarity = classifyMoodPolarity(dream.mood);
    if (polarity === 'positive') {
      positiveCount += 1;
    } else if (polarity === 'negative') {
      negativeCount += 1;
    } else {
      neutralCount += 1;
    }
  }

  const total = dreams.length;
  if (total === 0) {
    return {
      total: 0,
      positiveCount: 0,
      neutralCount: 0,
      negativeCount: 0,
      positivePercent: 0,
      neutralPercent: 0,
      negativePercent: 0,
    };
  }

  const positivePercent = Math.round((positiveCount / total) * 100);
  const negativePercent = Math.round((negativeCount / total) * 100);
  const neutralPercent = Math.max(0, 100 - positivePercent - negativePercent);

  return {
    total,
    positiveCount,
    neutralCount,
    negativeCount,
    positivePercent,
    neutralPercent,
    negativePercent,
  };
}
