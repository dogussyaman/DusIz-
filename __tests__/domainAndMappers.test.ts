import { AppConstants } from '@/core/constants/appConstants';
import { DomainMappers } from '@/data/mappers/domainMappers';
import { hasPremiumAccess, type EntitlementStatus } from '@/domain/models';

describe('DomainMappers & Entitlements', () => {
  it('maps DreamDTO preserving mood and derived favorite flag', () => {
    const model = DomainMappers.dreamToDomain(
      {
        id: 'd1',
        user_id: 'u1',
        title: 'Sessiz Deniz',
        content: 'Test metni',
        mood: 'mysterious',
        created_at: '2026-12-27T12:00:00Z',
        updated_at: '2026-12-27T13:30:00Z',
      },
      true,
    );

    expect(model.mood).toBe('mysterious');
    expect(model.isFavorite).toBe(true);
    expect(model.userId).toBe('u1');
    expect(model.updatedAt).toBe('2026-12-27T13:30:00Z');

    const roundTrip = DomainMappers.dreamToDTO(model);
    expect(roundTrip.created_at).toBe('2026-12-27T12:00:00Z');
    expect(roundTrip.updated_at).toBe('2026-12-27T13:30:00Z');
  });

  it('maps unknown mood string to null safely', () => {
    const model = DomainMappers.dreamToDomain(
      {
        id: 'd2',
        user_id: 'u1',
        title: 'Test',
        content: 'Test',
        mood: 'unexpected_value',
        created_at: '2026-12-27T12:00:00Z',
        updated_at: '2026-12-27T12:00:00Z',
      },
      false,
    );

    expect(model.mood).toBeNull();
  });

  it('maps UserProfileDTO and DreamAnalysisDTO cleanly', () => {
    const profile = DomainMappers.userProfileToDomain({
      id: 'u1',
      display_name: 'Deneme',
      email: null,
      avatar_url: 'https://example.com/a.png',
      subscription_tier: 'free',
    });
    expect(profile.subscriptionTier).toBe('free');

    const analysis = DomainMappers.analysisToDomain({
      id: 'a1',
      dream_id: 'd1',
      summary: 'Özet',
      interpretation: 'Yorum',
      symbols: [{ id: 's1', name: 'Fener', explanation: 'Açıklama' }],
      emotional_themes: ['Merak'],
      reflection_questions: ['Bu sembol size ne çağrıştırıyor?'],
      disclaimer: '',
      created_at: '2026-12-27T12:00:00Z',
    });

    expect(analysis.symbols).toHaveLength(1);
    expect(analysis.disclaimer).toBe(AppConstants.legal.interpretationDisclaimer);
  });

  it('grants premium access ONLY when serverVerified', () => {
    const localOnly: EntitlementStatus = {
      tier: 'premium',
      isActive: true,
      expiresAt: null,
      verificationSource: 'localPlaceholder',
      lastVerifiedAt: '2026-12-27T12:00:00Z',
    };
    const serverVerified: EntitlementStatus = {
      ...localOnly,
      verificationSource: 'serverVerified',
    };

    expect(hasPremiumAccess(localOnly)).toBe(false);
    expect(hasPremiumAccess(serverVerified)).toBe(true);
  });
});
