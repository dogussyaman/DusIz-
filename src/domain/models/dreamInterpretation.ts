export interface DreamInterpretationSummary {
  id: string;
  question: string;
  isCrossReference: boolean;
}

export interface DreamInterpretation extends DreamInterpretationSummary {
  content: string;
  sourceName: string;
  sourceUrl: string;
}

export interface DreamInterpretationSearchPage {
  items: DreamInterpretationSummary[];
  hasMore: boolean;
}
