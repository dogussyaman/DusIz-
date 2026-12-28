export type SubscriptionTier = 'free' | 'premium';

export type EntitlementVerificationSource =
  | 'unverified'
  | 'localPlaceholder'
  | 'storeKitVerified'
  | 'serverVerified';

export interface EntitlementStatus {
  tier: SubscriptionTier;
  isActive: boolean;
  expiresAt: string | null;
  verificationSource: EntitlementVerificationSource;
  lastVerifiedAt: string | null;
}

export const DEFAULT_FREE_ENTITLEMENT: EntitlementStatus = {
  tier: 'free',
  isActive: false,
  expiresAt: null,
  verificationSource: 'unverified',
  lastVerifiedAt: null,
};

/**
 * Centralized server-verified entitlement gate.
 * A local boolean or unverified client flag NEVER grants premium access.
 */
export function hasPremiumAccess(status: EntitlementStatus): boolean {
  return (
    status.tier === 'premium' &&
    status.isActive &&
    status.verificationSource === 'serverVerified'
  );
}

export type DreamMood =
  | 'calm'
  | 'curious'
  | 'joyful'
  | 'anxious'
  | 'mysterious'
  | 'reflective'
  | 'unsettling';

export interface UserProfile {
  id: string;
  displayName: string | null;
  email: string | null;
  avatarUrl: string | null;
  subscriptionTier: SubscriptionTier;
}

export interface Dream {
  id: string;
  userId: string;
  title: string;
  content: string;
  createdAt: string;
  updatedAt: string;
  mood: DreamMood | null;
  /** Derived from dream_favorites at the repository/mapper layer to avoid data drift. */
  isFavorite: boolean;
}

export interface DreamSymbol {
  id: string;
  name: string;
  explanation: string;
}

export interface DreamAnalysis {
  id: string;
  dreamId: string;
  summary: string;
  interpretation: string;
  symbols: DreamSymbol[];
  emotionalThemes: string[];
  reflectionQuestions: string[];
  disclaimer: string;
  createdAt: string;
}

export interface DreamDraft {
  title: string;
  content: string;
  mood: DreamMood | null;
}

export interface DictionaryEntry {
  id: string;
  term: string;
  shortDescription: string;
}
