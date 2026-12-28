import en from '@/core/localization/en.json';
import tr from '@/core/localization/tr.json';

function flattenKeys(obj: Record<string, unknown>, prefix = ''): string[] {
  const keys: string[] = [];
  for (const [key, value] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      keys.push(...flattenKeys(value as Record<string, unknown>, fullKey));
    } else {
      keys.push(fullKey);
    }
  }
  return keys.sort();
}

describe('Localization completeness', () => {
  it('has identical translation keys in Turkish and English', () => {
    const trKeys = flattenKeys(tr);
    const enKeys = flattenKeys(en);
    expect(enKeys).toEqual(trKeys);
    expect(trKeys.length).toBeGreaterThanOrEqual(60);
  });
});
