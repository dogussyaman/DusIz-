export interface UserProfileDTO {
  id: string;
  display_name: string | null;
  email: string | null;
  avatar_url: string | null;
  subscription_tier: string;
}

export interface DreamDTO {
  id: string;
  user_id: string;
  title: string;
  content: string;
  mood: string | null;
  created_at: string;
  updated_at: string;
}

export interface DreamSymbolDTO {
  id: string;
  name: string;
  explanation: string;
}

export interface DreamAnalysisDTO {
  id: string;
  dream_id: string;
  summary: string;
  interpretation: string;
  symbols: DreamSymbolDTO[];
  emotional_themes: string[];
  reflection_questions: string[];
  disclaimer: string;
  created_at: string;
}
