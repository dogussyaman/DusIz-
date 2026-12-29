import type { AppEnvironment } from '@/core/config/appEnvironment';
import {
  formatPlaybackSeconds,
  SupabaseTextToSpeechProvider,
  TextToSpeechService,
  type TextToSpeechProviderProtocol,
  type TextToSpeechResult,
} from '@/services/ai/textToSpeechService';
import type { SupabaseClientProviding } from '@/services/supabase/supabaseClientProvider';

const TEST_ENV: AppEnvironment = {
  kind: 'development',
  brandDisplayName: 'Rüya Rehberi',
  supabaseUrl: 'https://example.supabase.co',
  supabaseAnonKey: 'anon-key',
};

function makeClientProvider(accessToken: string | null): SupabaseClientProviding {
  return {
    isConfigured: true,
    requireClient: () =>
      ({
        auth: {
          getSession: async () => ({
            data: { session: accessToken ? { access_token: accessToken } : null },
          }),
        },
      }) as unknown as ReturnType<SupabaseClientProviding['requireClient']>,
  };
}

function jsonResponse(status: number, body: unknown): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    text: async () => JSON.stringify(body),
  } as Response;
}

afterEach(() => {
  jest.restoreAllMocks();
});

describe('formatPlaybackSeconds', () => {
  it('formats seconds as MM:SS safely', () => {
    expect(formatPlaybackSeconds(0)).toBe('00:00');
    expect(formatPlaybackSeconds(9.9)).toBe('00:09');
    expect(formatPlaybackSeconds(75)).toBe('01:15');
    expect(formatPlaybackSeconds(-5)).toBe('00:00');
    expect(formatPlaybackSeconds(Number.NaN)).toBe('00:00');
  });
});

describe('SupabaseTextToSpeechProvider', () => {
  it('requires an authenticated Supabase session before calling the Edge Function', async () => {
    const provider = new SupabaseTextToSpeechProvider(TEST_ENV, makeClientProvider(null));
    await expect(
      provider.synthesize({ sourceType: 'dream_interpretation', sourceId: 'id-1' }),
    ).rejects.toMatchObject({
      kind: 'invalidInput',
      detail: 'Seslendirme özelliğini kullanmak için önce hesabına giriş yapmalısın.',
    });
  });

  it('calls text-to-speech Edge Function with JWT and returns signed audio URL', async () => {
    const fetchMock = jest.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse(200, {
        audioUrl: 'https://storage.example.com/signed.mp3',
        mimeType: 'audio/mpeg',
        cached: false,
        cacheKey: 'abc123',
        modelId: 'eleven_multilingual_v2',
        chunkIndex: 0,
        totalChunks: 2,
        characterCount: 420,
      }),
    );

    const provider = new SupabaseTextToSpeechProvider(
      TEST_ENV,
      makeClientProvider('user-jwt'),
    );
    const result = await provider.synthesize({
      sourceType: 'dream_interpretation',
      sourceId: '550e8400-e29b-41d4-a716-446655440000',
      chunkIndex: 0,
    });

    expect(fetchMock).toHaveBeenCalledWith(
      'https://example.supabase.co/functions/v1/text-to-speech',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({
          apikey: 'anon-key',
          Authorization: 'Bearer user-jwt',
        }),
      }),
    );
    expect(result).toEqual({
      audioUri: 'https://storage.example.com/signed.mp3',
      mimeType: 'audio/mpeg',
      cached: false,
      cacheKey: 'abc123',
      modelId: 'eleven_multilingual_v2',
      chunkIndex: 0,
      totalChunks: 2,
      characterCount: 420,
    });
  });

  it('maps quota errors to a clear Turkish message', async () => {
    jest.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse(429, {
        error_code: 'TTS_QUOTA_EXCEEDED',
        message: 'quota exceeded',
      }),
    );

    const provider = new SupabaseTextToSpeechProvider(
      TEST_ENV,
      makeClientProvider('user-jwt'),
    );
    await expect(
      provider.synthesize({ text: 'Merhaba rüya yorumu.' }),
    ).rejects.toMatchObject({
      detail:
        'ElevenLabs aylık kredi sınırına ulaşıldı. Daha sonra veya planını yükselterek tekrar dene.',
    });
  });
});

describe('TextToSpeechService session cache', () => {
  it('reuses cached audio for repeated plays of the same source without calling the provider again', async () => {
    const sampleResult: TextToSpeechResult = {
      audioUri: 'https://storage.example.com/cached.mp3',
      mimeType: 'audio/mpeg',
      cached: false,
      cacheKey: 'hash-1',
      modelId: 'eleven_multilingual_v2',
      chunkIndex: 0,
      totalChunks: 1,
      characterCount: 120,
    };
    const synthesizeMock = jest.fn().mockResolvedValue(sampleResult);
    const provider: TextToSpeechProviderProtocol = { synthesize: synthesizeMock };
    const service = new TextToSpeechService(provider);

    const first = await service.synthesize({
      sourceType: 'dream_interpretation',
      sourceId: 'dream-1',
      chunkIndex: 0,
    });
    const second = await service.synthesize({
      sourceType: 'dream_interpretation',
      sourceId: 'dream-1',
      chunkIndex: 0,
    });

    expect(synthesizeMock).toHaveBeenCalledTimes(1);
    expect(first.cached).toBe(false);
    expect(second.cached).toBe(true);
    expect(second.audioUri).toBe(sampleResult.audioUri);
  });
});
