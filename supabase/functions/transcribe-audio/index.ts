// DreamGuide Edge Function: transcribe-audio
// Converts recorded Turkish dream audio (.m4a/.mp4/.aac/.wav/.mp3/.webm) to text.
// Accepts BOTH:
//   - application/json: { audioBase64, mimeType?, fileName?, localeTag? } (Expo SDK 58 recommended)
//   - multipart/form-data: audio File + optional localeTag
// Security:
// - Requires valid Supabase user JWT.
// - AI provider API keys live ONLY in Supabase Edge Function Secrets:
//     • STT_PROVIDER=openai|gemini selects one provider explicitly.
//     • OPENAI_API_KEY for gpt-transcribe, or GEMINI_API_KEY for Gemini 3.5 Flash-Lite.
// - NEVER logs audio data or transcribed dream text (KVKK privacy rule).

import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2';
import {
  isAudioMimeTypeSupportedByProvider,
  normalizeAudioMimeType,
  selectSttProvider,
  SttProviderFailure,
  transcribeWithGemini,
  transcribeWithOpenAI,
} from './sttProviders.ts';

const MAX_AUDIO_BYTES = 15 * 1024 * 1024; // 15 MB
const OPENROUTER_ENDPOINT = 'https://openrouter.ai/api/v1/chat/completions';
const OPENROUTER_MODEL = 'nvidia/nemotron-3.5-super-vl:free';
const DREAM_ANALYSIS_TIMEOUT_MS = 45_000;
const DREAM_ANALYSIS_DISCLAIMER =
  'Bu yorum sembolik ve öznel bir değerlendirmedir; bilimsel kesinlik, gelecek tahmini veya tıbbi/psikolojik teşhis değildir.';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function jsonResponse(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, 'Content-Type': 'application/json; charset=utf-8' },
  });
}

function base64ToUint8(base64: string): Uint8Array {
  const clean = base64.includes(',') ? base64.slice(base64.indexOf(',') + 1) : base64;
  const binary = atob(clean.trim());
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function normalizeLocale(raw: string | null | undefined): string {
  const cleaned = (raw ?? 'tr-TR').trim();
  return /^[a-z]{2}(-[A-Z]{2})?$/.test(cleaned) ? cleaned : 'tr-TR';
}

interface SafeSttFailure {
  errorCode: string;
  message: string;
  status: number;
}

function classifySttProviderFailure(error: unknown): SafeSttFailure {
  if (error instanceof SttProviderFailure) {
    return { errorCode: error.errorCode, message: error.message, status: error.status };
  }
  return {
    errorCode: 'STT_PROVIDER_FAILED',
    message: 'Ses metne çevrilemedi. Lütfen tekrar dene.',
    status: 502,
  };
}

interface DreamAnalysisResult {
  summary: string;
  symbols: Array<{ name: string; explanation: string }>;
  emotional_themes: string[];
  interpretation: string;
  reflection_questions: string[];
  disclaimer: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function getSupabaseSecretKey(): string | null {
  const serializedKeys = Deno.env.get('SUPABASE_SECRET_KEYS');
  if (serializedKeys) {
    let keys: unknown;
    try {
      keys = JSON.parse(serializedKeys);
    } catch {
      return null;
    }
    if (isRecord(keys) && typeof keys.default === 'string' && keys.default.trim()) {
      return keys.default.trim();
    }
  }
  return Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')?.trim() || null;
}

function isDreamAnalysisResult(value: unknown): value is DreamAnalysisResult {
  if (!isRecord(value)) return false;
  return (
    typeof value.summary === 'string' &&
    value.summary.trim().length > 0 &&
    Array.isArray(value.symbols) &&
    value.symbols.every(
      (symbol) =>
        isRecord(symbol) &&
        typeof symbol.name === 'string' &&
        symbol.name.trim().length > 0 &&
        typeof symbol.explanation === 'string' &&
        symbol.explanation.trim().length > 0,
    ) &&
    Array.isArray(value.emotional_themes) &&
    value.emotional_themes.every(
      (theme) => typeof theme === 'string' && theme.trim().length > 0,
    ) &&
    typeof value.interpretation === 'string' &&
    value.interpretation.trim().length > 0 &&
    Array.isArray(value.reflection_questions) &&
    value.reflection_questions.every(
      (question) => typeof question === 'string' && question.trim().length > 0,
    ) &&
    typeof value.disclaimer === 'string' &&
    value.disclaimer.trim().length > 0
  );
}

function dreamAnalysisError(
  errorCode: string,
  message: string,
  status: number,
): Response {
  return jsonResponse({ error_code: errorCode, message }, status);
}

async function removePartialAnalysis(
  serviceClient: SupabaseClient,
  analysisId: string,
): Promise<void> {
  const { error } = await serviceClient
    .from('dream_analyses')
    .delete()
    .eq('id', analysisId);
  if (error) {
    console.error('[dream-analysis] Partial analysis cleanup failed.');
  }
}

async function analyzeDream(
  body: Record<string, unknown>,
  authenticatedClient: SupabaseClient,
  userId: string,
  supabaseUrl: string,
): Promise<Response> {
  const dreamId = typeof body.dreamId === 'string' ? body.dreamId.trim() : '';
  if (!dreamId || dreamId.length > 100) {
    return dreamAnalysisError('INVALID_REQUEST', 'Analiz edilecek rüya bilgisi geçersiz.', 400);
  }

  const { data: dream, error: dreamError } = await authenticatedClient
    .from('dreams')
    .select('id, title, content, primary_mood')
    .eq('id', dreamId)
    .eq('user_id', userId)
    .is('deleted_at', null)
    .maybeSingle();

  if (dreamError || !dream) {
    return dreamAnalysisError('DREAM_NOT_FOUND', 'Rüya bulunamadı veya erişim iznin yok.', 404);
  }

  const openRouterKey = Deno.env.get('OPENROUTER_API_KEY')?.trim();
  if (!openRouterKey) {
    return dreamAnalysisError(
      'AI_PROVIDER_NOT_CONFIGURED',
      'Rüya analizi servisi henüz yapılandırılmadı. Lütfen daha sonra tekrar dene.',
      503,
    );
  }

  const serviceRoleKey = getSupabaseSecretKey();
  if (!serviceRoleKey) {
    return dreamAnalysisError(
      'AI_ANALYSIS_STORAGE_UNAVAILABLE',
      'Analiz şu anda kaydedilemiyor. Lütfen daha sonra tekrar dene.',
      503,
    );
  }

  const serviceClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const [{ data: analysisType, error: typeError }, { data: prompt, error: promptError }] =
    await Promise.all([
      serviceClient
        .from('ai_analysis_types')
        .select('id')
        .eq('code', 'symbolic_standard')
        .eq('is_active', true)
        .maybeSingle(),
      serviceClient
        .from('ai_prompt_versions')
        .select('id, system_prompt')
        .eq('template_key', 'dream_analysis_core')
        .eq('locale', 'tr')
        .eq('status', 'active')
        .maybeSingle(),
    ]);

  if (
    typeError ||
    promptError ||
    !analysisType ||
    !prompt ||
    typeof prompt.system_prompt !== 'string' ||
    !prompt.system_prompt.trim()
  ) {
    return dreamAnalysisError(
      'AI_ANALYSIS_CONFIG_MISSING',
      'Rüya analizi şu anda kullanılamıyor. Lütfen daha sonra tekrar dene.',
      503,
    );
  }

  const { data: previousAnalyses, error: previousContextError } = await serviceClient
    .from('dream_analyses')
    .select(
      'dream_analysis_symbols(raw_name), dream_analysis_themes(label, kind)',
    )
    .eq('user_id', userId)
    .eq('analysis_type_id', analysisType.id)
    .eq('is_latest_for_type', true)
    .neq('dream_id', dream.id)
    .order('created_at', { ascending: false })
    .limit(20);

  if (previousContextError) {
    return dreamAnalysisError(
      'AI_ANALYSIS_CONTEXT_FAILED',
      'Kişisel analiz bağlamı şu anda yüklenemedi. Lütfen tekrar dene.',
      500,
    );
  }

  const previousSymbols = new Set<string>();
  const previousThemes = new Set<string>();
  for (const previous of previousAnalyses ?? []) {
    if (Array.isArray(previous.dream_analysis_symbols)) {
      for (const symbol of previous.dream_analysis_symbols) {
        if (typeof symbol.raw_name === 'string' && symbol.raw_name.trim()) {
          previousSymbols.add(symbol.raw_name.trim().slice(0, 80));
        }
      }
    }
    if (Array.isArray(previous.dream_analysis_themes)) {
      for (const theme of previous.dream_analysis_themes) {
        if (typeof theme.label === 'string' && theme.label.trim()) {
          previousThemes.add(theme.label.trim().slice(0, 80));
        }
      }
    }
  }

  const mood = typeof dream.primary_mood === 'string' ? dream.primary_mood : 'Belirtilmedi';
  const systemPrompt = prompt.system_prompt;
  const userPrompt =
    `<dream_title>${dream.title}</dream_title>\n` +
    `<dream_mood>${mood}</dream_mood>\n` +
    `<dream_content>${dream.content}</dream_content>\n` +
    `<previous_symbol_labels>${JSON.stringify(Array.from(previousSymbols).slice(0, 40))}</previous_symbol_labels>\n` +
    `<previous_emotional_theme_labels>${JSON.stringify(Array.from(previousThemes).slice(0, 40))}</previous_emotional_theme_labels>`;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), DREAM_ANALYSIS_TIMEOUT_MS);
  let providerPayload: unknown;
  try {
    const openRouterResponse = await fetch(OPENROUTER_ENDPOINT, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${openRouterKey}`,
        'Content-Type': 'application/json',
      },
      signal: controller.signal,
      body: JSON.stringify({
        model: OPENROUTER_MODEL,
        stream: false,
        max_tokens: 1500,
        temperature: 0.4,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
      }),
    });

    if (openRouterResponse.status === 401 || openRouterResponse.status === 403) {
      return dreamAnalysisError(
        'AI_PROVIDER_AUTH_FAILED',
        'Rüya analizi servisi şu anda yetkilendirilemiyor. Lütfen daha sonra tekrar dene.',
        502,
      );
    }
    if (openRouterResponse.status === 429) {
      return dreamAnalysisError(
        'AI_RATE_LIMITED',
        'Rüya analizi isteği sınırına ulaşıldı. Biraz bekleyip tekrar dene.',
        429,
      );
    }
    if (openRouterResponse.status === 404 || openRouterResponse.status >= 500) {
      return dreamAnalysisError(
        'AI_MODEL_UNAVAILABLE',
        'Seçilen analiz modeli geçici olarak kullanılamıyor. Lütfen daha sonra tekrar dene.',
        503,
      );
    }
    if (!openRouterResponse.ok) {
      return dreamAnalysisError(
        'AI_PROVIDER_ERROR',
        'Rüya analizi tamamlanamadı. Lütfen daha sonra tekrar dene.',
        502,
      );
    }

    try {
      providerPayload = await openRouterResponse.json();
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        return dreamAnalysisError(
          'AI_REQUEST_TIMEOUT',
          'Rüya analizi zaman aşımına uğradı. Lütfen tekrar dene.',
          504,
        );
      }
      return dreamAnalysisError(
        'AI_INVALID_PROVIDER_RESPONSE',
        'Rüya analizi servisinden geçerli bir yanıt alınamadı.',
        502,
      );
    }
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      return dreamAnalysisError(
        'AI_REQUEST_TIMEOUT',
        'Rüya analizi zaman aşımına uğradı. Lütfen tekrar dene.',
        504,
      );
    }
    return dreamAnalysisError(
      'AI_CONNECTION_FAILED',
      'Rüya analizi servisine bağlanılamadı. İnternet bağlantını kontrol edip tekrar dene.',
      502,
    );
  } finally {
    clearTimeout(timeoutId);
  }

  const rawContent = isRecord(providerPayload) &&
    Array.isArray(providerPayload.choices) &&
    isRecord(providerPayload.choices[0]) &&
    isRecord(providerPayload.choices[0].message)
    ? providerPayload.choices[0].message.content
    : null;
  if (typeof rawContent !== 'string' || !rawContent.trim()) {
    return dreamAnalysisError(
      'AI_EMPTY_RESPONSE',
      'Rüya analizi servisi boş yanıt verdi. Lütfen tekrar dene.',
      502,
    );
  }

  let parsedAnalysis: unknown;
  try {
    parsedAnalysis = JSON.parse(rawContent);
  } catch {
    return dreamAnalysisError(
      'AI_JSON_PARSE_ERROR',
      'Rüya analizi yanıtı okunamadı. Lütfen tekrar dene.',
      502,
    );
  }
  if (!isDreamAnalysisResult(parsedAnalysis)) {
    return dreamAnalysisError(
      'AI_INVALID_RESPONSE',
      'Rüya analizi beklenen biçimde oluşturulamadı. Lütfen tekrar dene.',
      502,
    );
  }

  const { data: previousAnalysis, error: previousError } = await serviceClient
    .from('dream_analyses')
    .select('version_number')
    .eq('dream_id', dream.id)
    .eq('analysis_type_id', analysisType.id)
    .order('version_number', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (previousError) {
    return dreamAnalysisError(
      'AI_ANALYSIS_STORAGE_FAILED',
      'Analiz oluşturuldu ancak kaydedilemedi. Lütfen tekrar dene.',
      500,
    );
  }

  const { data: savedAnalysis, error: saveError } = await serviceClient
    .from('dream_analyses')
    .insert({
      dream_id: dream.id,
      user_id: userId,
      analysis_type_id: analysisType.id,
      version_number: (previousAnalysis?.version_number ?? 0) + 1,
      locale: 'tr',
      provider_code: 'openrouter',
      model_code: OPENROUTER_MODEL,
      prompt_version_id: prompt.id,
      summary: parsedAnalysis.summary.trim(),
      interpretation: parsedAnalysis.interpretation.trim(),
      reflection_questions: parsedAnalysis.reflection_questions,
      disclaimer: parsedAnalysis.disclaimer.trim() || DREAM_ANALYSIS_DISCLAIMER,
      is_latest_for_type: true,
    })
    .select('id')
    .single();

  if (saveError || !savedAnalysis) {
    return dreamAnalysisError(
      'AI_ANALYSIS_STORAGE_FAILED',
      'Analiz oluşturuldu ancak kaydedilemedi. Lütfen tekrar dene.',
      500,
    );
  }

  const symbolRows = parsedAnalysis.symbols.map((symbol, index) => ({
    analysis_id: savedAnalysis.id,
    raw_name: symbol.name.trim(),
    explanation: symbol.explanation.trim(),
    salience_rank: index + 1,
  }));
  const themeRows = parsedAnalysis.emotional_themes.map((label) => ({
    analysis_id: savedAnalysis.id,
    kind: 'emotion',
    label: label.trim(),
  }));
  const [symbolsResult, themesResult] = await Promise.all([
    symbolRows.length
      ? serviceClient.from('dream_analysis_symbols').insert(symbolRows)
      : Promise.resolve({ error: null }),
    themeRows.length
      ? serviceClient.from('dream_analysis_themes').insert(themeRows)
      : Promise.resolve({ error: null }),
  ]);

  if (symbolsResult.error || themesResult.error) {
    await removePartialAnalysis(serviceClient, savedAnalysis.id);
    return dreamAnalysisError(
      'AI_ANALYSIS_STORAGE_FAILED',
      'Analiz oluşturuldu ancak kaydedilemedi. Lütfen tekrar dene.',
      500,
    );
  }

  const { error: latestError } = await serviceClient
    .from('dream_analyses')
    .update({ is_latest_for_type: false })
    .eq('dream_id', dream.id)
    .eq('analysis_type_id', analysisType.id)
    .neq('id', savedAnalysis.id)
    .eq('is_latest_for_type', true);

  if (latestError) {
    await removePartialAnalysis(serviceClient, savedAnalysis.id);
    return dreamAnalysisError(
      'AI_ANALYSIS_STORAGE_FAILED',
      'Analiz oluşturuldu ancak kaydedilemedi. Lütfen tekrar dene.',
      500,
    );
  }

  return jsonResponse(
    {
      summary: parsedAnalysis.summary,
      symbols: parsedAnalysis.symbols,
      emotional_themes: parsedAnalysis.emotional_themes,
      interpretation: parsedAnalysis.interpretation,
      reflection_questions: parsedAnalysis.reflection_questions,
      disclaimer: parsedAnalysis.disclaimer,
    },
    200,
  );
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error_code: 'METHOD_NOT_ALLOWED', message: 'Yalnızca POST desteklenir.' }, 405);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const supabaseAnonKey =
    Deno.env.get('SUPABASE_ANON_KEY') ?? Deno.env.get('SUPABASE_PUBLISHABLE_KEY');
  const authHeader = req.headers.get('Authorization');

  if (!supabaseUrl || !supabaseAnonKey || !authHeader) {
    return jsonResponse({ error_code: 'UNAUTHORIZED', message: 'Giriş yapmalısın.' }, 401);
  }

  const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: authHeader } },
  });
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) {
    return jsonResponse({ error_code: 'UNAUTHORIZED', message: 'Oturum doğrulanamadı.' }, 401);
  }

  const contentType = (req.headers.get('Content-Type') ?? '').toLowerCase();
  let jsonBody: Record<string, unknown> | null = null;
  if (contentType.includes('application/json')) {
    try {
      const body: unknown = await req.json();
      if (isRecord(body)) {
        jsonBody = body;
      }
    } catch {
      return jsonResponse({ error_code: 'INVALID_REQUEST', message: 'Geçersiz JSON verisi.' }, 400);
    }
  }

  if (jsonBody?.action === 'analyze_dream') {
    return analyzeDream(jsonBody, supabase, userData.user.id, supabaseUrl);
  }

  let audioBytes: Uint8Array;
  let fileName = 'dream.m4a';
  let rawMime: string | undefined;
  let localeTag = 'tr-TR';

  if (contentType.includes('application/json')) {
    const body = jsonBody as {
      audioBase64?: string;
      mimeType?: string;
      fileName?: string;
      localeTag?: string;
    } | null;

    if (!body?.audioBase64 || typeof body.audioBase64 !== 'string') {
      return jsonResponse({ error_code: 'MISSING_AUDIO', message: 'Ses verisi bulunamadı.' }, 400);
    }

    try {
      audioBytes = base64ToUint8(body.audioBase64);
    } catch {
      return jsonResponse({ error_code: 'INVALID_AUDIO', message: 'Ses verisi çözümlenemedi.' }, 400);
    }

    fileName = body.fileName || 'dream.m4a';
    rawMime = body.mimeType;
    localeTag = normalizeLocale(body.localeTag);
  } else {
    let formData: FormData;
    try {
      formData = await req.formData();
    } catch {
      return jsonResponse({ error_code: 'INVALID_REQUEST', message: 'Geçersiz ses verisi.' }, 400);
    }

    const audioEntry = formData.get('audio');
    if (!(audioEntry instanceof File)) {
      return jsonResponse({ error_code: 'MISSING_AUDIO', message: 'Ses dosyası bulunamadı.' }, 400);
    }

    audioBytes = new Uint8Array(await audioEntry.arrayBuffer());
    fileName = audioEntry.name || 'dream.m4a';
    rawMime = audioEntry.type;
    localeTag = normalizeLocale(
      typeof formData.get('localeTag') === 'string' ? (formData.get('localeTag') as string) : 'tr-TR',
    );
  }

  if (audioBytes.byteLength === 0 || audioBytes.byteLength > MAX_AUDIO_BYTES) {
    return jsonResponse(
      { error_code: 'INVALID_AUDIO_SIZE', message: 'Ses dosyası boş veya 15 MB sınırını aşıyor.' },
      400,
    );
  }

  const mimeType = normalizeAudioMimeType(rawMime, fileName);
  if (!mimeType) {
    return jsonResponse(
      {
        error_code: 'UNSUPPORTED_AUDIO_FORMAT',
        message: 'Ses biçimi desteklenmiyor. M4A, MP4, WebM, WAV, MP3, AAC, OGG veya FLAC kullan.',
      },
      415,
    );
  }

  const providerResult = selectSttProvider(
    Deno.env.get('STT_PROVIDER'),
    Deno.env.get('OPENAI_API_KEY'),
    Deno.env.get('GEMINI_API_KEY'),
  );
  if (!('selection' in providerResult)) {
    return jsonResponse(
      { error_code: providerResult.errorCode, message: providerResult.message },
      503,
    );
  }
  const selection = providerResult.selection;
  if (!isAudioMimeTypeSupportedByProvider(selection.provider, mimeType)) {
    const supportedFormats = selection.provider === 'openai_whisper'
      ? 'M4A, MP4, WebM, WAV, MP3, OGG veya FLAC'
      : 'M4A, MP4, WebM, WAV, MP3, AAC, OGG veya FLAC';
    return jsonResponse(
      {
        error_code: 'UNSUPPORTED_AUDIO_FORMAT',
        message: `Seçilen sağlayıcı bu ses biçimini desteklemiyor. ${supportedFormats} kullan.`,
      },
      415,
    );
  }

  try {
    const input = { bytes: audioBytes, mimeType, fileName, localeTag };
    const text = selection.provider === 'openai_whisper'
      ? await transcribeWithOpenAI(input, selection.apiKey)
      : await transcribeWithGemini(input, selection.apiKey);

    if (!text) {
      return jsonResponse(
        { error_code: 'EMPTY_TRANSCRIPT', message: 'Ses kaydında anlaşılır konuşma tespit edilemedi.' },
        422,
      );
    }

    return jsonResponse({ text, localeTag, provider: selection.provider }, 200);
  } catch (err) {
    const failure = classifySttProviderFailure(err);
    console.error('[transcribe-audio] Provider failure:', {
      provider: selection.provider,
      errorCode: failure.errorCode,
    });
    return jsonResponse(
      { error_code: failure.errorCode, message: failure.message },
      failure.status,
    );
  }
});
