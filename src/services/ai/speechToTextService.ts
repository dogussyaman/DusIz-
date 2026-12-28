import { AppError } from '@/core/errorHandling/appError';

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
