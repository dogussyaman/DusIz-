import { openDatabaseAsync } from 'expo-sqlite';
import type { LoggingProtocol } from '../../core/utilities/privacySafeLogger';

export const DREAMGUIDE_DB_NAME = 'dreamguide.db';
export const CURRENT_SCHEMA_VERSION = 1;

/**
 * Minimal async SQL runner interface decoupling repositories from the concrete
 * native SQLite driver so repository logic is directly unit-testable in Jest.
 */
export interface SQLiteExecutor {
  execAsync(sql: string): Promise<void>;
  runAsync(sql: string, params: (string | number | null)[]): Promise<unknown>;
  getAllAsync<T>(sql: string, params: (string | number | null)[]): Promise<T[]>;
  getFirstAsync<T>(sql: string, params: (string | number | null)[]): Promise<T | null>;
}

const SCHEMA_V1_SQL = `
  CREATE TABLE IF NOT EXISTS dreams (
    id TEXT PRIMARY KEY NOT NULL,
    user_id TEXT NOT NULL,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    mood TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_dreams_user_created
    ON dreams(user_id, created_at DESC);

  CREATE TABLE IF NOT EXISTS dream_favorites (
    user_id TEXT NOT NULL,
    dream_id TEXT NOT NULL,
    created_at TEXT NOT NULL,
    PRIMARY KEY (user_id, dream_id),
    FOREIGN KEY (dream_id) REFERENCES dreams(id) ON DELETE CASCADE
  );
`;

export async function migrateDatabase(db: SQLiteExecutor): Promise<void> {
  await db.execAsync('PRAGMA foreign_keys = ON;');
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version;', []);
  const currentVersion = row?.user_version ?? 0;

  if (currentVersion < 1) {
    await db.execAsync(SCHEMA_V1_SQL);
    await db.execAsync(`PRAGMA user_version = ${CURRENT_SCHEMA_VERSION};`);
  }
}

let cachedPromise: Promise<SQLiteExecutor> | null = null;

/** Opens and migrates the local SQLite database lazily on first use. */
export function getLocalDatabase(logger?: LoggingProtocol): Promise<SQLiteExecutor> {
  if (cachedPromise) {
    return cachedPromise;
  }

  const nextPromise: Promise<SQLiteExecutor> = (async () => {
    const db = await openDatabaseAsync(DREAMGUIDE_DB_NAME);
    const executor: SQLiteExecutor = {
      execAsync: (sql) => db.execAsync(sql),
      runAsync: (sql, params) => db.runAsync(sql, params),
      getAllAsync: <T,>(sql: string, params: (string | number | null)[]) =>
        db.getAllAsync<T>(sql, params),
      getFirstAsync: <T,>(sql: string, params: (string | number | null)[]) =>
        db.getFirstAsync<T>(sql, params),
    };
    await migrateDatabase(executor);
    logger?.info('Local SQLite database initialized.', 'Persistence');
    return executor;
  })().catch((error: unknown) => {
    cachedPromise = null;
    logger?.error('Local SQLite database initialization failed.', 'Persistence');
    throw error;
  });

  cachedPromise = nextPromise;
  return nextPromise;
}
