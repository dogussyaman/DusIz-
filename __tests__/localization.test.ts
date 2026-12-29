import i18n, { APP_LANGUAGE, APP_LOCALE_TAG, getActiveLocaleTag } from '@/core/localization/i18n';
import tr from '@/core/localization/tr.json';

function collectLeafEntries(
  obj: Record<string, unknown>,
  prefix = '',
): Array<[string, unknown]> {
  const entries: Array<[string, unknown]> = [];
  for (const [key, value] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      entries.push(...collectLeafEntries(value as Record<string, unknown>, fullKey));
    } else {
      entries.push([fullKey, value]);
    }
  }
  return entries;
}

describe('Turkish-only localization', () => {
  it('configures i18n strictly for Turkish (tr / tr-TR)', () => {
    expect(APP_LANGUAGE).toBe('tr');
    expect(APP_LOCALE_TAG).toBe('tr-TR');
    expect(i18n.language).toBe('tr');
    expect(getActiveLocaleTag()).toBe('tr-TR');
    expect(Object.keys(i18n.options.resources ?? {})).toEqual(['tr']);
  });

  it('contains non-empty Turkish translation strings', () => {
    const entries = collectLeafEntries(tr);
    expect(entries.length).toBeGreaterThanOrEqual(60);
    for (const [key, value] of entries) {
      expect(typeof value).toBe('string');
      expect((value as string).trim().length).toBeGreaterThan(0);
      expect(key.length).toBeGreaterThan(0);
    }
  });
});
