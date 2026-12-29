export const DEFAULT_ELEVENLABS_MODEL_ID = 'eleven_multilingual_v2';
export const DEFAULT_OUTPUT_FORMAT = 'mp3_44100_128';
export const DEFAULT_LANGUAGE_CODE = 'tr';
export const TTS_TIMEOUT_MS = 45_000;
export const MAX_CHUNK_CHARS_CAP = 5_000;
export const MAX_TOTAL_TEXT_CHARS = 60_000;

const MODEL_CHAR_LIMITS: Record<string, number> = {
  eleven_multilingual_v2: 10_000,
  eleven_flash_v2_5: 40_000,
  eleven_turbo_v2_5: 40_000,
  eleven_v3: 5_000,
};

const SAFE_ID_PATTERN = /^[A-Za-z0-9_-]{3,128}$/;

export interface ElevenLabsConfig {
  apiKey: string;
  voiceId: string;
  modelId: string;
  outputFormat: string;
}

export interface ElevenLabsSynthesisInput {
  text: string;
  voiceId: string;
  modelId: string;
  apiKey: string;
  languageCode?: string;
  outputFormat?: string;
}

export interface ElevenLabsSynthesisOutput {
  bytes: Uint8Array;
  mimeType: string;
  characterCount: number;
}

export class TtsProviderFailure extends Error {
  constructor(
    readonly errorCode: string,
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'TtsProviderFailure';
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function getMaxChunkCharsForModel(modelId: string): number {
  const modelLimit = MODEL_CHAR_LIMITS[modelId] ?? 5_000;
  return Math.min(modelLimit, MAX_CHUNK_CHARS_CAP);
}

export function selectElevenLabsConfig(
  apiKeyRaw: string | undefined,
  voiceIdRaw: string | undefined,
  modelIdRaw: string | undefined,
  outputFormatRaw?: string | undefined,
): { config: ElevenLabsConfig } | { errorCode: string; message: string; status: number } {
  const apiKey = apiKeyRaw?.trim();
  if (!apiKey) {
    return {
      errorCode: 'TTS_NOT_CONFIGURED',
      message:
        'Seslendirme servisi henüz yapılandırılmadı. Supabase Secrets içine ELEVENLABS_API_KEY eklenmeli.',
      status: 503,
    };
  }

  const voiceId = voiceIdRaw?.trim();
  if (!voiceId) {
    return {
      errorCode: 'TTS_VOICE_NOT_CONFIGURED',
      message:
        'Seslendirme için bir ses seçilmemiş. Supabase Secrets içine ELEVENLABS_VOICE_ID eklenmeli.',
      status: 503,
    };
  }

  if (!SAFE_ID_PATTERN.test(voiceId)) {
    return {
      errorCode: 'TTS_INVALID_VOICE_ID',
      message: 'Tanımlanan ses kimliği (Voice ID) geçersiz görünüyor.',
      status: 503,
    };
  }

  const candidateModel = modelIdRaw?.trim() || DEFAULT_ELEVENLABS_MODEL_ID;
  const modelId = SAFE_ID_PATTERN.test(candidateModel)
    ? candidateModel
    : DEFAULT_ELEVENLABS_MODEL_ID;

  const candidateFormat = outputFormatRaw?.trim() || DEFAULT_OUTPUT_FORMAT;
  const outputFormat = /^[a-z0-9_]{3,32}$/.test(candidateFormat)
    ? candidateFormat
    : DEFAULT_OUTPUT_FORMAT;

  return {
    config: {
      apiKey,
      voiceId,
      modelId,
      outputFormat,
    },
  };
}

/**
 * Strips light HTML/excess whitespace while keeping Turkish punctuation intact
 * so the voice narrates calmly and naturally.
 */
export function normalizeTextForSpeech(rawText: string): string {
  return rawText
    .replace(/\r\n?/g, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(?:p|div|li|h[1-6])\s*>/gi, '\n')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;|&#160;/gi, ' ')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

/**
 * Splits long narration texts on sentence/paragraph boundaries so each API call
 * respects model limits and protects free-tier monthly credits.
 */
export function splitTextIntoSpeechChunks(
  rawText: string,
  maxChunkChars: number,
): string[] {
  const normalized = normalizeTextForSpeech(rawText);
  if (!normalized) return [];

  const safeLimit = Math.max(200, Math.floor(maxChunkChars));
  if (normalized.length <= safeLimit) {
    return [normalized];
  }

  const paragraphs = normalized
    .split(/\n+/)
    .map((part) => part.trim())
    .filter(Boolean);

  const units: string[] = [];
  for (const paragraph of paragraphs) {
    if (paragraph.length <= safeLimit) {
      units.push(paragraph);
      continue;
    }

    const sentences = paragraph
      .split(/(?<=[.!?…])\s+/)
      .map((sentence) => sentence.trim())
      .filter(Boolean);

    for (const sentence of sentences) {
      if (sentence.length <= safeLimit) {
        units.push(sentence);
        continue;
      }

      // Hard-split extremely long sentence without punctuation at word boundaries.
      const words = sentence.split(/\s+/);
      let buffer = '';
      for (const word of words) {
        if (!buffer) {
          if (word.length <= safeLimit) {
            buffer = word;
          } else {
            for (let i = 0; i < word.length; i += safeLimit) {
              units.push(word.slice(i, i + safeLimit));
            }
          }
          continue;
        }
        if (buffer.length + 1 + word.length <= safeLimit) {
          buffer = `${buffer} ${word}`;
        } else {
          units.push(buffer);
          buffer = word.length <= safeLimit ? word : '';
          if (!buffer) {
            for (let i = 0; i < word.length; i += safeLimit) {
              units.push(word.slice(i, i + safeLimit));
            }
          }
        }
      }
      if (buffer) units.push(buffer);
    }
  }

  const chunks: string[] = [];
  let current = '';
  for (const unit of units) {
    if (!current) {
      current = unit;
    } else if (current.length + 2 + unit.length <= safeLimit) {
      current = `${current}\n\n${unit}`;
    } else {
      chunks.push(current);
      current = unit;
    }
  }
  if (current) chunks.push(current);

  return chunks;
}

export async function buildTtsCacheKey(
  chunkText: string,
  voiceId: string,
  modelId: string,
  outputFormat = DEFAULT_OUTPUT_FORMAT,
): Promise<string> {
  const payload = JSON.stringify({
    v: 1,
    voiceId,
    modelId,
    outputFormat,
    text: chunkText,
  });
  const encoded = new TextEncoder().encode(payload);
  const digest = await crypto.subtle.digest('SHA-256', encoded);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

function extractElevenLabsErrorDetail(payload: unknown): {
  status: string;
  message: string;
} {
  if (!isRecord(payload)) return { status: '', message: '' };
  const detail = payload.detail;
  if (isRecord(detail)) {
    return {
      status: typeof detail.status === 'string' ? detail.status.toLowerCase() : '',
      message: typeof detail.message === 'string' ? detail.message.toLowerCase() : '',
    };
  }
  if (typeof detail === 'string') {
    return { status: '', message: detail.toLowerCase() };
  }
  return {
    status: typeof payload.error === 'string' ? payload.error.toLowerCase() : '',
    message: typeof payload.message === 'string' ? payload.message.toLowerCase() : '',
  };
}

function classifyElevenLabsHttpError(
  httpStatus: number,
  payload: unknown,
): TtsProviderFailure {
  const { status, message } = extractElevenLabsErrorDetail(payload);
  const combined = `${status} ${message}`;

  if (
    /quota_exceeded|insufficient_credits|character_limit|exceeds your quota|credit/.test(
      combined,
    )
  ) {
    return new TtsProviderFailure(
      'TTS_QUOTA_EXCEEDED',
      429,
      'ElevenLabs aylık karakter/kredi sınırına ulaşıldı. Daha sonra veya planını yükselterek tekrar dene.',
    );
  }

  if (
    /paid_plan_required|free_users_not_allowed|library voice|voice_limit|subscription/.test(
      combined,
    )
  ) {
    return new TtsProviderFailure(
      'TTS_VOICE_ACCESS_DENIED',
      403,
      'Seçilen ses bu ElevenLabs planında API üzerinden kullanılamıyor. Ücretsiz planda hazır (Default/Premade) bir ses seçmelisin.',
    );
  }

  if (/voice_not_found/.test(combined) || httpStatus === 404) {
    return new TtsProviderFailure(
      'TTS_VOICE_NOT_FOUND',
      404,
      'Belirtilen ElevenLabs Voice ID bulunamadı. Supabase Secrets ayarını kontrol et.',
    );
  }

  if (httpStatus === 401 || httpStatus === 403) {
    return new TtsProviderFailure(
      'TTS_AUTH_FAILED',
      502,
      'ElevenLabs API anahtarı doğrulanamadı. Supabase Secrets içindeki ELEVENLABS_API_KEY değerini kontrol et.',
    );
  }

  if (httpStatus === 402) {
    return new TtsProviderFailure(
      'TTS_QUOTA_EXCEEDED',
      429,
      'ElevenLabs kredi limiti doldu veya seçilen ses ücretli plan gerektiriyor.',
    );
  }

  if (httpStatus === 429) {
    return new TtsProviderFailure(
      'TTS_RATE_LIMITED',
      429,
      'Seslendirme isteği sınırına ulaşıldı. Kısa bir süre bekleyip tekrar dene.',
    );
  }

  if (httpStatus >= 500) {
    return new TtsProviderFailure(
      'TTS_PROVIDER_UNAVAILABLE',
      503,
      'ElevenLabs servisi geçici olarak kullanılamıyor. Lütfen daha sonra tekrar dene.',
    );
  }

  return new TtsProviderFailure(
    'TTS_PROVIDER_REQUEST_FAILED',
    502,
    'Seslendirme isteği tamamlanamadı. Metin veya ses ayarlarını kontrol edip tekrar dene.',
  );
}

export async function synthesizeWithElevenLabs(
  input: ElevenLabsSynthesisInput,
): Promise<ElevenLabsSynthesisOutput> {
  const outputFormat = input.outputFormat ?? DEFAULT_OUTPUT_FORMAT;
  const languageCode = (input.languageCode ?? DEFAULT_LANGUAGE_CODE).trim().slice(0, 2).toLowerCase();
  const endpoint =
    `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(input.voiceId)}` +
    `?output_format=${encodeURIComponent(outputFormat)}`;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), TTS_TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'xi-api-key': input.apiKey,
        'Content-Type': 'application/json',
        Accept: 'audio/mpeg',
      },
      signal: controller.signal,
      body: JSON.stringify({
        text: input.text,
        model_id: input.modelId,
        language_code: languageCode || DEFAULT_LANGUAGE_CODE,
        voice_settings: {
          stability: 0.55,
          similarity_boost: 0.75,
          style: 0.0,
          use_speaker_boost: true,
        },
      }),
    });

    if (!response.ok) {
      let errorPayload: unknown = null;
      try {
        errorPayload = await response.json();
      } catch {
        errorPayload = null;
      }
      throw classifyElevenLabsHttpError(response.status, errorPayload);
    }

    const buffer = await response.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    if (bytes.byteLength === 0) {
      throw new TtsProviderFailure(
        'TTS_EMPTY_AUDIO',
        502,
        'ElevenLabs boş bir ses yanıtı döndürdü. Lütfen tekrar dene.',
      );
    }

    return {
      bytes,
      mimeType: 'audio/mpeg',
      characterCount: input.text.length,
    };
  } catch (error) {
    if (error instanceof TtsProviderFailure) {
      throw error;
    }
    if (error instanceof Error && error.name === 'AbortError') {
      throw new TtsProviderFailure(
        'TTS_PROVIDER_TIMEOUT',
        504,
        'Seslendirme hazırlanırken zaman aşımı oluştu. Lütfen tekrar dene.',
      );
    }
    throw new TtsProviderFailure(
      'TTS_PROVIDER_CONNECTION_FAILED',
      502,
      'ElevenLabs servisine bağlanılamadı. Lütfen daha sonra tekrar dene.',
    );
  } finally {
    clearTimeout(timeoutId);
  }
}

export function uint8ToBase64(bytes: Uint8Array): string {
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}
