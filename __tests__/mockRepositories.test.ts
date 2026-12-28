import { AppError } from '@/core/errorHandling/appError';
import { PlaceholderSessionStore } from '@/data/persistence/secureSessionStore';
import {
  MockDreamAnalysisRepository,
  MockDreamRepository,
  MockUserRepository,
} from '@/data/repositories/mockRepositories';
import {
  DefaultDreamPromptBuilder,
  DreamAnalysisService,
  UnconfiguredDreamAnalysisProvider,
} from '@/services/ai/dreamAnalysisService';
import {
  EntitlementService,
  PlaceholderSubscriptionService,
} from '@/services/subscription/subscriptionService';

describe('Mock Repositories & Services', () => {
  it('supports save, favorite toggle, and delete in MockDreamRepository', async () => {
    const repo = new MockDreamRepository();
    const dream = {
      id: 'dream-1',
      userId: 'user-1',
      title: 'Yıldızlı Gökyüzü',
      content: 'Birim testi için örnek rüya metni.',
      createdAt: '2026-12-27T12:00:00Z',
      updatedAt: '2026-12-27T12:00:00Z',
      mood: 'calm' as const,
      isFavorite: false,
    };

    await repo.saveDream(dream);
    let list = await repo.fetchDreams('user-1');
    expect(list).toHaveLength(1);
    expect(list[0].isFavorite).toBe(false);

    await repo.setFavorite('dream-1', 'user-1', true);
    list = await repo.fetchFavorites('user-1');
    expect(list).toHaveLength(1);
    expect(list[0].isFavorite).toBe(true);

    await repo.deleteDream('dream-1');
    expect(await repo.fetchDreams('user-1')).toHaveLength(0);
  });

  it('saves and fetches profile in MockUserRepository', async () => {
    const repo = new MockUserRepository();
    const profile = {
      id: 'user-1',
      displayName: 'Test',
      email: null,
      avatarUrl: null,
      subscriptionTier: 'free' as const,
    };

    await repo.updateProfile(profile);
    expect(await repo.fetchProfile('user-1')).toEqual(profile);
  });

  it('throws AppError.notConfigured when AI backend provider is unconfigured', async () => {
    const service = new DreamAnalysisService(
      new UnconfiguredDreamAnalysisProvider(),
      new DefaultDreamPromptBuilder(),
      new MockDreamAnalysisRepository(),
    );

    await expect(
      service.analyze({
        id: 'dream-1',
        userId: 'user-1',
        title: 'Test',
        content: 'Test içeriği',
        createdAt: '2026-12-27T12:00:00Z',
        updatedAt: '2026-12-27T12:00:00Z',
        mood: 'calm',
        isFavorite: false,
      }),
    ).rejects.toMatchObject({ kind: 'notConfigured' } as Partial<AppError>);
  });

  it('defaults EntitlementService to free with no premium access', async () => {
    const service = new EntitlementService(new PlaceholderSubscriptionService());
    const status = await service.refreshEntitlement();

    expect(status.tier).toBe('free');
    expect(service.canAccessPremiumFeatures()).toBe(false);
  });

  it('round-trips values in PlaceholderSessionStore', async () => {
    const store = new PlaceholderSessionStore();
    await store.save('session', 'dummy-token');
    expect(await store.read('session')).toBe('dummy-token');
    await store.remove('session');
    expect(await store.read('session')).toBeNull();
  });
});
