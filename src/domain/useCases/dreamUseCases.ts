import type { Dream, DreamAnalysis } from '../models';
import type { DreamRepositoryProtocol } from '../protocols/repositories';
import type { DreamAnalysisServiceProtocol } from '../../services/ai/dreamAnalysisService';

export class FetchDreamsUseCase {
  constructor(private readonly repository: DreamRepositoryProtocol) {}

  execute(userId: string): Promise<Dream[]> {
    return this.repository.fetchDreams(userId);
  }
}

export class AnalyzeDreamUseCase {
  constructor(private readonly service: DreamAnalysisServiceProtocol) {}

  execute(dream: Dream): Promise<DreamAnalysis> {
    return this.service.analyze(dream);
  }
}
