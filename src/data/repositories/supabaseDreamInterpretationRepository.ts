import { AppError } from '../../core/errorHandling/appError';
import type {
  DreamInterpretation,
  DreamInterpretationSearchPage,
  DreamInterpretationSummary,
} from '../../domain/models/dreamInterpretation';
import type { DreamInterpretationRepositoryProtocol } from '../../domain/protocols/dreamInterpretationRepository';
import type { LoggingProtocol } from '../../core/utilities/privacySafeLogger';
import type { SupabaseClientProviding } from '../../services/supabase/supabaseClientProvider';

interface DreamInterpretationSummaryRow {
  id: string;
  soru: string;
  is_cross_reference: boolean;
}

interface DreamInterpretationRow extends DreamInterpretationSummaryRow {
  icerik: string;
  source_name: string;
  source_url: string;
}

const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 50;
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function diagnosticFields(error: unknown): string {
  if (typeof error !== 'object' || error === null) {
    return 'type=unknown';
  }

  const code =
    'code' in error &&
    typeof error.code === 'string' &&
    /^[A-Za-z0-9_-]{1,32}$/.test(error.code)
      ? error.code
      : 'unavailable';
  const status =
    'status' in error &&
    typeof error.status === 'number' &&
    Number.isInteger(error.status) &&
    error.status >= 100 &&
    error.status <= 599
      ? error.status
      : 'unavailable';

  return `code=${code} status=${status}`;
}

export class SupabaseDreamInterpretationRepository
  implements DreamInterpretationRepositoryProtocol
{
  constructor(
    private readonly clientProvider: SupabaseClientProviding,
    private readonly logger: LoggingProtocol,
  ) {}

  private logQueryFailure(
    operation: string,
    error: unknown,
    context = '',
  ): void {
    this.logger.error(
      `Dream interpretation ${operation} request failed (${diagnosticFields(error)}${context}).`,
      'Supabase',
    );
  }

  async search(
    query: string,
    offset = 0,
    pageSize = DEFAULT_PAGE_SIZE,
  ): Promise<DreamInterpretationSearchPage> {
    const normalizedQuery = query.trim();
    if (normalizedQuery.length < 2) {
      return { items: [], hasMore: false };
    }

    const safeOffset = Math.max(0, Math.floor(offset));
    const safePageSize = Math.min(MAX_PAGE_SIZE, Math.max(1, Math.floor(pageSize)));
    const client = this.clientProvider.requireClient();
    try {
      const { data, error } = await client
        .from('dream_interpretations')
        .select('id, soru, is_cross_reference')
        .eq('locale', 'tr')
        .textSearch('search_tsv', normalizedQuery, {
          config: 'turkish',
          type: 'websearch',
        })
        .order('source_row_id', { ascending: true })
        .range(safeOffset, safeOffset + safePageSize);

      if (error) {
        this.logQueryFailure('search', error);
        throw AppError.serverError();
      }

      const rows = (data ?? []) as DreamInterpretationSummaryRow[];
      const items: DreamInterpretationSummary[] = rows
        .slice(0, safePageSize)
        .map((row) => ({
          id: row.id,
          question: row.soru,
          isCrossReference: row.is_cross_reference,
        }));

      return {
        items,
        hasMore: rows.length > safePageSize,
      };
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      this.logQueryFailure('search', error);
      throw AppError.serverError();
    }
  }

  async fetchById(id: string): Promise<DreamInterpretation | null> {
    if (!UUID_PATTERN.test(id)) {
      this.logger.error(
        `Dream interpretation detail request rejected (idFormat=invalid idLength=${id.length}).`,
        'Supabase',
      );
      throw AppError.invalidInput('Invalid interpretation reference.');
    }

    const client = this.clientProvider.requireClient();
    try {
      const { data, error } = await client
        .from('dream_interpretations')
        .select('id, soru, is_cross_reference, icerik, source_name, source_url')
        .eq('id', id)
        .maybeSingle();

      if (error) {
        this.logQueryFailure(
          'detail',
          error,
          ` idFormat=uuid idLength=${id.length}`,
        );
        throw AppError.serverError();
      }
      if (!data) {
        return null;
      }

      const row = data as DreamInterpretationRow;
      return {
        id: row.id,
        question: row.soru,
        isCrossReference: row.is_cross_reference,
        content: row.icerik,
        sourceName: row.source_name,
        sourceUrl: row.source_url,
      };
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      this.logQueryFailure('detail', error);
      throw AppError.serverError();
    }
  }
}
