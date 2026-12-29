import { AppError } from '../../core/errorHandling/appError';
import type { AppEnvironment } from '../../core/config/appEnvironment';
import { getActiveLocaleTag } from '../../core/localization/i18n';
import { DomainMappers } from '../../data/mappers/domainMappers';
import type { Dream, DreamAnalysis } from '../../domain/models';
import type { DreamAnalysisRepositoryProtocol } from '../../domain/protocols/repositories';
import type { SupabaseClientProviding } from '../supabase/supabaseClientProvider';

export interface DreamSymbolPayload {
  name: string;
  explanation: string;
}

/**
 * Structured JSON response expected from our backend AI Edge Function.
 * The mobile client NEVER calls third-party AI providers directly.
 */
export interface DreamAnalysisResponse {
  summary: string;
  symbols: DreamSymbolPayload[];
  emotional_themes: string[];
  interpretation: string;
  reflection_questions: string[];
  disclaimer: string;
}

export interface DreamAnalysisRequestPayload {
  dreamId: string;
  promptTemplateVersion: string;
  localeIdentifier: string;
  title: string;
  content: string;
  mood: string | null;
}

export interface DreamAnalysisProviderProtocol {
  requestAnalysis(payload: DreamAnalysisRequestPayload): Promise<DreamAnalysisResponse>;
}

interface DreamAnalysisEdgeResponse extends Partial<DreamAnalysisResponse> {
  error_code?: string;
}

function isDreamAnalysisResponse(value: unknown): value is DreamAnalysisResponse {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const result = value as Record<string, unknown>;
  return (
    typeof result.summary === 'string' &&
    Array.isArray(result.symbols) &&
    result.symbols.every(
      (symbol) =>
        typeof symbol === 'object' &&
        symbol !== null &&
        typeof (symbol as Record<string, unknown>).name === 'string' &&
        typeof (symbol as Record<string, unknown>).explanation === 'string',
    ) &&
    Array.isArray(result.emotional_themes) &&
    result.emotional_themes.every((theme) => typeof theme === 'string') &&
    typeof result.interpretation === 'string' &&
    Array.isArray(result.reflection_questions) &&
    result.reflection_questions.every((question) => typeof question === 'string') &&
    typeof result.disclaimer === 'string'
  );
}

function dreamAnalysisErrorMessage(errorCode: string | undefined): string {
  switch (errorCode) {
    case 'AI_PROVIDER_NOT_CONFIGURED':
      return 'Rüya analizi servisi henüz yapılandırılmadı. Lütfen daha sonra tekrar dene.';
    case 'AI_PROVIDER_AUTH_FAILED':
      return 'Rüya analizi servisi şu anda yetkilendirilemiyor. Lütfen daha sonra tekrar dene.';
    case 'AI_RATE_LIMITED':
      return 'Rüya analizi isteği sınırına ulaşıldı. Biraz bekleyip tekrar dene.';
    case 'AI_MODEL_UNAVAILABLE':
      return 'Seçilen analiz modeli geçici olarak kullanılamıyor. Lütfen daha sonra tekrar dene.';
    case 'AI_EMPTY_RESPONSE':
      return 'Rüya analizi servisi boş yanıt verdi. Lütfen tekrar dene.';
    case 'AI_JSON_PARSE_ERROR':
      return 'Rüya analizi yanıtı okunamadı. Lütfen tekrar dene.';
    case 'AI_INVALID_RESPONSE':
    case 'AI_INVALID_PROVIDER_RESPONSE':
      return 'Rüya analizi beklenen biçimde oluşturulamadı. Lütfen tekrar dene.';
    case 'AI_REQUEST_TIMEOUT':
      return 'Rüya analizi zaman aşımına uğradı. Lütfen tekrar dene.';
    case 'AI_CONNECTION_FAILED':
      return 'Rüya analizi servisine bağlanılamadı. İnternet bağlantını kontrol edip tekrar dene.';
    case 'DREAM_NOT_FOUND':
      return 'Rüya bulunamadı veya erişim iznin yok.';
    case 'AI_ANALYSIS_CONTEXT_FAILED':
      return 'Önceki analizlerinden bağlam alınamadı. Lütfen tekrar dene.';
    case 'AI_ANALYSIS_STORAGE_UNAVAILABLE':
    case 'AI_ANALYSIS_CONFIG_MISSING':
    case 'AI_ANALYSIS_STORAGE_FAILED':
      return 'Analiz şu anda kaydedilemiyor. Lütfen daha sonra tekrar dene.';
    default:
      return 'Rüya analizi tamamlanamadı. Lütfen daha sonra tekrar dene.';
  }
}

/**
 * Calls the authenticated Edge Function; dream text and provider credentials stay server-side.
 */
export class SupabaseDreamAnalysisProvider implements DreamAnalysisProviderProtocol {
  constructor(
    private readonly environment: AppEnvironment,
    private readonly clientProvider: SupabaseClientProviding,
  ) {}

  async requestAnalysis(payload: DreamAnalysisRequestPayload): Promise<DreamAnalysisResponse> {
    if (!this.environment.supabaseUrl || !this.environment.supabaseAnonKey) {
      throw AppError.notConfigured('Supabase');
    }

    const client = this.clientProvider.requireClient();
    const { data: sessionData } = await client.auth.getSession();
    const accessToken = sessionData.session?.access_token;
    if (!accessToken) {
      throw AppError.invalidInput('Rüya analizi için önce hesabına giriş yapmalısın.');
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 60_000);
    let response: Response;
    try {
      response = await fetch(
        `${this.environment.supabaseUrl.replace(/\/+$/, '')}/functions/v1/transcribe-audio`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            apikey: this.environment.supabaseAnonKey,
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify({ action: 'analyze_dream', dreamId: payload.dreamId }),
          signal: controller.signal,
        },
      );
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        throw AppError.invalidInput(dreamAnalysisErrorMessage('AI_REQUEST_TIMEOUT'));
      }
      throw AppError.networkUnavailable();
    } finally {
      clearTimeout(timeoutId);
    }

    let body: DreamAnalysisEdgeResponse;
    try {
      const rawBody = await response.text();
      const parsedBody: unknown = rawBody ? JSON.parse(rawBody) : {};
      body =
        typeof parsedBody === 'object' && parsedBody !== null && !Array.isArray(parsedBody)
          ? (parsedBody as DreamAnalysisEdgeResponse)
          : {};
    } catch {
      throw AppError.invalidInput(dreamAnalysisErrorMessage('AI_INVALID_PROVIDER_RESPONSE'));
    }

    if (!response.ok) {
      if (response.status === 401) {
        throw AppError.invalidInput('Oturumun doğrulanamadı. Lütfen tekrar giriş yap.');
      }
      throw AppError.invalidInput(dreamAnalysisErrorMessage(body.error_code));
    }

    if (!isDreamAnalysisResponse(body)) {
      throw AppError.invalidInput(dreamAnalysisErrorMessage('AI_INVALID_RESPONSE'));
    }
    return body;
  }
}

export interface DreamPromptBuilderProtocol {
  buildPayload(dream: Dream, localeTag?: string): DreamAnalysisRequestPayload;
}

export interface DreamAnalysisServiceProtocol {
  analyze(dream: Dream): Promise<DreamAnalysis>;
}

export class DefaultDreamPromptBuilder implements DreamPromptBuilderProtocol {
  static readonly currentTemplateVersion = 'v2';

  buildPayload(dream: Dream, localeTag?: string): DreamAnalysisRequestPayload {
    return {
      dreamId: dream.id,
      promptTemplateVersion: DefaultDreamPromptBuilder.currentTemplateVersion,
      localeIdentifier: localeTag ?? getActiveLocaleTag(),
      title: dream.title,
      content: dream.content,
      mood: dream.mood,
    };
  }
}

export class UnconfiguredDreamAnalysisProvider implements DreamAnalysisProviderProtocol {
  async requestAnalysis(): Promise<DreamAnalysisResponse> {
    throw AppError.notConfigured('Yapay Zekâ Rüya Analizi Backend');
  }
}

export class DreamAnalysisService implements DreamAnalysisServiceProtocol {
  constructor(
    private readonly provider: DreamAnalysisProviderProtocol,
    private readonly promptBuilder: DreamPromptBuilderProtocol,
    private readonly repository: DreamAnalysisRepositoryProtocol,
  ) {}

  async analyze(dream: Dream): Promise<DreamAnalysis> {
    const payload = this.promptBuilder.buildPayload(dream);
    const response = await this.provider.requestAnalysis(payload);
    const analysis = DomainMappers.analysisResponseToDomain(response, dream.id);
    return this.repository.saveAnalysis(analysis);
  }
}
