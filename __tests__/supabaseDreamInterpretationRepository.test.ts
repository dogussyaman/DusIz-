import { AppError } from '@/core/errorHandling/appError';
import { SupabaseDreamInterpretationRepository } from '@/data/repositories/supabaseDreamInterpretationRepository';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { SupabaseClientProviding } from '@/services/supabase/supabaseClientProvider';
import type { LoggingProtocol } from '@/core/utilities/privacySafeLogger';

const FIRST_INTERPRETATION_ID = '123e4567-e89b-42d3-a456-426614174000';
const SECOND_INTERPRETATION_ID = '123e4567-e89b-42d3-a456-426614174001';

describe('SupabaseDreamInterpretationRepository', () => {
  function createLogger(onError = jest.fn()): LoggingProtocol {
    return {
      debug: jest.fn(),
      info: jest.fn(),
      warning: jest.fn(),
      error: onError,
    };
  }

  it('searches Turkish full text in bounded pages and indicates more results', async () => {
    const firstRow = {
      id: FIRST_INTERPRETATION_ID,
      soru: 'Rüyada deniz görmek',
      is_cross_reference: false,
    };
    const secondRow = {
      id: SECOND_INTERPRETATION_ID,
      soru: 'Rüyada denize girmek',
      is_cross_reference: true,
    };
    const request = {
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      textSearch: jest.fn().mockReturnThis(),
      order: jest.fn().mockReturnThis(),
      range: jest.fn().mockResolvedValue({
        data: [firstRow, secondRow],
        error: null,
      }),
    };
    const client = {
      from: jest.fn().mockReturnValue(request),
    } as unknown as SupabaseClient;
    const provider: SupabaseClientProviding = {
      isConfigured: true,
      requireClient: () => client,
    };
    const repository = new SupabaseDreamInterpretationRepository(provider, createLogger());

    const page = await repository.search('  deniz  ', 0, 1);

    expect(page).toEqual({
      items: [
        {
          id: FIRST_INTERPRETATION_ID,
          question: 'Rüyada deniz görmek',
          isCrossReference: false,
        },
      ],
      hasMore: true,
    });
    expect(request.eq).toHaveBeenCalledWith('locale', 'tr');
    expect(request.textSearch).toHaveBeenCalledWith('search_tsv', 'deniz', {
      config: 'turkish',
      type: 'websearch',
    });
    expect(request.range).toHaveBeenCalledWith(0, 1);
  });

  it('does not make a query for terms shorter than two characters', async () => {
    const requireClient = jest.fn();
    const repository = new SupabaseDreamInterpretationRepository({
      isConfigured: false,
      requireClient,
    }, createLogger());

    await expect(repository.search(' a ')).resolves.toEqual({
      items: [],
      hasMore: false,
    });
    expect(requireClient).not.toHaveBeenCalled();
  });

  it('loads the full entry and source attribution by id', async () => {
    const request = {
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      maybeSingle: jest.fn().mockResolvedValue({
        data: {
          id: FIRST_INTERPRETATION_ID,
          soru: 'Rüyada deniz görmek',
          is_cross_reference: false,
          icerik: 'Geleneksel bir yorum.',
          source_name: 'tolgadev/ruyatabirleri',
          source_url: 'https://huggingface.co/datasets/tolgadev/ruyatabirleri',
        },
        error: null,
      }),
    };
    const client = {
      from: jest.fn().mockReturnValue(request),
    } as unknown as SupabaseClient;
    const repository = new SupabaseDreamInterpretationRepository({
      isConfigured: true,
      requireClient: () => client,
    }, createLogger());

    await expect(repository.fetchById(FIRST_INTERPRETATION_ID)).resolves.toEqual({
      id: FIRST_INTERPRETATION_ID,
      question: 'Rüyada deniz görmek',
      isCrossReference: false,
      content: 'Geleneksel bir yorum.',
      sourceName: 'tolgadev/ruyatabirleri',
      sourceUrl: 'https://huggingface.co/datasets/tolgadev/ruyatabirleri',
    });
    expect(request.eq).toHaveBeenCalledWith('id', FIRST_INTERPRETATION_ID);
  });

  it('reports an unavailable Supabase client instead of fabricating results', async () => {
    const repository = new SupabaseDreamInterpretationRepository({
      isConfigured: false,
      requireClient: () => {
        throw AppError.notConfigured('Supabase');
      },
    }, createLogger());

    await expect(repository.search('deniz')).rejects.toMatchObject({
      kind: 'notConfigured',
    });
  });

  it('logs database diagnostic codes without logging error messages or content', async () => {
    const logError = jest.fn();
    const request = {
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      maybeSingle: jest.fn().mockResolvedValue({
        data: null,
        error: {
          code: '42501',
          message: 'do not expose this database message',
          status: 403,
        },
      }),
    };
    const client = {
      from: jest.fn().mockReturnValue(request),
    } as unknown as SupabaseClient;
    const repository = new SupabaseDreamInterpretationRepository(
      {
        isConfigured: true,
        requireClient: () => client,
      },
      createLogger(logError),
    );

    await expect(repository.fetchById(FIRST_INTERPRETATION_ID)).rejects.toMatchObject({
      kind: 'serverError',
    });

    expect(logError).toHaveBeenCalledWith(
      'Dream interpretation detail request failed (code=42501 status=403 idFormat=uuid idLength=36).',
      'Supabase',
    );
    expect(JSON.stringify(logError.mock.calls)).not.toContain(
      'do not expose this database message',
    );
  });

  it('rejects malformed detail ids before sending them to Supabase', async () => {
    const requireClient = jest.fn();
    const logError = jest.fn();
    const repository = new SupabaseDreamInterpretationRepository(
      {
        isConfigured: false,
        requireClient,
      },
      createLogger(logError),
    );

    await expect(repository.fetchById('not-a-uuid')).rejects.toMatchObject({
      kind: 'invalidInput',
    });

    expect(requireClient).not.toHaveBeenCalled();
    expect(logError).toHaveBeenCalledWith(
      'Dream interpretation detail request rejected (idFormat=invalid idLength=10).',
      'Supabase',
    );
  });
});
