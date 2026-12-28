import { generateUuid, isValidUuid } from '@/core/utilities/uuid';

describe('uuid utility', () => {
  it('generates valid unique RFC 4122 v4 UUIDs compatible with PostgreSQL uuid PKs', () => {
    const a = generateUuid();
    const b = generateUuid();
    expect(isValidUuid(a)).toBe(true);
    expect(isValidUuid(b)).toBe(true);
    expect(a).not.toBe(b);
  });

  it('rejects legacy non-UUID identifiers', () => {
    expect(isValidUuid('dream-abc-123')).toBe(false);
    expect(isValidUuid('local-guest')).toBe(false);
    expect(isValidUuid('')).toBe(false);
  });
});
