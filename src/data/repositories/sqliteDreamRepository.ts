import { AppError } from '../../core/errorHandling/appError';
import type { Dream } from '../../domain/models';
import type { DreamRepositoryProtocol } from '../../domain/protocols/repositories';
import type { DreamDTO } from '../dtos/supabaseDTOs';
import { DomainMappers } from '../mappers/domainMappers';
import type { SQLiteExecutor } from '../persistence/sqliteDatabase';

interface DreamJoinedRow extends DreamDTO {
  is_favorite: number;
}

/**
 * Offline local SQLite implementation of DreamRepositoryProtocol.
 * Schema mirrors the planned Supabase PostgreSQL tables (`dreams` + `dream_favorites`)
 * so switching to Supabase later requires zero UI changes.
 */
export class SQLiteDreamRepository implements DreamRepositoryProtocol {
  constructor(private readonly getDb: () => Promise<SQLiteExecutor>) {}

  async fetchDreams(userId: string): Promise<Dream[]> {
    const db = await this.getDb();
    const rows = await db.getAllAsync<DreamJoinedRow>(
      `SELECT d.id, d.user_id, d.title, d.content, d.mood, d.created_at, d.updated_at,
              CASE WHEN f.dream_id IS NOT NULL THEN 1 ELSE 0 END AS is_favorite
       FROM dreams d
       LEFT JOIN dream_favorites f
         ON f.dream_id = d.id AND f.user_id = d.user_id
       WHERE d.user_id = ?
       ORDER BY d.created_at DESC;`,
      [userId],
    );
    return rows.map((row) => DomainMappers.dreamToDomain(row, row.is_favorite === 1));
  }

  async fetchDream(id: string): Promise<Dream> {
    const db = await this.getDb();
    const row = await db.getFirstAsync<DreamJoinedRow>(
      `SELECT d.id, d.user_id, d.title, d.content, d.mood, d.created_at, d.updated_at,
              CASE WHEN f.dream_id IS NOT NULL THEN 1 ELSE 0 END AS is_favorite
       FROM dreams d
       LEFT JOIN dream_favorites f
         ON f.dream_id = d.id AND f.user_id = d.user_id
       WHERE d.id = ?
       LIMIT 1;`,
      [id],
    );
    if (!row) {
      throw AppError.notFound();
    }
    return DomainMappers.dreamToDomain(row, row.is_favorite === 1);
  }

  async saveDream(dream: Dream): Promise<Dream> {
    const db = await this.getDb();
    const dto = DomainMappers.dreamToDTO(dream);

    await db.runAsync(
      `INSERT INTO dreams (id, user_id, title, content, mood, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         title = excluded.title,
         content = excluded.content,
         mood = excluded.mood,
         updated_at = excluded.updated_at;`,
      [
        dto.id,
        dto.user_id,
        dto.title,
        dto.content,
        dto.mood,
        dto.created_at,
        dto.updated_at,
      ],
    );

    if (dream.isFavorite) {
      await db.runAsync(
        `INSERT OR IGNORE INTO dream_favorites (user_id, dream_id, created_at)
         VALUES (?, ?, ?);`,
        [dto.user_id, dto.id, dto.updated_at],
      );
    } else {
      await db.runAsync(
        `DELETE FROM dream_favorites WHERE user_id = ? AND dream_id = ?;`,
        [dto.user_id, dto.id],
      );
    }

    return dream;
  }

  async deleteDream(id: string): Promise<void> {
    const db = await this.getDb();
    await db.runAsync(`DELETE FROM dream_favorites WHERE dream_id = ?;`, [id]);
    await db.runAsync(`DELETE FROM dreams WHERE id = ?;`, [id]);
  }

  async setFavorite(dreamId: string, userId: string, isFavorite: boolean): Promise<void> {
    const db = await this.getDb();
    const existing = await db.getFirstAsync<{ id: string }>(
      `SELECT id FROM dreams WHERE id = ? AND user_id = ? LIMIT 1;`,
      [dreamId, userId],
    );
    if (!existing) {
      throw AppError.notFound();
    }

    if (isFavorite) {
      await db.runAsync(
        `INSERT OR IGNORE INTO dream_favorites (user_id, dream_id, created_at)
         VALUES (?, ?, ?);`,
        [userId, dreamId, new Date().toISOString()],
      );
    } else {
      await db.runAsync(
        `DELETE FROM dream_favorites WHERE user_id = ? AND dream_id = ?;`,
        [userId, dreamId],
      );
    }
  }

  async fetchFavorites(userId: string): Promise<Dream[]> {
    const db = await this.getDb();
    const rows = await db.getAllAsync<DreamJoinedRow>(
      `SELECT d.id, d.user_id, d.title, d.content, d.mood, d.created_at, d.updated_at,
              1 AS is_favorite
       FROM dreams d
       INNER JOIN dream_favorites f
         ON f.dream_id = d.id AND f.user_id = d.user_id
       WHERE d.user_id = ?
       ORDER BY d.created_at DESC;`,
      [userId],
    );
    return rows.map((row) => DomainMappers.dreamToDomain(row, true));
  }
}
