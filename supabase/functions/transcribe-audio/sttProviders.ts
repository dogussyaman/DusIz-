export type SttProviderName = 'openai_whisper' | 'google_gemini';

export interface SttProviderSelection {
  provider: SttProviderName;
  apiKey: string;
}

export interface SttProviderInput {
  bytes: Uint8Array;
  mimeType: string;
  fileName: string;
  localeTag: string;
}

export class SttProviderFailure extends Error {
  constructor(
    readonly errorCode: string,
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'SttProviderFailure';
  }
}

const STT_TIMEOUT_MS = 45_000;
const OPENAI_ENDPOINT = 'https://api.openai.com/v1/audio/transcriptions';
const GEMINI_MODEL = 'gemini-3.5-flash-lite';
const GEMINI_ENDPOINT =
  `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

const SUPPORTED_AUDIO_MIME_TYPES = new Set([
  'audio/mp4',
  'audio/webm',
  'audio/wav',
  'audio/mpeg',
  'audio/aac',
  'audio/ogg',
  'audio/flac',
]);

export function normalizeAudioMimeType(raw: string | undefined, fileName: string): string | null {
  const mime = (raw ?? '').split(';', 1)[0].trim().toLowerCase();
  if (mime) {
    const normalized = mime === 'audio/m4a' || mime === 'audio/x-m4a'
      ? 'audio/mp4'
      : mime === 'audio/mp3'
        ? 'audio/mpeg'
        : mime === 'audio/x-wav'
          ? 'audio/wav'
          : mime;
    return SUPPORTED_AUDIO_MIME_TYPES.has(normalized) ? normalized : null;
  }

  const extension = fileName.toLowerCase().split('?')[0];
  if (extension.endsWith('.m4a') || extension.endsWith('.mp4')) return 'audio/mp4';
  if (extension.endsWith('.webm')) return 'audio/webm';
  if (extension.endsWith('.wav')) return 'audio/wav';
  if (extension.endsWith('.mp3')) return 'audio/mpeg';
  if (extension.endsWith('.aac')) return 'audio/aac';
  if (extension.endsWith('.ogg')) return 'audio/ogg';
  if (extension.endsWith('.flac')) return 'audio/flac';
  return null;
}

export function isAudioMimeTypeSupportedByProvider(
  provider: SttProviderName,
  mimeType: string,
): boolean {
  if (provider === 'openai_whisper' && mimeType === 'audio/aac') return false;
  return SUPPORTED_AUDIO_MIME_TYPES.has(mimeType);
}

export function selectSttProvider(
  configuredProvider: string | undefined,
  openAiKey: string | undefined,
  geminiKey: string | undefined,
):
  | { selection: SttProviderSelection }
  | { errorCode: string; message: string } {
  const provider = configuredProvider?.trim().toLowerCase();
  if (!provider) {
    return {
      errorCode: 'STT_PROVIDER_NOT_CONFIGURED',
      message: 'Ses-metin sağlayıcısı seçilmemiş. Supabase Secrets içine STT_PROVIDER=openai veya STT_PROVIDER=gemini ekle.',
    };
  }

  if (provider === 'openai') {
    const apiKey = openAiKey?.trim();
    if (!apiKey) {
      return {
        errorCode: 'STT_PROVIDER_KEY_MISSING',
        message: 'Seçilen OpenAI sağlayıcısı yapılandırılmamış. Supabase Secrets içindeki OPENAI_API_KEY değerini ekle.',
      };
    }
    return {
      selection: {
        provider: 'openai_whisper',
        apiKey,
      },
    };
  }

  if (provider === 'gemini') {
    const apiKey = geminiKey?.trim();
    if (!apiKey) {
      return {
        errorCode: 'STT_PROVIDER_KEY_MISSING',
        message: 'Seçilen Gemini sağlayıcısı yapılandırılmamış. Supabase Secrets içindeki GEMINI_API_KEY değerini ekle.',
      };
    }
    return {
      selection: {
        provider: 'google_gemini',
        apiKey,
      },
    };
  }

  return {
    errorCode: 'STT_PROVIDER_INVALID_CONFIG',
    message: 'STT_PROVIDER değeri geçersiz. Supabase Secrets içinde openai veya gemini seç.',
  };
}

function getProviderErrorDetails(payload: unknown): { code: string; type: string } {
  if (!isRecord(payload) || !isRecord(payload.error)) return { code: '', type: '' };
  return {
    code: typeof payload.error.code === 'string' ? payload.error.code.toLowerCase() : '',
    type: typeof payload.error.type === 'string' ? payload.error.type.toLowerCase() : '',
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

async function requestJson(
  url: string,
  init: RequestInit,
  providerName: string,
): Promise<{ response: Response; payload: unknown }> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), STT_TIMEOUT_MS);
  try {
    const response = await fetch(url, { ...init, signal: controller.signal });
    let payload: unknown = null;
    try {
      payload = await response.json();
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') throw error;
      if (response.ok && error instanceof SyntaxError) {
        throw new SttProviderFailure(
          'STT_PROVIDER_INVALID_RESPONSE',
          502,
          `${providerName} geçersiz bir yanıt döndürdü.`,
        );
      }
      if (response.ok) throw error;
    }
    return { response, payload };
  } catch (error) {
    if (error instanceof SttProviderFailure) throw error;
    if (error instanceof Error && error.name === 'AbortError') {
      throw new SttProviderFailure(
        'STT_PROVIDER_TIMEOUT',
        504,
        `${providerName} isteği zaman aşımına uğradı. Lütfen tekrar dene.`,
      );
    }
    if (error instanceof TypeError) {
      throw new SttProviderFailure(
        'STT_PROVIDER_CONNECTION_FAILED',
        502,
        `${providerName} servisine bağlanılamadı. Lütfen daha sonra tekrar dene.`,
      );
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}

function throwProviderHttpFailure(
  provider: SttProviderName,
  response: Response,
  payload: unknown,
): never {
  const providerName = provider === 'openai_whisper' ? 'OpenAI transkripsiyon' : 'Gemini';
  const status = response.status;

  if (status === 401 || status === 403) {
    throw new SttProviderFailure(
      'STT_PROVIDER_AUTH_FAILED',
      502,
      `${providerName} anahtarı doğrulanamadı. Supabase Secrets içindeki ilgili API anahtarını kontrol et.`,
    );
  }

  if (status === 429 && provider === 'openai_whisper') {
    const { code, type } = getProviderErrorDetails(payload);
    if (/quota|billing|spend_limit|usage_limit|insufficient_quota/.test(`${code} ${type}`)) {
      throw new SttProviderFailure(
        'STT_PROVIDER_QUOTA_EXCEEDED',
        429,
        'OpenAI kullanım kotası veya bakiyesi yetersiz. OpenAI hesabının faturalandırma ve kullanım limitlerini kontrol et.',
      );
    }
    if (/rate_limit/.test(`${code} ${type}`)) {
      throw new SttProviderFailure(
        'STT_PROVIDER_RATE_LIMITED',
        429,
        'OpenAI istek sınırına ulaşıldı. Biraz bekleyip tekrar dene.',
      );
    }
    throw new SttProviderFailure(
      'STT_PROVIDER_TEMPORARILY_LIMITED',
      503,
      'OpenAI transkripsiyon servisi şu anda isteği tamamlayamıyor. Biraz sonra tekrar dene.',
    );
  }

  if (status === 429) {
    throw new SttProviderFailure(
      'STT_PROVIDER_RATE_LIMITED',
      429,
      `${providerName} istek sınırına ulaşıldı. Biraz bekleyip tekrar dene.`,
    );
  }
  if (status >= 500) {
    throw new SttProviderFailure(
      'STT_PROVIDER_UNAVAILABLE',
      503,
      `${providerName} şu anda geçici olarak kullanılamıyor. Lütfen daha sonra tekrar dene.`,
    );
  }
  throw new SttProviderFailure(
    'STT_PROVIDER_REQUEST_FAILED',
    502,
    `${providerName} isteği reddetti. Ses biçimini ve sağlayıcı ayarlarını kontrol et.`,
  );
}

export async function transcribeWithOpenAI(
  input: SttProviderInput,
  apiKey: string,
): Promise<string> {
  const form = new FormData();
  const safeBytes = input.bytes.slice();
  const blob = new Blob([safeBytes.buffer as ArrayBuffer], { type: input.mimeType });
  form.append('file', blob, input.fileName || 'dream.m4a');
  form.append('model', 'gpt-transcribe');
  form.append('languages[]', input.localeTag.slice(0, 2).toLowerCase());
  form.append('response_format', 'json');

  const { response, payload } = await requestJson(
    OPENAI_ENDPOINT,
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}` },
      body: form,
    },
    'OpenAI transkripsiyon',
  );
  if (!response.ok) throwProviderHttpFailure('openai_whisper', response, payload);
  return isRecord(payload) && typeof payload.text === 'string' ? payload.text.trim() : '';
}

export async function transcribeWithGemini(
  input: SttProviderInput,
  apiKey: string,
): Promise<string> {
  const langLabel = input.localeTag.toLowerCase().startsWith('tr') ? 'Türkçe' : input.localeTag;
  const { response, payload } = await requestJson(
    GEMINI_ENDPOINT,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                text:
                  `Bu ses kaydını birebir ${langLabel} metne çevir. ` +
                  'Yalnızca konuşulan metni döndür; başlık, açıklama, yorum veya tırnak işareti ekleme.',
              },
              {
                inline_data: {
                  mime_type: input.mimeType,
                  data: uint8ToBase64(input.bytes),
                },
              },
            ],
          },
        ],
      }),
    },
    'Gemini',
  );
  if (!response.ok) throwProviderHttpFailure('google_gemini', response, payload);

  if (!isRecord(payload) || !Array.isArray(payload.candidates)) return '';
  const firstCandidate = payload.candidates[0];
  if (!isRecord(firstCandidate) || !isRecord(firstCandidate.content)) return '';
  const parts = firstCandidate.content.parts;
  if (!Array.isArray(parts)) return '';
  return parts
    .filter((part): part is Record<string, unknown> => isRecord(part))
    .map((part) => (typeof part.text === 'string' ? part.text : ''))
    .join('')
    .trim();
}

function uint8ToBase64(bytes: Uint8Array): string {
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}
