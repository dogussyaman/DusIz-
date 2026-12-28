/** Boundary for secure session persistence (expo-secure-store in production). */
export interface SecureSessionStoreProtocol {
  save(key: string, value: string): Promise<void>;
  read(key: string): Promise<string | null>;
  remove(key: string): Promise<void>;
}

/** In-memory placeholder store used in tests and initial foundation builds. */
export class PlaceholderSessionStore implements SecureSessionStoreProtocol {
  private readonly store = new Map<string, string>();

  async save(key: string, value: string): Promise<void> {
    this.store.set(key, value);
  }

  async read(key: string): Promise<string | null> {
    return this.store.get(key) ?? null;
  }

  async remove(key: string): Promise<void> {
    this.store.delete(key);
  }
}
