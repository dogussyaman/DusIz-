export type AnalyticsEvent = 'screen_viewed' | 'dream_entry_started' | 'dictionary_opened';

export interface AnalyticsServiceProtocol {
  track(event: AnalyticsEvent, metadata?: Record<string, string>): void;
}

export class NoOpAnalyticsService implements AnalyticsServiceProtocol {
  track(): void {
    // Intentionally disabled until an analytics provider and consent flow are approved.
  }
}
