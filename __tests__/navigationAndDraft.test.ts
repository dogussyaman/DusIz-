import { INITIAL_DREAM_DRAFT } from '@/features/dreamEntry/DreamDraftContext';

describe('DreamDraft state contract', () => {
  it('initializes dream draft cleanly with calm default mood', () => {
    expect(INITIAL_DREAM_DRAFT).toEqual({
      title: '',
      content: '',
      mood: 'calm',
    });
  });

  it('keeps dream draft fields independent when updated immutably', () => {
    const updated = {
      ...INITIAL_DREAM_DRAFT,
      title: 'Sessiz Deniz',
      content: 'Deniz üzerinde fener ışığı gördüm.',
    };

    expect(updated.title).toBe('Sessiz Deniz');
    expect(updated.mood).toBe('calm');
    expect(INITIAL_DREAM_DRAFT.title).toBe('');
  });
});
