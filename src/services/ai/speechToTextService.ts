import type { AppEnvironment } from '@/core/config/appEnvironment';
import { AppError } from '@/core/errorHandling/appError';
import type { SupabaseClientProviding } from '@/services/supabase/supabaseClientProvider';

export interface SpeechTranscriptionRequest {
  /** Local file URI recorded via expo-audio (e.g. file:///.../recording.m4a). */
  audioUri: string;
  /** BCP-47 language tag. Defaults to Turkish ('tr-TR'). */
  localeTag?: string;
}

export interface SpeechTranscriptionResult {
  text: string;
  localeTag: string;
  durationSeconds?: number;
  provider?: string;
}

/**
 * Abstraction for backend Whisper / Gemini Audio Edge Functions
 * or future native on-device speech recognition.
 * API keys must NEVER be bundled inside the mobile app.
 */
export interface SpeechToTextProviderProtocol {
  transcribe(request: SpeechTranscriptionRequest): Promise<SpeechTranscriptionResult>;
}

export class UnconfiguredSpeechToTextProvider implements SpeechToTextProviderProtocol {
  async transcribe(): Promise<SpeechTranscriptionResult> {
    throw AppError.notConfigured('Türkçe Ses-Metin (Speech-to-Text)');
  }
}

interface TranscribeEdgeResponse {
  text?: string;
  localeTag?: string;
  provider?: string;
  error_code?: string;
  message?: string;
}

const BASE64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

/** Pure-JS Uint8Array → Base64 encoder (safe in Hermes/RN without relying on global btoa). */
function uint8ToBase64(bytes: Uint8Array): string {
  let output = '';
  const len = bytes.length;
  for (let i = 0; i < len; i += 3) {
    const a = bytes[i];
    const b = i + 1 < len ? bytes[i + 1] : 0;
    const c = i + 2 < len ? bytes[i + 2] : 0;
    const triplet = (a << 16) | (b << 8) | c;

    output += BASE64_CHARS[(triplet >> 18) & 0x3f];
    output += BASE64_CHARS[(triplet >> 12) & 0x3f];
    output += i + 1 < len ? BASE64_CHARS[(triplet >> 6) & 0x3f] : '=';
    output += i + 2 < len ? BASE64_CHARS[triplet & 0x3f] : '=';
  }
  return output;
}

async function readLocalAudioAsBase64(audioUri: string): Promise<{
  base64: string;
  byteLength: number;
}> {
  const fileResponse = await fetch(audioUri);
  const buffer = await fileResponse.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  return {
    base64: uint8ToBase64(bytes),
    byteLength: bytes.byteLength,
  };
}

/**
 * Calls the authenticated Supabase `transcribe-audio` Edge Function using Base64 JSON.
 * Avoids React Native / Expo SDK 58 `Unsupported FormDataPart implementation` errors.
 * Supports OpenAI Whisper and Google Gemini on the server with zero keys on device.
 */
export class SupabaseSpeechToTextProvider implements SpeechToTextProviderProtocol {
  constructor(
    private readonly environment: AppEnvironment,
    private readonly clientProvider: SupabaseClientProviding,
  ) {}

  async transcribe(request: SpeechTranscriptionRequest): Promise<SpeechTranscriptionResult> {
    if (!this.environment.supabaseUrl || !this.environment.supabaseAnonKey) {
      throw AppError.notConfigured('Supabase');
    }

    const client = this.clientProvider.requireClient();
    const { data: sessionData } = await client.auth.getSession();
    const accessToken = sessionData.session?.access_token;

    if (!accessToken) {
      throw AppError.invalidInput(
        'Ses kaydını metne çevirmek için önce hesabına giriş yapmalısın.',
      );
    }

    const localeTag = request.localeTag ?? 'tr-TR';
    const fileName = request.audioUri.split('/').pop() || 'dream.m4a';
    const lowerName = fileName.toLowerCase();
    const mimeType = lowerName.endsWith('.m4a') || lowerName.endsWith('.mp4')
      ? 'audio/mp4'
      : lowerName.endsWith('.webm')
        ? 'audio/webm'
        : lowerName.endsWith('.wav')
          ? 'audio/wav'
          : lowerName.endsWith('.mp3')
            ? 'audio/mpeg'
            : lowerName.endsWith('.aac')
              ? 'audio/aac'
              : lowerName.endsWith('.ogg')
                ? 'audio/ogg'
                : lowerName.endsWith('.flac')
                  ? 'audio/flac'
                  : null;

    if (!mimeType) {
      throw AppError.invalidInput(
        'Ses biçimi desteklenmiyor. M4A, MP4, WebM, WAV, MP3, AAC, OGG veya FLAC kullan.',
      );
    }

    const endpoint = `${this.environment.supabaseUrl.replace(/\/+$/, '')}/functions/v1/transcribe-audio`;
    const isDev = typeof __DEV__ !== 'undefined' && __DEV__;

    let audioBase64 = '';
    let byteLength = 0;
    try {
      const encoded = await readLocalAudioAsBase64(request.audioUri);
      audioBase64 = encoded.base64;
      byteLength = encoded.byteLength;
    } catch (err) {
      if (isDev) {
        // eslint-disable-next-line no-console
        console.error('[STT] Failed to read local audio file', {
          name: err instanceof Error ? err.name : typeof err,
          message: err instanceof Error ? err.message : String(err),
        });
      }
      throw AppError.invalidInput('Kaydedilen ses dosyası okunamadı. Lütfen tekrar kaydet.');
    }

    if (byteLength === 0) {
      throw AppError.invalidInput('Ses kaydı boş görünüyor. Lütfen tekrar kaydet.');
    }

    if (isDev) {
      // eslint-disable-next-line no-console
      console.info('[STT] Sending audio request', {
        endpoint,
        localeTag,
        mimeType,
        byteLength,
        hasAccessToken: Boolean(accessToken),
      });
    }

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
          audioBase64,
          mimeType,
          fileName,
          localeTag,
        }),
      });
    } catch (err) {
      if (isDev) {
        // eslint-disable-next-line no-console
        console.error('[STT] fetch() threw error', {
          name: err instanceof Error ? err.name : typeof err,
          message: err instanceof Error ? err.message : String(err),
        });
      }
      throw AppError.networkUnavailable();
    }

    let body: TranscribeEdgeResponse = {};
    let rawText = '';
    try {
      rawText = await response.text();
      const parsedBody: unknown = rawText ? JSON.parse(rawText) : {};
      body =
        typeof parsedBody === 'object' && parsedBody !== null && !Array.isArray(parsedBody)
          ? (parsedBody as TranscribeEdgeResponse)
          : {};
    } catch {
      body = {};
    }

    if (isDev) {
      // eslint-disable-next-line no-console
      console.info('[STT] Edge response received', {
        status: response.status,
        ok: response.ok,
        errorCode: body.error_code ?? null,
        provider: body.provider ?? null,
        hasText: Boolean(body.text),
      });
    }

    if (!response.ok) {
      if (response.status === 401) {
        throw AppError.invalidInput(
          'Oturumun doğrulanamadı. Lütfen çıkış yapıp tekrar giriş yap.',
        );
      }
      if (body.error_code === 'UNSUPPORTED_AUDIO_FORMAT') {
        throw AppError.invalidInput(body.message ?? 'Ses biçimi desteklenmiyor.');
      }
      if (response.status === 404) {
        throw AppError.invalidInput(
          'Ses-metin servisi (transcribe-audio) henüz Supabase sunucusuna yüklenmedi.',
        );
      }
      if (body.error_code?.startsWith('STT_PROVIDER_')) {
        throw AppError.invalidInput(
          body.message ?? 'Ses-metin sağlayıcısı isteği tamamlayamadı. Lütfen tekrar dene.',
        );
      }
      if (body.error_code === 'STT_FAILED') {
        throw AppError.invalidInput('Ses metne çevrilemedi. Lütfen tekrar dene.');
      }
      if (response.status === 503) {
        throw AppError.invalidInput(
          body.message ?? 'Ses-metin sağlayıcı anahtarı (Gemini/OpenAI) henüz Supabase Secrets içine eklenmedi.',
        );
      }
      if (response.status === 429) {
        throw AppError.invalidInput(
          body.message ?? 'Ses-metin sağlayıcısının kullanım sınırına ulaşıldı. Biraz bekleyip tekrar dene.',
        );
      }
      if (response.status === 504) {
        throw AppError.invalidInput(
          body.message ?? 'Ses-metin isteği zaman aşımına uğradı. Lütfen tekrar dene.',
        );
      }
      if (response.status === 422) {
        throw AppError.invalidInput(
          body.message ?? 'Ses kaydında anlaşılır konuşma tespit edilemedi.',
        );
      }
      throw AppError.serverError(response.status);
    }

    const text = (body.text ?? '').trim();
    if (!text) {
      throw AppError.invalidInput('Ses kaydından metin çıkarılamadı. Lütfen tekrar dene.');
    }

    return {
      text,
      localeTag: body.localeTag ?? localeTag,
      provider: body.provider,
    };
  }
}

export class SpeechToTextService {
  constructor(private readonly provider: SpeechToTextProviderProtocol) {}

  async transcribeDreamAudio(
    audioUri: string,
    localeTag = 'tr-TR',
  ): Promise<SpeechTranscriptionResult> {
    return this.provider.transcribe({ audioUri, localeTag });
  }
}

/** Normalize expo-audio metering dBFS (-55..-4) into 0..1 for UI reactivity. */
export function normalizeMeteringDb(meteringDb?: number): number {
  if (typeof meteringDb !== 'number' || !Number.isFinite(meteringDb)) {
    return 0;
  }
  const clamped = Math.max(-55, Math.min(-4, meteringDb));
  return (clamped + 55) / 51;
}

/** Format recording duration milliseconds as MM:SS. */
export function formatDurationMillis(durationMillis: number): string {
  const totalSeconds = Math.max(0, Math.floor(durationMillis / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}
