/** Formats a Date in a readable medium style, defaulting to Turkish (tr-TR). */
export function formatMediumDate(date: Date, locale = 'tr-TR'): string {
  return new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(date);
}
