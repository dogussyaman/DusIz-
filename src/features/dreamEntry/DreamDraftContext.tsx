import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import type { DreamDraft } from '@/domain/models';

export const INITIAL_DREAM_DRAFT: DreamDraft = {
  title: '',
  content: '',
  mood: 'calm',
};

export interface DreamDraftContextValue {
  draft: DreamDraft;
  setDraft: React.Dispatch<React.SetStateAction<DreamDraft>>;
  resetDraft: () => void;
}

const DreamDraftContext = createContext<DreamDraftContextValue | null>(null);

/**
 * Holds the active dream draft at the root layout level so navigating to/from
 * the root-stack DreamEntryScreen or switching tabs never loses user text.
 */
export function DreamDraftProvider({
  children,
}: {
  children: React.ReactNode;
}): React.JSX.Element {
  const [draft, setDraft] = useState<DreamDraft>(INITIAL_DREAM_DRAFT);
  const resetDraft = useCallback(() => setDraft(INITIAL_DREAM_DRAFT), []);

  const value = useMemo(
    () => ({ draft, setDraft, resetDraft }),
    [draft, resetDraft],
  );

  return (
    <DreamDraftContext.Provider value={value}>{children}</DreamDraftContext.Provider>
  );
}

export function useDreamDraft(): DreamDraftContextValue {
  const context = useContext(DreamDraftContext);
  if (!context) {
    throw new Error('useDreamDraft must be used inside DreamDraftProvider.');
  }
  return context;
}
