import React from 'react';
import { DreamDictionaryScreen } from '@/features/dreamDictionary/DreamDictionaryScreen';

/**
 * Explore tab reusing DreamDictionaryScreen without duplicating its content.
 * Structured so additional discovery sections can be composed below later.
 */
export default function ExploreTabScreen(): React.JSX.Element {
  return <DreamDictionaryScreen showTabHeader />;
}
