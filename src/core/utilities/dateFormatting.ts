/** Formats a Date in a readable medium style using the provided or runtime locale. */
export function formatMediumDate(date: Date, locale?: string): string {
  return new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(date);
}
