import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

/** Boundary for secure session persistence (expo-secure-store in production). */
export interface SecureSessionStoreProtocol {
  save(key: string, value: string): Promise<void>;
  read(key: string): Promise<string | null>;
  remove(key: string): Promise<void>;
}

/** Supabase JS compatible async storage adapter. */
export interface SupabaseStorageAdapter {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}

const CHUNK_SIZE = 1800;
const CHUNK_COUNT_SUFFIX = '.__chunk_count';
const chunkKey = (key: string, index: number) => `${key}.__chunk_${index}`;

/** In-memory placeholder store used in tests and web fallback. */
export class PlaceholderSessionStore
  implements SecureSessionStoreProtocol, SupabaseStorageAdapter
{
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

  getItem(key: string): Promise<string | null> {
    return this.read(key);
  }

  setItem(key: string, value: string): Promise<void> {
    return this.save(key, value);
  }

  removeItem(key: string): Promise<void> {
    return this.remove(key);
  }
}

/**
 * Encrypted native session storage backed by `expo-secure-store`.
 * Automatically chunks values larger than 1800 chars because iOS Keychain /
 * Android Keystore entries may enforce a ~2KB limit on older runtimes.
 */
export class ExpoSecureStoreAdapter
  implements SecureSessionStoreProtocol, SupabaseStorageAdapter
{
  private readonly fallback = new PlaceholderSessionStore();

  private get useNativeSecureStore(): boolean {
    return (
      Platform.OS !== 'web' &&
      typeof SecureStore.getItemAsync === 'function' &&
      typeof SecureStore.setItemAsync === 'function' &&
      typeof SecureStore.deleteItemAsync === 'function'
    );
  }

  private sanitizeKey(rawKey: string): string {
    // expo-secure-store keys only allow alphanumeric characters, '.', '-', and '_'
    return rawKey.replace(/[^a-zA-Z0-9._-]/g, '_');
  }

  async save(rawKey: string, value: string): Promise<void> {
    if (!this.useNativeSecureStore) {
      await this.fallback.save(rawKey, value);
      return;
    }

    const key = this.sanitizeKey(rawKey);
    await this.remove(rawKey);

    if (value.length <= CHUNK_SIZE) {
      await SecureStore.setItemAsync(key, value);
      return;
    }

    const totalChunks = Math.ceil(value.length / CHUNK_SIZE);
    for (let i = 0; i < totalChunks; i += 1) {
      const slice = value.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE);
      await SecureStore.setItemAsync(chunkKey(key, i), slice);
    }
    await SecureStore.setItemAsync(`${key}${CHUNK_COUNT_SUFFIX}`, String(totalChunks));
  }

  async read(rawKey: string): Promise<string | null> {
    if (!this.useNativeSecureStore) {
      return this.fallback.read(rawKey);
    }

    const key = this.sanitizeKey(rawKey);
    const countRaw = await SecureStore.getItemAsync(`${key}${CHUNK_COUNT_SUFFIX}`);
    if (!countRaw) {
      return SecureStore.getItemAsync(key);
    }

    const count = Number.parseInt(countRaw, 10);
    if (!Number.isFinite(count) || count <= 0) {
      return null;
    }

    const parts: string[] = [];
    for (let i = 0; i < count; i += 1) {
      const part = await SecureStore.getItemAsync(chunkKey(key, i));
      if (part === null) {
        return null;
      }
      parts.push(part);
    }
    return parts.join('');
  }

  async remove(rawKey: string): Promise<void> {
    if (!this.useNativeSecureStore) {
      await this.fallback.remove(rawKey);
      return;
    }

    const key = this.sanitizeKey(rawKey);
    const countRaw = await SecureStore.getItemAsync(`${key}${CHUNK_COUNT_SUFFIX}`);
    if (countRaw) {
      const count = Number.parseInt(countRaw, 10);
      if (Number.isFinite(count) && count > 0) {
        for (let i = 0; i < count; i += 1) {
          await SecureStore.deleteItemAsync(chunkKey(key, i));
        }
      }
      await SecureStore.deleteItemAsync(`${key}${CHUNK_COUNT_SUFFIX}`);
    }
    await SecureStore.deleteItemAsync(key);
  }

  getItem(key: string): Promise<string | null> {
    return this.read(key);
  }

  setItem(key: string, value: string): Promise<void> {
    return this.save(key, value);
  }

  removeItem(key: string): Promise<void> {
    return this.remove(key);
  }
}
