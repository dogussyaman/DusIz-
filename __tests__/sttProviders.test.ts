import {
  isAudioMimeTypeSupportedByProvider,
  normalizeAudioMimeType,
  selectSttProvider,
  SttProviderFailure,
  transcribeWithGemini,
  transcribeWithOpenAI,
} from '../supabase/functions/transcribe-audio/sttProviders';

const request = {
  bytes: new Uint8Array([1, 2, 3]),
  mimeType: 'audio/mp4',
  fileName: 'dream.m4a',
  localeTag: 'tr-TR',
};

function providerResponse(
  status: number,
  payload: unknown,
  ok = status >= 200 && status < 300,
): Response {
  return {
    ok,
    status,
    json: async () => payload,
  } as Response;
}

afterEach(() => {
  jest.restoreAllMocks();
});

describe('STT provider configuration', () => {
  it('requires an explicit provider selection instead of choosing by available keys', () => {
    expect(selectSttProvider(undefined, 'openai-key', 'gemini-key')).toMatchObject({
      errorCode: 'STT_PROVIDER_NOT_CONFIGURED',
    });
  });

  it('uses only the selected provider key and rejects a missing selected key', () => {
    expect(selectSttProvider('gemini', 'openai-key', undefined)).toMatchObject({
      errorCode: 'STT_PROVIDER_KEY_MISSING',
    });
    expect(selectSttProvider('openai', ' openai-key ', 'gemini-key')).toMatchObject({
      selection: { provider: 'openai_whisper', apiKey: 'openai-key' },
    });
  });

  it('rejects unsupported MIME types instead of assuming MP4', () => {
    expect(normalizeAudioMimeType('audio/x-caf', 'recording.caf')).toBeNull();
    expect(normalizeAudioMimeType(undefined, 'recording.webm')).toBe('audio/webm');
    expect(normalizeAudioMimeType('audio/m4a', 'recording.m4a')).toBe('audio/mp4');
    expect(isAudioMimeTypeSupportedByProvider('openai_whisper', 'audio/aac')).toBe(false);
    expect(isAudioMimeTypeSupportedByProvider('google_gemini', 'audio/aac')).toBe(true);
  });
});

describe('OpenAI transcription provider', () => {
  it('calls the gpt-transcribe endpoint with the selected language and returns the transcript', async () => {
    const fetchMock = jest
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(providerResponse(200, { text: 'Bir rüya gördüm.' }));

    await expect(transcribeWithOpenAI(request, 'test-key')).resolves.toBe('Bir rüya gördüm.');
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.openai.com/v1/audio/transcriptions',
      expect.objectContaining({
        method: 'POST',
        headers: { Authorization: 'Bearer test-key' },
      }),
    );
    const form = fetchMock.mock.calls[0][1]?.body as FormData;
    expect(form.get('model')).toBe('gpt-transcribe');
    expect(form.get('languages[]')).toBe('tr');
    expect(form.get('response_format')).toBe('json');
  });

  it('classifies invalid credentials without exposing the key', async () => {
    jest.spyOn(globalThis, 'fetch').mockResolvedValue(
      providerResponse(401, { error: { code: 'invalid_api_key' } }, false),
    );

    const transcription = transcribeWithOpenAI(request, 'secret-key');
    await expect(transcription).rejects.toMatchObject({
      errorCode: 'STT_PROVIDER_AUTH_FAILED',
      status: 502,
    });
    await expect(transcription).rejects.not.toThrow('secret-key');
  });

  it.each([
    ['insufficient_quota', 'STT_PROVIDER_QUOTA_EXCEEDED'],
    ['rate_limit_exceeded', 'STT_PROVIDER_RATE_LIMITED'],
  ])('classifies OpenAI 429 code %s', async (code, errorCode) => {
    jest.spyOn(globalThis, 'fetch').mockResolvedValue(
      providerResponse(429, { error: { code, type: 'invalid_request_error' } }, false),
    );

    await expect(transcribeWithOpenAI(request, 'test-key')).rejects.toMatchObject({
      errorCode,
    });
  });

  it('classifies an unrecognized OpenAI 429 as temporary without retrying', async () => {
    const fetchMock = jest.spyOn(globalThis, 'fetch').mockResolvedValue(
      providerResponse(429, { error: { code: 'unknown', type: 'unknown' } }, false),
    );

    await expect(transcribeWithOpenAI(request, 'test-key')).rejects.toMatchObject({
      errorCode: 'STT_PROVIDER_TEMPORARILY_LIMITED',
      status: 503,
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('classifies provider timeouts with a safe response', async () => {
    const timeout = Object.assign(new Error('aborted'), { name: 'AbortError' });
    jest.spyOn(globalThis, 'fetch').mockRejectedValue(timeout);

    await expect(transcribeWithOpenAI(request, 'test-key')).rejects.toMatchObject({
      errorCode: 'STT_PROVIDER_TIMEOUT',
      status: 504,
    });
  });

  it('distinguishes malformed successful responses from provider timeouts while reading the body', async () => {
    jest.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      status: 200,
      json: async (): Promise<unknown> => {
        throw new SyntaxError('invalid JSON');
      },
    } as Response);
    await expect(transcribeWithOpenAI(request, 'test-key')).rejects.toMatchObject({
      errorCode: 'STT_PROVIDER_INVALID_RESPONSE',
    });

    const timeout = Object.assign(new Error('aborted'), { name: 'AbortError' });
    jest.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      status: 200,
      json: async (): Promise<unknown> => {
        throw timeout;
      },
    } as Response);
    await expect(transcribeWithOpenAI(request, 'test-key')).rejects.toMatchObject({
      errorCode: 'STT_PROVIDER_TIMEOUT',
      status: 504,
    });
  });
});

describe('Gemini transcription provider', () => {
  it('sends inline audio to the documented audio-capable model and returns text', async () => {
    const fetchMock = jest.spyOn(globalThis, 'fetch').mockResolvedValue(
      providerResponse(200, {
        candidates: [{ content: { parts: [{ text: 'Bir rüya ' }, { text: 'gördüm.' }] } }],
      }),
    );

    await expect(transcribeWithGemini(request, 'test-key')).resolves.toBe('Bir rüya gördüm.');
    expect(fetchMock).toHaveBeenCalledWith(
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({ 'x-goog-api-key': 'test-key' }),
      }),
    );
    const body = JSON.parse(String(fetchMock.mock.calls[0][1]?.body)) as {
      contents: Array<{ parts: Array<{ inline_data?: { mime_type: string } }> }>;
      generationConfig?: unknown;
    };
    expect(body.contents[0].parts[1].inline_data?.mime_type).toBe('audio/mp4');
    expect(body.generationConfig).toBeUndefined();
  });

  it('returns an empty result for a successful response without transcript text', async () => {
    jest.spyOn(globalThis, 'fetch').mockResolvedValue(
      providerResponse(200, { candidates: [{ content: { parts: [] } }] }),
    );

    await expect(transcribeWithGemini(request, 'test-key')).resolves.toBe('');
  });

  it('classifies invalid Gemini credentials without exposing the key', async () => {
    jest.spyOn(globalThis, 'fetch').mockResolvedValue(
      providerResponse(403, { error: { status: 'PERMISSION_DENIED' } }, false),
    );

    const transcription = transcribeWithGemini(request, 'secret-key');
    await expect(transcription).rejects.toBeInstanceOf(SttProviderFailure);
    await expect(transcription).rejects.toMatchObject({
      errorCode: 'STT_PROVIDER_AUTH_FAILED',
    });
  });
});
