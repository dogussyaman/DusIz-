import { AppConstants } from '@/core/constants/appConstants';
import type { DreamDraft } from '@/domain/models';

export type DreamValidationError =
  | 'titleTooShort'
  | 'titleTooLong'
  | 'contentTooShort'
  | 'contentTooLong';

export interface DreamValidationResult {
  isValid: boolean;
  error: DreamValidationError | null;
  normalizedTitle: string;
  normalizedContent: string;
}

/** Validates and trims a dream draft against centralized length constraints. */
export function validateDreamDraft(draft: DreamDraft): DreamValidationResult {
  const normalizedTitle = draft.title.trim();
  const normalizedContent = draft.content.trim();
  const {
    minDreamTitleLength,
    maxDreamTitleLength,
    minDreamContentLength,
    maxDreamContentLength,
  } = AppConstants.validation;

  if (normalizedTitle.length < minDreamTitleLength) {
    return { isValid: false, error: 'titleTooShort', normalizedTitle, normalizedContent };
  }
  if (normalizedTitle.length > maxDreamTitleLength) {
    return { isValid: false, error: 'titleTooLong', normalizedTitle, normalizedContent };
  }
  if (normalizedContent.length < minDreamContentLength) {
    return { isValid: false, error: 'contentTooShort', normalizedTitle, normalizedContent };
  }
  if (normalizedContent.length > maxDreamContentLength) {
    return { isValid: false, error: 'contentTooLong', normalizedTitle, normalizedContent };
  }

  return { isValid: true, error: null, normalizedTitle, normalizedContent };
}
