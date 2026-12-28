export type LogCategory =
  | 'App'
  | 'Navigation'
  | 'Network'
  | 'Supabase'
  | 'AI'
  | 'Subscription'
  | 'Persistence';

export interface LoggingProtocol {
  debug(message: string, category: LogCategory): void;
  info(message: string, category: LogCategory): void;
  warning(message: string, category: LogCategory): void;
  error(message: string, category: LogCategory): void;
}

/**
 * Privacy-safe logger enforcing project rules:
 * - NEVER log dream content, emails, tokens, or PII.
 * - Avoids noisy stdout logs in production builds.
 */
export class PrivacySafeLogger implements LoggingProtocol {
  private readonly isDev: boolean;

  constructor(isDev: boolean = typeof __DEV__ !== 'undefined' ? __DEV__ : false) {
    this.isDev = isDev;
  }

  debug(message: string, category: LogCategory): void {
    if (this.isDev) {
      // eslint-disable-next-line no-console
      console.debug(`[${category}] ${message}`);
    }
  }

  info(message: string, category: LogCategory): void {
    if (this.isDev) {
      // eslint-disable-next-line no-console
      console.info(`[${category}] ${message}`);
    }
  }

  warning(message: string, category: LogCategory): void {
    if (this.isDev) {
      // eslint-disable-next-line no-console
      console.warn(`[${category}] ${message}`);
    }
  }

  error(message: string, category: LogCategory): void {
    // Only emit static operational errors; never attach payloads or user text.
    // eslint-disable-next-line no-console
    console.error(`[${category}] ${message}`);
  }
}
