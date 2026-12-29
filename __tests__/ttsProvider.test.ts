import {
  DEFAULT_ELEVENLABS_MODEL_ID,
  getMaxChunkCharsForModel,
  normalizeTextForSpeech,
  selectElevenLabsConfig,
  splitTextIntoSpeechChunks,
  synthesizeWithElevenLabs,
  TtsProviderFailure,
} from '../supabase/functions/text-to-speech/ttsProvider';

function jsonErrorResponse(status: number, payload: unknown): Response {
  return {
    ok: false,
    status,
    json: async () => payload,
  } as Response;
}

function audioOkResponse(bytes: Uint8Array): Response {
  return {
    ok: true,
    status: 200,
    arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
  } as Response;
}

afterEach(() => {
  jest.restoreAllMocks();
});

describe('ElevenLabs TTS configuration', () => {
  it('requires API key and voice ID without exposing defaults', () => {
    expect(selectElevenLabsConfig(undefined, 'voice123', undefined)).toMatchObject({
      errorCode: 'TTS_NOT_CONFIGURED',
      status: 503,
    });
    expect(selectElevenLabsConfig('sk_test', undefined, undefined)).toMatchObject({
      errorCode: 'TTS_VOICE_NOT_CONFIGURED',
      status: 503,
    });
    expect(selectElevenLabsConfig('sk_test', 'bad id!', undefined)).toMatchObject({
      errorCode: 'TTS_INVALID_VOICE_ID',
      status: 503,
    });
  });

  it('defaults model ID to eleven_multilingual_v2 and allows overriding', () => {
    expect(selectElevenLabsConfig(' sk_test ', ' JBFqnCBsd6RMkjVDRZzb ', undefined)).toEqual({
      config: {
        apiKey: 'sk_test',
        voiceId: 'JBFqnCBsd6RMkjVDRZzb',
        modelId: DEFAULT_ELEVENLABS_MODEL_ID,
        outputFormat: 'mp3_44100_128',
      },
    });
    expect(
      selectElevenLabsConfig('sk_test', 'JBFqnCBsd6RMkjVDRZzb', 'eleven_flash_v2_5'),
    ).toMatchObject({
      config: {
        modelId: 'eleven_flash_v2_5',
      },
    });
  });

  it('caps per-chunk length safely for model limits', () => {
    expect(getMaxChunkCharsForModel('eleven_multilingual_v2')).toBe(5_000);
    expect(getMaxChunkCharsForModel('eleven_flash_v2_5')).toBe(5_000);
    expect(getMaxChunkCharsForModel('eleven_v3')).toBe(5_000);
  });
});

describe('TTS text normalization and chunking', () => {
  it('normalizes line breaks and strips HTML tags cleanly', () => {
    expect(normalizeTextForSpeech('<p>Merhaba&nbsp;dünya.</p><br>İyi geceler.')).toBe(
      'Merhaba dünya.\n\nİyi geceler.',
    );
  });

  it('splits long Turkish text into sentence-respecting chunks under the limit', () => {
    const sentence = 'Rüyada sakin bir deniz kenarında yürümek iç huzuru temsil eder.';
    const longText = Array.from({ length: 18 }, () => sentence).join(' ');
    const chunks = splitTextIntoSpeechChunks(longText, 300);

    expect(chunks.length).toBeGreaterThan(1);
    for (const chunk of chunks) {
      expect(chunk.length).toBeLessThanOrEqual(300);
    }
    expect(chunks.join(' ').replace(/\s+/g, ' ')).toBe(longText);
  });
});

describe('synthesizeWithElevenLabs', () => {
  it('calls the official ElevenLabs endpoint with Turkish language_code and returns MP3 bytes', async () => {
    const mp3 = new Uint8Array([0x49, 0x44, 0x33, 0x04]);
    const fetchMock = jest
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(audioOkResponse(mp3));

    const result = await synthesizeWithElevenLabs({
      text: 'Rüyanız huzur ve yeni başlangıçlara işaret ediyor.',
      voiceId: 'JBFqnCBsd6RMkjVDRZzb',
      modelId: 'eleven_multilingual_v2',
      apiKey: 'secret-key',
    });

    expect(result.mimeType).toBe('audio/mpeg');
    expect(Array.from(result.bytes)).toEqual(Array.from(mp3));
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.elevenlabs.io/v1/text-to-speech/JBFqnCBsd6RMkjVDRZzb?output_format=mp3_44100_128',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({
          'xi-api-key': 'secret-key',
          Accept: 'audio/mpeg',
        }),
      }),
    );
    const body = JSON.parse(String(fetchMock.mock.calls[0][1]?.body)) as {
      model_id: string;
      language_code: string;
    };
    expect(body.model_id).toBe('eleven_multilingual_v2');
    expect(body.language_code).toBe('tr');
  });

  it('maps quota exhaustion to a clear Turkish error without exposing credentials', async () => {
    jest.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonErrorResponse(401, {
        detail: {
          status: 'quota_exceeded',
          message: 'This request exceeds your quota.',
        },
      }),
    );

    await expect(
      synthesizeWithElevenLabs({
        text: 'Test metni.',
        voiceId: 'JBFqnCBsd6RMkjVDRZzb',
        modelId: 'eleven_multilingual_v2',
        apiKey: 'secret-key',
      }),
    ).rejects.toMatchObject({
      errorCode: 'TTS_QUOTA_EXCEEDED',
      status: 429,
    });
  });

  it('maps free-tier voice library restriction to TTS_VOICE_ACCESS_DENIED', async () => {
    jest.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonErrorResponse(402, {
        detail: {
          status: 'paid_plan_required',
          message: 'Free users cannot use library voices via the API.',
        },
      }),
    );

    const attempt = synthesizeWithElevenLabs({
      text: 'Test metni.',
      voiceId: 'JBFqnCBsd6RMkjVDRZzb',
      modelId: 'eleven_multilingual_v2',
      apiKey: 'secret-key',
    });
    await expect(attempt).rejects.toBeInstanceOf(TtsProviderFailure);
    await expect(attempt).rejects.toMatchObject({
      errorCode: 'TTS_VOICE_ACCESS_DENIED',
      status: 403,
    });
  });

  it('maps timeouts to TTS_PROVIDER_TIMEOUT', async () => {
    const timeout = Object.assign(new Error('aborted'), { name: 'AbortError' });
    jest.spyOn(globalThis, 'fetch').mockRejectedValue(timeout);

    await expect(
      synthesizeWithElevenLabs({
        text: 'Test metni.',
        voiceId: 'JBFqnCBsd6RMkjVDRZzb',
        modelId: 'eleven_multilingual_v2',
        apiKey: 'secret-key',
      }),
    ).rejects.toMatchObject({
      errorCode: 'TTS_PROVIDER_TIMEOUT',
      status: 504,
    });
  });
});
