import type { AppEnvironment } from '@/core/config/appEnvironment';
import { AppError } from '@/core/errorHandling/appError';
import type { SupabaseClientProviding } from '@/services/supabase/supabaseClientProvider';

export type TtsSourceType = 'dream_interpretation' | 'dream_analysis';

export interface TextToSpeechRequest {
  text?: string;
  sourceType?: TtsSourceType;
  sourceId?: string;
  chunkIndex?: number;
}

export interface TextToSpeechResult {
  audioUri: string;
  mimeType: string;
  cached: boolean;
  cacheKey: string;
  modelId: string;
  chunkIndex: number;
  totalChunks: number;
  characterCount: number;
}

/**
 * Abstraction for server-side ElevenLabs TTS Edge Function.
 * API keys live strictly in Supabase Secrets and are NEVER bundled in the app.
 */
export interface TextToSpeechProviderProtocol {
  synthesize(request: TextToSpeechRequest): Promise<TextToSpeechResult>;
}

interface TtsEdgeResponse {
  audioUrl?: string;
  audioBase64?: string;
  mimeType?: string;
  cached?: boolean;
  cacheKey?: string;
  modelId?: string;
  chunkIndex?: number;
  totalChunks?: number;
  characterCount?: number;
  error_code?: string;
  message?: string;
}

function ttsErrorMessage(errorCode?: string, fallbackMessage?: string): string {
  switch (errorCode) {
    case 'TTS_NOT_CONFIGURED':
      return 'Seslendirme servisi henüz yapılandırılmadı. Lütfen daha sonra tekrar dene.';
    case 'TTS_VOICE_NOT_CONFIGURED':
    case 'TTS_INVALID_VOICE_ID':
    case 'TTS_VOICE_NOT_FOUND':
      return 'Seslendirme sesi henüz doğru yapılandırılmamış. Supabase Secrets ayarını kontrol et.';
    case 'TTS_AUTH_FAILED':
      return 'Seslendirme servisi yetkilendirilemedi. Supabase Secrets içindeki ELEVENLABS_API_KEY değerini kontrol et.';
    case 'TTS_QUOTA_EXCEEDED':
      return 'ElevenLabs aylık kredi sınırına ulaşıldı. Daha sonra veya planını yükselterek tekrar dene.';
    case 'TTS_VOICE_ACCESS_DENIED':
      return 'Seçilen ses bu ElevenLabs planında API üzerinden kullanılamıyor. Ücretsiz planda hazır (Default/Premade) bir ses seçmelisin.';
    case 'TTS_RATE_LIMITED':
      return 'Seslendirme isteği sınırına ulaşıldı. Kısa bir süre bekleyip tekrar dene.';
    case 'TTS_PROVIDER_TIMEOUT':
      return 'Seslendirme hazırlanırken zaman aşımı oluştu. Lütfen tekrar dene.';
    case 'TTS_PROVIDER_UNAVAILABLE':
      return 'Seslendirme servisi geçici olarak kullanılamıyor. Lütfen daha sonra tekrar dene.';
    case 'TTS_EMPTY_TEXT':
      return 'Seslendirilecek metin bulunamadı.';
    case 'TTS_TEXT_TOO_LONG':
      return 'Bu metin tek seferde seslendirmek için çok uzun.';
    case 'TTS_SOURCE_NOT_FOUND':
      return 'Seslendirilecek içerik bulunamadı.';
    default:
      return (
        fallbackMessage?.trim() ||
        'Seslendirme hazırlanamadı. Lütfen tekrar dene.'
      );
  }
}

export class UnconfiguredTextToSpeechProvider implements TextToSpeechProviderProtocol {
  async synthesize(): Promise<TextToSpeechResult> {
    throw AppError.notConfigured('ElevenLabs Seslendirme');
  }
}

export class SupabaseTextToSpeechProvider implements TextToSpeechProviderProtocol {
  constructor(
    private readonly environment: AppEnvironment,
    private readonly clientProvider: SupabaseClientProviding,
  ) {}

  async synthesize(request: TextToSpeechRequest): Promise<TextToSpeechResult> {
    if (!this.environment.supabaseUrl || !this.environment.supabaseAnonKey) {
      throw AppError.notConfigured('Supabase');
    }

    const client = this.clientProvider.requireClient();
    const { data: sessionData } = await client.auth.getSession();
    const accessToken = sessionData.session?.access_token;

    if (!accessToken) {
      throw AppError.invalidInput(
        'Seslendirme özelliğini kullanmak için önce hesabına giriş yapmalısın.',
      );
    }

    const endpoint = `${this.environment.supabaseUrl.replace(/\/+$/, '')}/functions/v1/text-to-speech`;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 55_000);

    let response: Response;
    try {
      response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: this.environment.supabaseAnonKey,
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          text: request.text,
          sourceType: request.sourceType,
          sourceId: request.sourceId,
          chunkIndex: request.chunkIndex ?? 0,
        }),
        signal: controller.signal,
      });
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        throw AppError.invalidInput(ttsErrorMessage('TTS_PROVIDER_TIMEOUT'));
      }
      throw AppError.networkUnavailable();
    } finally {
      clearTimeout(timeoutId);
    }

    let body: TtsEdgeResponse = {};
    try {
      const rawText = await response.text();
      const parsed: unknown = rawText ? JSON.parse(rawText) : {};
      body =
        typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)
          ? (parsed as TtsEdgeResponse)
          : {};
    } catch {
      body = {};
    }

    if (!response.ok) {
      if (response.status === 401) {
        throw AppError.invalidInput(
          'Oturumun doğrulanamadı. Lütfen çıkış yapıp tekrar giriş yap.',
        );
      }
      if (response.status === 404 && !body.error_code) {
        throw AppError.invalidInput(
          'Seslendirme servisi (text-to-speech) henüz Supabase sunucusuna yüklenmedi.',
        );
      }
      throw AppError.invalidInput(ttsErrorMessage(body.error_code, body.message));
    }

    const mimeType = body.mimeType || 'audio/mpeg';
    const audioUri =
      typeof body.audioUrl === 'string' && body.audioUrl.trim()
        ? body.audioUrl.trim()
        : typeof body.audioBase64 === 'string' && body.audioBase64.trim()
          ? `data:${mimeType};base64,${body.audioBase64.trim()}`
          : '';

    if (!audioUri) {
      throw AppError.invalidInput(
        'Seslendirme yanıtında oynatılabilir ses dosyası bulunamadı.',
      );
    }

    return {
      audioUri,
      mimeType,
      cached: Boolean(body.cached),
      cacheKey: body.cacheKey ?? '',
      modelId: body.modelId ?? '',
      chunkIndex: typeof body.chunkIndex === 'number' ? body.chunkIndex : 0,
      totalChunks: typeof body.totalChunks === 'number' ? Math.max(1, body.totalChunks) : 1,
      characterCount: typeof body.characterCount === 'number' ? body.characterCount : 0,
    };
  }
}

function buildSessionKey(request: TextToSpeechRequest): string | null {
  const chunkIndex = request.chunkIndex ?? 0;
  if (request.sourceType && request.sourceId) {
    return `${request.sourceType}:${request.sourceId}:${chunkIndex}`;
  }
  const normalized = request.text?.trim();
  if (!normalized) return null;
  return `text:${normalized.length}:${normalized.slice(0, 64)}:${normalized.slice(-64)}:${chunkIndex}`;
}

export class TextToSpeechService {
  private readonly sessionCache = new Map<string, TextToSpeechResult>();

  constructor(private readonly provider: TextToSpeechProviderProtocol) {}

  async synthesize(request: TextToSpeechRequest): Promise<TextToSpeechResult> {
    const key = buildSessionKey(request);
    if (key) {
      const hit = this.sessionCache.get(key);
      if (hit) {
        return { ...hit, cached: true };
      }
    }

    const result = await this.provider.synthesize(request);
    if (key) {
      this.sessionCache.set(key, result);
    }
    return result;
  }

  clearSessionCache(): void {
    this.sessionCache.clear();
  }
}

/** Formats playback seconds as MM:SS. */
export function formatPlaybackSeconds(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00';
  const totalSeconds = Math.floor(seconds);
  const minutes = Math.floor(totalSeconds / 60);
  const remainingSeconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(remainingSeconds).padStart(2, '0')}`;
}
