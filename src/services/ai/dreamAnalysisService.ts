import { AppError } from '../../core/errorHandling/appError';
import { getActiveLocaleTag } from '../../core/localization/i18n';
import { DomainMappers } from '../../data/mappers/domainMappers';
import type { Dream, DreamAnalysis } from '../../domain/models';
import type { DreamAnalysisRepositoryProtocol } from '../../domain/protocols/repositories';

export interface DreamSymbolPayload {
  name: string;
  explanation: string;
}

/**
 * Structured JSON response expected from our backend AI Edge Function.
 * The mobile client NEVER calls third-party AI providers directly.
 */
export interface DreamAnalysisResponse {
  summary: string;
  symbols: DreamSymbolPayload[];
  emotional_themes: string[];
  interpretation: string;
  reflection_questions: string[];
  disclaimer: string;
}

export interface DreamAnalysisRequestPayload {
  dreamId: string;
  promptTemplateVersion: string;
  localeIdentifier: string;
  title: string;
  content: string;
  mood: string | null;
}

export interface DreamAnalysisProviderProtocol {
  requestAnalysis(payload: DreamAnalysisRequestPayload): Promise<DreamAnalysisResponse>;
}

export interface DreamPromptBuilderProtocol {
  buildPayload(dream: Dream, localeTag?: string): DreamAnalysisRequestPayload;
}

export interface DreamAnalysisServiceProtocol {
  analyze(dream: Dream): Promise<DreamAnalysis>;
}

export class DefaultDreamPromptBuilder implements DreamPromptBuilderProtocol {
  static readonly currentTemplateVersion = 'v1';

  buildPayload(dream: Dream, localeTag?: string): DreamAnalysisRequestPayload {
    return {
      dreamId: dream.id,
      promptTemplateVersion: DefaultDreamPromptBuilder.currentTemplateVersion,
      localeIdentifier: localeTag ?? getActiveLocaleTag(),
      title: dream.title,
      content: dream.content,
      mood: dream.mood,
    };
  }
}

export class UnconfiguredDreamAnalysisProvider implements DreamAnalysisProviderProtocol {
  async requestAnalysis(): Promise<DreamAnalysisResponse> {
    throw AppError.notConfigured('Yapay Zekâ Rüya Analizi Backend');
  }
}

export class DreamAnalysisService implements DreamAnalysisServiceProtocol {
  constructor(
    private readonly provider: DreamAnalysisProviderProtocol,
    private readonly promptBuilder: DreamPromptBuilderProtocol,
    private readonly repository: DreamAnalysisRepositoryProtocol,
  ) {}

  async analyze(dream: Dream): Promise<DreamAnalysis> {
    const payload = this.promptBuilder.buildPayload(dream);
    const response = await this.provider.requestAnalysis(payload);
    const analysis = DomainMappers.analysisResponseToDomain(response, dream.id);
    return this.repository.saveAnalysis(analysis);
  }
}
