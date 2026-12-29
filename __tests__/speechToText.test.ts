import type { AppEnvironment } from '@/core/config/appEnvironment';
import {
  SpeechToTextService,
  SupabaseSpeechToTextProvider,
  UnconfiguredSpeechToTextProvider,
} from '@/services/ai/speechToTextService';
import type { SupabaseClientProviding } from '@/services/supabase/supabaseClientProvider';

afterEach(() => {
  jest.restoreAllMocks();
});

function createAuthenticatedProviderStub(): SupabaseClientProviding {
  return {
    isConfigured: true,
    requireClient: () =>
      ({
        auth: {
          getSession: async () => ({
            data: { session: { access_token: 'test-access-token' } },
          }),
        },
      }) as unknown as ReturnType<SupabaseClientProviding['requireClient']>,
  };
}

describe('SpeechToText services', () => {
  it('throws notConfigured when using UnconfiguredSpeechToTextProvider', async () => {
    const service = new SpeechToTextService(new UnconfiguredSpeechToTextProvider());
    await expect(
      service.transcribeDreamAudio('file:///tmp/dream.m4a', 'tr-TR'),
    ).rejects.toMatchObject({ kind: 'notConfigured' });
  });

  it('requires an authenticated session before invoking transcribe-audio Edge Function', async () => {
    const env: AppEnvironment = {
      kind: 'development',
      brandDisplayName: 'Rüya Rehberi',
      supabaseUrl: 'https://example.supabase.co',
      supabaseAnonKey: 'sb_publishable_test',
    };

    const providerStub: SupabaseClientProviding = {
      isConfigured: true,
      requireClient: () =>
        ({
          auth: {
            getSession: async () => ({ data: { session: null } }),
          },
        }) as unknown as ReturnType<SupabaseClientProviding['requireClient']>,
    };

    const stt = new SupabaseSpeechToTextProvider(env, providerStub);
    await expect(
      stt.transcribe({ audioUri: 'file:///tmp/dream.m4a', localeTag: 'tr-TR' }),
    ).rejects.toMatchObject({ kind: 'invalidInput' });
  });

  it('rejects unsupported audio formats before sending an Edge Function request', async () => {
    const env: AppEnvironment = {
      kind: 'development',
      brandDisplayName: 'Rüya Rehberi',
      supabaseUrl: 'https://example.supabase.co',
      supabaseAnonKey: 'sb_publishable_test',
    };
    const fetchMock = jest.spyOn(globalThis, 'fetch');

    const stt = new SupabaseSpeechToTextProvider(env, createAuthenticatedProviderStub());
    await expect(
      stt.transcribe({ audioUri: 'file:///tmp/recording.caf', localeTag: 'tr-TR' }),
    ).rejects.toMatchObject({ kind: 'invalidInput' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('rejects an empty recording without sending an Edge Function request', async () => {
    const env: AppEnvironment = {
      kind: 'development',
      brandDisplayName: 'Rüya Rehberi',
      supabaseUrl: 'https://example.supabase.co',
      supabaseAnonKey: 'sb_publishable_test',
    };
    const fetchMock = jest.spyOn(globalThis, 'fetch').mockResolvedValue({
      arrayBuffer: async () => new ArrayBuffer(0),
    } as Response);

    const stt = new SupabaseSpeechToTextProvider(env, createAuthenticatedProviderStub());
    await expect(
      stt.transcribe({ audioUri: 'file:///tmp/dream.m4a', localeTag: 'tr-TR' }),
    ).rejects.toMatchObject({ kind: 'invalidInput' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each([
    [
      'STT_PROVIDER_AUTH_FAILED',
      'OpenAI Whisper anahtarı doğrulanamadı. Supabase Secrets içindeki OPENAI_API_KEY değerini kontrol et.',
    ],
    [
      'STT_PROVIDER_RATE_LIMITED',
      'OpenAI Whisper kullanım sınırına ulaşıldı. Biraz bekleyip tekrar dene.',
    ],
  ])('shows a safe provider message for %s', async (errorCode, message) => {
    const env: AppEnvironment = {
      kind: 'development',
      brandDisplayName: 'Rüya Rehberi',
      supabaseUrl: 'https://example.supabase.co',
      supabaseAnonKey: 'sb_publishable_test',
    };
    const fetchMock = jest.spyOn(globalThis, 'fetch');
    fetchMock
      .mockResolvedValueOnce({
        arrayBuffer: async () => new Uint8Array([1, 2, 3]).buffer,
      } as Response)
      .mockResolvedValueOnce({
        ok: false,
        status: errorCode === 'STT_PROVIDER_RATE_LIMITED' ? 429 : 502,
        text: async () => JSON.stringify({ error_code: errorCode, message }),
      } as Response);

    const stt = new SupabaseSpeechToTextProvider(env, createAuthenticatedProviderStub());
    await expect(
      stt.transcribe({ audioUri: 'file:///tmp/dream.m4a', localeTag: 'tr-TR' }),
    ).rejects.toMatchObject({ kind: 'invalidInput', detail: message });
  });
});
