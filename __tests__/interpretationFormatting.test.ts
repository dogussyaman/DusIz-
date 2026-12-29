import { formatInterpretationParagraphs } from '@/features/dreamInterpretations/interpretationFormatting';

describe('formatInterpretationParagraphs', () => {
  it('separates long uninterrupted prose into readable paragraphs', () => {
    expect(
      formatInterpretationParagraphs(
        'Birinci cümle. İkinci cümle. Üçüncü cümle.Dördüncü cümle.',
      ),
    ).toEqual([
      'Birinci cümle. İkinci cümle. Üçüncü cümle.',
      'Dördüncü cümle.',
    ]);
  });

  it('normalizes existing line breaks and HTML breaks without changing text', () => {
    expect(
      formatInterpretationParagraphs(
        'İlk bölüm.<br>İkinci bölüm.\n\nÜçüncü bölüm.',
      ),
    ).toEqual(['İlk bölüm.', 'İkinci bölüm.', 'Üçüncü bölüm.']);
  });

  it('returns no paragraphs for empty content', () => {
    expect(formatInterpretationParagraphs(' \n ')).toEqual([]);
  });
});
