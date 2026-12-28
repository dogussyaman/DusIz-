import i18n from '../localization/i18n';

export type AppErrorKind =
  | 'notConfigured'
  | 'featureNotImplemented'
  | 'unauthorized'
  | 'networkUnavailable'
  | 'invalidInput'
  | 'notFound'
  | 'decodingFailed'
  | 'serverError'
  | 'subscriptionUnavailable'
  | 'unknown';

/**
 * Centralized, user-safe application error class.
 * Error messages NEVER expose private user data, dream contents, or internal credentials.
 */
export class AppError extends Error {
  readonly kind: AppErrorKind;
  readonly detail?: string;
  readonly statusCode?: number;

  private constructor(kind: AppErrorKind, detail?: string, statusCode?: number) {
    super(kind);
    this.name = 'AppError';
    this.kind = kind;
    this.detail = detail;
    this.statusCode = statusCode;
  }

  static notConfigured(service: string): AppError {
    return new AppError('notConfigured', service);
  }

  static featureNotImplemented(feature: string): AppError {
    return new AppError('featureNotImplemented', feature);
  }

  static unauthorized(): AppError {
    return new AppError('unauthorized');
  }

  static networkUnavailable(): AppError {
    return new AppError('networkUnavailable');
  }

  static invalidInput(reason: string): AppError {
    return new AppError('invalidInput', reason);
  }

  static notFound(): AppError {
    return new AppError('notFound');
  }

  static decodingFailed(): AppError {
    return new AppError('decodingFailed');
  }

  static serverError(code?: number): AppError {
    return new AppError('serverError', undefined, code);
  }

  static subscriptionUnavailable(): AppError {
    return new AppError('subscriptionUnavailable');
  }

  static unknown(): AppError {
    return new AppError('unknown');
  }

  get userMessage(): string {
    switch (this.kind) {
      case 'notConfigured':
        return i18n.t('error.notConfigured', { name: this.detail ?? '' });
      case 'featureNotImplemented':
        return i18n.t('error.featureNotImplemented', { name: this.detail ?? '' });
      case 'unauthorized':
        return i18n.t('error.unauthorized');
      case 'networkUnavailable':
        return i18n.t('error.networkUnavailable');
      case 'invalidInput':
        return this.detail ?? i18n.t('error.unknown');
      case 'notFound':
        return i18n.t('error.notFound');
      case 'decodingFailed':
        return i18n.t('error.decodingFailed');
      case 'serverError':
        return i18n.t('error.serverError');
      case 'subscriptionUnavailable':
        return i18n.t('error.subscriptionUnavailable');
      case 'unknown':
        return i18n.t('error.unknown');
    }
  }
}
