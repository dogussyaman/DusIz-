import { AppConstants } from '@/core/constants/appConstants';
import { AppError } from '@/core/errorHandling/appError';
import {
  migrateDatabase,
  type SQLiteExecutor,
} from '@/data/persistence/sqliteDatabase';
import { SQLiteDreamRepository } from '@/data/repositories/sqliteDreamRepository';
import type { Dream } from '@/domain/models';

/**
 * Lightweight in-memory SQLiteExecutor double verifying SQLiteDreamRepository
 * query behavior and schema migration without requiring native SQLite in Jest.
 */
function createInMemorySQLiteDouble(): SQLiteExecutor {
  let userVersion = 0;
  const dreams = new Map<string, Record<string, string | null>>();
  const favorites = new Set<string>();
  const favKey = (userId: string, dreamId: string) => `${userId}::${dreamId}`;

  return {
    async execAsync(sql: string): Promise<void> {
      const match = sql.match(/PRAGMA\s+user_version\s*=\s*(\d+)/i);
      if (match) {
        userVersion = Number(match[1]);
      }
    },
    async runAsync(sql: string, params: (string | number | null)[] = []): Promise<void> {
      if (sql.includes('INSERT INTO dreams')) {
        const [id, user_id, title, content, mood, created_at, updated_at] = params.map(
          (v) => (v === null ? null : String(v)),
        );
        if (!id || !user_id || !title || !content || !created_at || !updated_at) {
          throw new Error('Missing required dream column');
        }
        const existing = dreams.get(id);
        dreams.set(
          id,
          existing
            ? { ...existing, title, content, mood, updated_at }
            : { id, user_id, title, content, mood, created_at, updated_at },
        );
        return;
      }
      if (sql.includes('INSERT OR IGNORE INTO dream_favorites')) {
        favorites.add(favKey(String(params[0]), String(params[1])));
        return;
      }
      if (sql.includes('DELETE FROM dream_favorites WHERE user_id = ? AND dream_id = ?')) {
        favorites.delete(favKey(String(params[0]), String(params[1])));
        return;
      }
      if (sql.includes('DELETE FROM dream_favorites WHERE dream_id = ?')) {
        const target = String(params[0]);
        for (const key of [...favorites]) {
          if (key.endsWith(`::${target}`)) {
            favorites.delete(key);
          }
        }
        return;
      }
      if (sql.includes('DELETE FROM dreams WHERE id = ?')) {
        dreams.delete(String(params[0]));
      }
    },
    async getAllAsync<T>(sql: string, params: (string | number | null)[] = []): Promise<T[]> {
      const userId = String(params[0]);
      const onlyFavorites = sql.includes('INNER JOIN dream_favorites');
      const rows = [...dreams.values()]
        .filter((d) => d.user_id === userId)
        .filter((d) => !onlyFavorites || favorites.has(favKey(userId, String(d.id))))
        .sort((a, b) => (String(a.created_at) < String(b.created_at) ? 1 : -1))
        .map((d) => ({
          ...d,
          is_favorite: favorites.has(favKey(userId, String(d.id))) ? 1 : 0,
        }));
      return rows as T[];
    },
    async getFirstAsync<T>(
      sql: string,
      params: (string | number | null)[] = [],
    ): Promise<T | null> {
      if (sql.includes('PRAGMA user_version')) {
        return { user_version: userVersion } as T;
      }
      if (sql.includes('WHERE id = ? AND user_id = ?')) {
        const d = dreams.get(String(params[0]));
        return d && d.user_id === String(params[1]) ? ({ id: d.id } as T) : null;
      }
      const d = dreams.get(String(params[0]));
      if (!d) {
        return null;
      }
      return {
        ...d,
        is_favorite: favorites.has(favKey(String(d.user_id), String(d.id))) ? 1 : 0,
      } as T;
    },
  };
}

function makeDream(overrides: Partial<Dream>): Dream {
  return {
    id: 'dream-1',
    userId: AppConstants.defaults.localUserId,
    title: 'Sessiz Deniz',
    content: 'Ay ışığında sakin bir deniz kıyısında yürüdüm.',
    mood: 'calm',
    createdAt: '2026-12-27T10:00:00Z',
    updatedAt: '2026-12-27T10:00:00Z',
    isFavorite: false,
    ...overrides,
  };
}

describe('SQLiteDreamRepository', () => {
  it('migrates schema idempotently to version 1', async () => {
    const db = createInMemorySQLiteDouble();
    await migrateDatabase(db);
    const version = await db.getFirstAsync<{ user_version: number }>(
      'PRAGMA user_version;',
      [],
    );
    expect(version?.user_version).toBe(1);
  });

  it('saves, updates preserving createdAt, orders newest-first, favorites, and deletes', async () => {
    const db = createInMemorySQLiteDouble();
    await migrateDatabase(db);
    const repo = new SQLiteDreamRepository(async () => db);
    const userId = AppConstants.defaults.localUserId;

    await repo.saveDream(makeDream({ id: 'older', createdAt: '2026-12-20T10:00:00Z' }));
    await repo.saveDream(makeDream({ id: 'newer', createdAt: '2026-12-27T10:00:00Z' }));

    let all = await repo.fetchDreams(userId);
    expect(all.map((d) => d.id)).toEqual(['newer', 'older']);

    await repo.saveDream(
      makeDream({
        id: 'older',
        title: 'Güncellenmiş Başlık',
        createdAt: '2026-12-27T15:00:00Z',
        updatedAt: '2026-12-27T15:00:00Z',
      }),
    );

    const updated = await repo.fetchDream('older');
    expect(updated.title).toBe('Güncellenmiş Başlık');
    expect(updated.createdAt).toBe('2026-12-20T10:00:00Z');
    expect(updated.updatedAt).toBe('2026-12-27T15:00:00Z');

    await repo.setFavorite('newer', userId, true);
    const favorites = await repo.fetchFavorites(userId);
    expect(favorites.map((d) => d.id)).toEqual(['newer']);

    await repo.deleteDream('newer');
    all = await repo.fetchDreams(userId);
    expect(all.map((d) => d.id)).toEqual(['older']);
    expect(await repo.fetchFavorites(userId)).toHaveLength(0);
  });

  it('throws AppError.notFound when dream does not exist', async () => {
    const db = createInMemorySQLiteDouble();
    await migrateDatabase(db);
    const repo = new SQLiteDreamRepository(async () => db);

    await expect(repo.fetchDream('missing')).rejects.toMatchObject({
      kind: 'notFound',
    } as Partial<AppError>);
  });
});
