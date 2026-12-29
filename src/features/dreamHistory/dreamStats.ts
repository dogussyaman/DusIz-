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

export interface DreamDateGroup {
  key: string;
  date: Date | null;
  dreams: Dream[];
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function groupDreamsByDay(dreams: Dream[]): DreamDateGroup[] {
  const sorted = [...dreams].sort((left, right) => {
    const leftTime = Date.parse(left.createdAt);
    const rightTime = Date.parse(right.createdAt);
    const leftIsValid = Number.isFinite(leftTime);
    const rightIsValid = Number.isFinite(rightTime);
    if (!leftIsValid) return rightIsValid ? 1 : 0;
    if (!rightIsValid) return -1;
    return rightTime - leftTime;
  });
  const groups = new Map<string, DreamDateGroup>();

  for (const dream of sorted) {
    const timestamp = Date.parse(dream.createdAt);
    const date = Number.isFinite(timestamp) ? new Date(timestamp) : null;
    const key = date
      ? `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`
      : 'unknown-date';
    const group = groups.get(key);

    if (group) {
      group.dreams.push(dream);
    } else {
      groups.set(key, {
        key,
        date: date
          ? new Date(date.getFullYear(), date.getMonth(), date.getDate())
          : null,
        dreams: [dream],
      });
    }
  }

  return [...groups.values()];
}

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
