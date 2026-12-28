import { AppConstants } from '@/core/constants/appConstants';
import {
  buildNewDream,
  buildUpdatedDream,
  generateDreamId,
} from '@/features/dreams/DreamsContext';

describe('DreamsContext builders', () => {
  it('generates unique dream IDs', () => {
    const id1 = generateDreamId();
    const id2 = generateDreamId();
    expect(id1.startsWith('dream-')).toBe(true);
    expect(id1).not.toBe(id2);
  });

  it('builds a new dream with matching createdAt/updatedAt and default favorite false', () => {
    const dream = buildNewDream(
      {
        title: 'Mor Bulutlar',
        content: 'Yumuşak mor bulutların arasında yürüdüm.',
        mood: 'mysterious',
      },
      AppConstants.defaults.localUserId,
      '2026-12-27T12:00:00Z',
      'fixed-id',
    );

    expect(dream).toEqual({
      id: 'fixed-id',
      userId: AppConstants.defaults.localUserId,
      title: 'Mor Bulutlar',
      content: 'Yumuşak mor bulutların arasında yürüdüm.',
      mood: 'mysterious',
      createdAt: '2026-12-27T12:00:00Z',
      updatedAt: '2026-12-27T12:00:00Z',
      isFavorite: false,
    });
  });

  it('preserves id, userId, createdAt, and isFavorite when updating a dream', () => {
    const existing = {
      ...buildNewDream(
        {
          title: 'İlk Başlık',
          content: 'İlk rüya metni uzun.',
          mood: 'calm',
        },
        'u-1',
        '2026-12-20T09:00:00Z',
        'd-1',
      ),
      isFavorite: true,
    };

    const updated = buildUpdatedDream(
      existing,
      {
        title: 'Yeni Başlık',
        content: 'Güncellenmiş rüya metni.',
        mood: 'joyful',
      },
      '2026-12-27T15:00:00Z',
    );

    expect(updated.id).toBe('d-1');
    expect(updated.userId).toBe('u-1');
    expect(updated.createdAt).toBe('2026-12-20T09:00:00Z');
    expect(updated.updatedAt).toBe('2026-12-27T15:00:00Z');
    expect(updated.isFavorite).toBe(true);
    expect(updated.title).toBe('Yeni Başlık');
    expect(updated.mood).toBe('joyful');
  });
});
