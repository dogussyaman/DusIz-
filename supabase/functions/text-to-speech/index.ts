// DreamGuide Edge Function: text-to-speech
// Synthesizes calm, natural Turkish narration via ElevenLabs TTS API.
// Security:
// - Requires valid Supabase user JWT.
// - ELEVENLABS_API_KEY, ELEVENLABS_VOICE_ID, ELEVENLABS_MODEL_ID live ONLY in Supabase Secrets.
// - Never logs dream text, interpretation text, or API credentials (KVKK privacy rule).
// Cost control:
// - Splits long texts on sentence boundaries so each request respects model/free-tier limits.
// - Caches generated MP3 files in private Supabase Storage bucket `tts-audio`:
//     • Shared archive entries (dream_interpretation): interpretations/{sha256}.mp3
//     • Personal dream analyses / custom texts:       users/{userId}/{sha256}.mp3

import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2';
import {
  buildTtsCacheKey,
  getMaxChunkCharsForModel,
  MAX_TOTAL_TEXT_CHARS,
  selectElevenLabsConfig,
  splitTextIntoSpeechChunks,
  synthesizeWithElevenLabs,
  TtsProviderFailure,
  uint8ToBase64,
} from './ttsProvider.ts';

const TTS_BUCKET = 'tts-audio';
const SIGNED_URL_TTL_SECONDS = 3600;
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function jsonResponse(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, 'Content-Type': 'application/json; charset=utf-8' },
  });
}

function getSupabaseSecretKey(): string | null {
  const serializedKeys = Deno.env.get('SUPABASE_SECRET_KEYS');
  if (serializedKeys) {
    try {
      const keys: unknown = JSON.parse(serializedKeys);
      if (isRecord(keys) && typeof keys.default === 'string' && keys.default.trim()) {
        return keys.default.trim();
      }
    } catch {
      return null;
    }
  }
  return Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')?.trim() || null;
}

async function ensureTtsBucket(serviceClient: SupabaseClient): Promise<boolean> {
  try {
    const { data, error } = await serviceClient.storage.getBucket(TTS_BUCKET);
    if (!error && data) return true;
    const { error: createError } = await serviceClient.storage.createBucket(TTS_BUCKET, {
      public: false,
      fileSizeLimit: 10 * 1024 * 1024,
      allowedMimeTypes: ['audio/mpeg'],
    });
    if (createError && !createError.message.toLowerCase().includes('already exists')) {
      console.error('[text-to-speech] Could not ensure cache bucket.');
      return false;
    }
    return true;
  } catch {
    console.error('[text-to-speech] Bucket lookup threw unexpectedly.');
    return false;
  }
}

async function createSignedAudioUrl(
  serviceClient: SupabaseClient,
  objectPath: string,
): Promise<string | null> {
  try {
    const { data, error } = await serviceClient.storage
      .from(TTS_BUCKET)
      .createSignedUrl(objectPath, SIGNED_URL_TTL_SECONDS);
    if (error || !data?.signedUrl) {
      return null;
    }
    return data.signedUrl;
  } catch {
    return null;
  }
}

async function resolveNarrationText(
  body: Record<string, unknown>,
  authenticatedClient: SupabaseClient,
): Promise<
  | { text: string; sourceScope: 'interpretations' | 'users' }
  | { errorCode: string; message: string; status: number }
> {
  const sourceType = typeof body.sourceType === 'string' ? body.sourceType.trim() : '';
  const sourceId = typeof body.sourceId === 'string' ? body.sourceId.trim() : '';

  if (sourceType === 'dream_interpretation' && sourceId) {
    if (!UUID_PATTERN.test(sourceId)) {
      return {
        errorCode: 'TTS_INVALID_SOURCE',
        message: 'Seslendirilecek rüya tabiri kimliği geçersiz.',
        status: 400,
      };
    }

    const { data, error } = await authenticatedClient
      .from('dream_interpretations')
      .select('soru, icerik')
      .eq('id', sourceId)
      .maybeSingle();

    if (error || !data || typeof data.icerik !== 'string' || !data.icerik.trim()) {
      return {
        errorCode: 'TTS_SOURCE_NOT_FOUND',
        message: 'Seslendirilecek rüya tabiri bulunamadı.',
        status: 404,
      };
    }

    const heading = typeof data.soru === 'string' ? data.soru.trim() : '';
    const content = data.icerik.trim();
    return {
      text: heading ? `${heading}. ${content}` : content,
      sourceScope: 'interpretations',
    };
  }

  const rawText = typeof body.text === 'string' ? body.text.trim() : '';
  if (!rawText) {
    return {
      errorCode: 'TTS_EMPTY_TEXT',
      message: 'Seslendirilecek metin bulunamadı.',
      status: 400,
    };
  }

  if (rawText.length > MAX_TOTAL_TEXT_CHARS) {
    return {
      errorCode: 'TTS_TEXT_TOO_LONG',
      message: 'Bu metin seslendirme için çok uzun.',
      status: 400,
    };
  }

  return { text: rawText, sourceScope: 'users' };
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  if (req.method !== 'POST') {
    return jsonResponse(
      { error_code: 'METHOD_NOT_ALLOWED', message: 'Yalnızca POST desteklenir.' },
      405,
    );
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const supabaseAnonKey =
    Deno.env.get('SUPABASE_ANON_KEY') ?? Deno.env.get('SUPABASE_PUBLISHABLE_KEY');
  const authHeader = req.headers.get('Authorization');

  if (!supabaseUrl || !supabaseAnonKey || !authHeader) {
    return jsonResponse({ error_code: 'UNAUTHORIZED', message: 'Giriş yapmalısın.' }, 401);
  }

  const authenticatedClient = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: authHeader } },
  });
  const { data: userData, error: userError } = await authenticatedClient.auth.getUser();
  if (userError || !userData.user) {
    return jsonResponse(
      { error_code: 'UNAUTHORIZED', message: 'Oturum doğrulanamadı.' },
      401,
    );
  }

  let body: Record<string, unknown>;
  try {
    const parsed: unknown = await req.json();
    if (!isRecord(parsed)) {
      return jsonResponse(
        { error_code: 'INVALID_REQUEST', message: 'Geçersiz istek gövdesi.' },
        400,
      );
    }
    body = parsed;
  } catch {
    return jsonResponse(
      { error_code: 'INVALID_REQUEST', message: 'Geçersiz JSON verisi.' },
      400,
    );
  }

  const configResult = selectElevenLabsConfig(
    Deno.env.get('ELEVENLABS_API_KEY'),
    Deno.env.get('ELEVENLABS_VOICE_ID'),
    Deno.env.get('ELEVENLABS_MODEL_ID'),
    Deno.env.get('ELEVENLABS_OUTPUT_FORMAT'),
  );
  if (!('config' in configResult)) {
    return jsonResponse(
      { error_code: configResult.errorCode, message: configResult.message },
      configResult.status,
    );
  }
  const { config } = configResult;

  const textResult = await resolveNarrationText(body, authenticatedClient);
  if ('errorCode' in textResult) {
    return jsonResponse(
      { error_code: textResult.errorCode, message: textResult.message },
      textResult.status,
    );
  }

  const maxChunkChars = getMaxChunkCharsForModel(config.modelId);
  const chunks = splitTextIntoSpeechChunks(textResult.text, maxChunkChars);
  if (chunks.length === 0) {
    return jsonResponse(
      { error_code: 'TTS_EMPTY_TEXT', message: 'Seslendirilecek metin bulunamadı.' },
      400,
    );
  }

  const requestedIndex =
    typeof body.chunkIndex === 'number' && Number.isInteger(body.chunkIndex)
      ? body.chunkIndex
      : 0;
  if (requestedIndex < 0 || requestedIndex >= chunks.length) {
    return jsonResponse(
      { error_code: 'TTS_INVALID_CHUNK', message: 'Geçersiz ses bölümü istendi.' },
      400,
    );
  }

  const chunkText = chunks[requestedIndex];
  const cacheKey = await buildTtsCacheKey(
    chunkText,
    config.voiceId,
    config.modelId,
    config.outputFormat,
  );
  const objectPath =
    textResult.sourceScope === 'interpretations'
      ? `interpretations/${cacheKey}.mp3`
      : `users/${userData.user.id}/${cacheKey}.mp3`;

  const serviceRoleKey = getSupabaseSecretKey();
  const serviceClient = serviceRoleKey
    ? createClient(supabaseUrl, serviceRoleKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      })
    : null;

  let storageReady = false;
  if (serviceClient) {
    storageReady = await ensureTtsBucket(serviceClient);
    if (storageReady) {
      const existingUrl = await createSignedAudioUrl(serviceClient, objectPath);
      if (existingUrl) {
        return jsonResponse(
          {
            audioUrl: existingUrl,
            mimeType: 'audio/mpeg',
            cached: true,
            cacheKey,
            modelId: config.modelId,
            chunkIndex: requestedIndex,
            totalChunks: chunks.length,
            characterCount: chunkText.length,
          },
          200,
        );
      }
    }
  }

  try {
    const synthesis = await synthesizeWithElevenLabs({
      text: chunkText,
      voiceId: config.voiceId,
      modelId: config.modelId,
      apiKey: config.apiKey,
      outputFormat: config.outputFormat,
    });

    if (serviceClient && storageReady) {
      const { error: uploadError } = await serviceClient.storage
        .from(TTS_BUCKET)
        .upload(objectPath, synthesis.bytes, {
          contentType: synthesis.mimeType,
          cacheControl: '31536000',
          upsert: true,
        });

      if (!uploadError) {
        const signedUrl = await createSignedAudioUrl(serviceClient, objectPath);
        if (signedUrl) {
          return jsonResponse(
            {
              audioUrl: signedUrl,
              mimeType: synthesis.mimeType,
              cached: false,
              cacheKey,
              modelId: config.modelId,
              chunkIndex: requestedIndex,
              totalChunks: chunks.length,
              characterCount: synthesis.characterCount,
            },
            200,
          );
        }
      } else {
        console.error('[text-to-speech] Cache upload failed; falling back to inline audio.');
      }
    }

    return jsonResponse(
      {
        audioBase64: uint8ToBase64(synthesis.bytes),
        mimeType: synthesis.mimeType,
        cached: false,
        cacheKey,
        modelId: config.modelId,
        chunkIndex: requestedIndex,
        totalChunks: chunks.length,
        characterCount: synthesis.characterCount,
      },
      200,
    );
  } catch (err) {
    if (err instanceof TtsProviderFailure) {
      console.error('[text-to-speech] Provider failure:', {
        errorCode: err.errorCode,
        modelId: config.modelId,
        status: err.status,
      });
      return jsonResponse(
        { error_code: err.errorCode, message: err.message },
        err.status,
      );
    }
    console.error('[text-to-speech] Unexpected synthesis error.');
    return jsonResponse(
      {
        error_code: 'TTS_PROVIDER_FAILED',
        message: 'Seslendirme hazırlanırken beklenmeyen bir hata oluştu. Lütfen tekrar dene.',
      },
      502,
    );
  }
});
