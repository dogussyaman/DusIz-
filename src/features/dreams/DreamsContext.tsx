import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { AppConstants } from '@/core/constants/appConstants';
import { AppError } from '@/core/errorHandling/appError';
import { generateUuid } from '@/core/utilities/uuid';
import { useDependencies } from '@/di/DependencyProvider';
import type { Dream, DreamMood } from '@/domain/models';
import { createDemoDreams } from '@/data/demo/demoDreams';
import { useAuth } from '@/features/authentication/AuthContext';

export interface CreateDreamInput {
  title: string;
  content: string;
  mood: DreamMood | null;
}

export interface UpdateDreamInput {
  id: string;
  title: string;
  content: string;
  mood: DreamMood | null;
}

export function generateDreamId(): string {
  const randomPart = Math.random().toString(36).slice(2, 10);
  return `dream-${Date.now().toString(36)}-${randomPart}`;
}

export function buildNewDream(
  input: CreateDreamInput,
  userId: string = AppConstants.defaults.localUserId,
  nowIso: string = new Date().toISOString(),
  id: string = generateDreamId(),
): Dream {
  return {
    id,
    userId,
    title: input.title,
    content: input.content,
    mood: input.mood,
    createdAt: nowIso,
    updatedAt: nowIso,
    isFavorite: false,
  };
}

export function buildUpdatedDream(
  existing: Dream,
  input: Omit<UpdateDreamInput, 'id'>,
  nowIso: string = new Date().toISOString(),
): Dream {
  return {
    ...existing,
    title: input.title,
    content: input.content,
    mood: input.mood,
    updatedAt: nowIso,
  };
}

export interface DreamsContextValue {
  dreams: Dream[];
  isLoading: boolean;
  errorMessage: string | null;
  refreshDreams: () => Promise<void>;
  createDream: (input: CreateDreamInput) => Promise<Dream>;
  updateDream: (input: UpdateDreamInput) => Promise<Dream>;
  deleteDream: (id: string) => Promise<void>;
  toggleFavorite: (dreamId: string) => Promise<void>;
  getDreamById: (id: string) => Dream | undefined;
}

const DreamsContext = createContext<DreamsContextValue | null>(null);

/**
 * Reactive store sitting between UI screens and DreamRepositoryProtocol.
 * Swapping SQLiteDreamRepository for SupabaseDreamRepository requires zero UI changes.
 */
export function DreamsProvider({
  children,
}: {
  children: React.ReactNode;
}): React.JSX.Element {
  const { localDreamRepository, remoteDreamRepository, logger, isMockMode } = useDependencies();
  const { user } = useAuth();
  const isCloudSession = Boolean(user && remoteDreamRepository);
  const dreamRepository = isCloudSession && remoteDreamRepository ? remoteDreamRepository : localDreamRepository;
  const userId = isCloudSession && user ? user.id : AppConstants.defaults.localUserId;

  const [dreams, setDreams] = useState<Dream[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const toSafeMessage = (error: unknown): string => {
    if (error instanceof AppError) {
      return error.userMessage;
    }
    return AppError.unknown().userMessage;
  };

  const refreshDreams = useCallback(async () => {
    setIsLoading(true);
    try {
      const loaded = await dreamRepository.fetchDreams(userId);
      setDreams(loaded.length === 0 && isMockMode ? createDemoDreams() : loaded);
      setErrorMessage(null);
    } catch (error) {
      logger.error('Failed to load dreams from repository.', 'Persistence');
      setErrorMessage(toSafeMessage(error));
    } finally {
      setIsLoading(false);
    }
  }, [dreamRepository, isMockMode, logger, userId]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const loaded = await dreamRepository.fetchDreams(userId);
        if (!cancelled) {
          setDreams(loaded.length === 0 && isMockMode ? createDemoDreams() : loaded);
          setErrorMessage(null);
        }
      } catch (error) {
        if (!cancelled) {
          logger.error('Failed to load dreams from repository.', 'Persistence');
          setErrorMessage(toSafeMessage(error));
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [dreamRepository, isMockMode, logger, userId]);

  const createDream = useCallback(
    async (input: CreateDreamInput): Promise<Dream> => {
      const nextId = isCloudSession ? generateUuid() : generateDreamId();
      const newDream = buildNewDream(input, userId, new Date().toISOString(), nextId);
      const saved = await dreamRepository.saveDream(newDream);
      setDreams((prev) => [saved, ...prev.filter((dream) => !dream.id.startsWith('demo-'))]);
      setErrorMessage(null);
      return saved;
    },
    [dreamRepository, isCloudSession, userId],
  );

  const updateDream = useCallback(
    async (input: UpdateDreamInput): Promise<Dream> => {
      const existing =
        dreams.find((d) => d.id === input.id) ??
        (await dreamRepository.fetchDream(input.id));
      const updated = buildUpdatedDream(existing, {
        title: input.title,
        content: input.content,
        mood: input.mood,
      });
      if (existing.id.startsWith('demo-')) {
        setDreams((prev) => prev.map((d) => (d.id === existing.id ? updated : d)));
        return updated;
      }
      const saved = await dreamRepository.saveDream(updated);
      setDreams((prev) => prev.map((d) => (d.id === saved.id ? saved : d)));
      setErrorMessage(null);
      return saved;
    },
    [dreamRepository, dreams],
  );

  const deleteDream = useCallback(
    async (id: string): Promise<void> => {
      if (!id.startsWith('demo-')) {
        await dreamRepository.deleteDream(id);
      }
      setDreams((prev) => prev.filter((d) => d.id !== id));
      setErrorMessage(null);
    },
    [dreamRepository],
  );

  const toggleFavorite = useCallback(
    async (dreamId: string): Promise<void> => {
      const target =
        dreams.find((d) => d.id === dreamId) ??
        (await dreamRepository.fetchDream(dreamId));
      const nextValue = !target.isFavorite;
      if (!dreamId.startsWith('demo-')) {
        await dreamRepository.setFavorite(dreamId, target.userId, nextValue);
      }
      setDreams((prev) =>
        prev.map((d) => (d.id === dreamId ? { ...d, isFavorite: nextValue } : d)),
      );
      setErrorMessage(null);
    },
    [dreamRepository, dreams],
  );

  const getDreamById = useCallback(
    (id: string) => dreams.find((d) => d.id === id),
    [dreams],
  );

  const value = useMemo<DreamsContextValue>(
    () => ({
      dreams,
      isLoading,
      errorMessage,
      refreshDreams,
      createDream,
      updateDream,
      deleteDream,
      toggleFavorite,
      getDreamById,
    }),
    [
      dreams,
      isLoading,
      errorMessage,
      refreshDreams,
      createDream,
      updateDream,
      deleteDream,
      toggleFavorite,
      getDreamById,
    ],
  );

  return <DreamsContext.Provider value={value}>{children}</DreamsContext.Provider>;
}

export function useDreams(): DreamsContextValue {
  const ctx = useContext(DreamsContext);
  if (!ctx) {
    throw new Error('useDreams must be used inside DreamsProvider.');
  }
  return ctx;
}
