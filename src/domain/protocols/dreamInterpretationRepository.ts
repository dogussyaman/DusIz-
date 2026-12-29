import type {
  DreamInterpretation,
  DreamInterpretationSearchPage,
} from '../models/dreamInterpretation';

export interface DreamInterpretationRepositoryProtocol {
  search(
    query: string,
    offset?: number,
    pageSize?: number,
  ): Promise<DreamInterpretationSearchPage>;
  fetchById(id: string): Promise<DreamInterpretation | null>;
}
