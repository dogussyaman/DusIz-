-- DreamGuide Migration 013: Private cache bucket for ElevenLabs TTS audio narration.
-- Only the Edge Function (service_role) writes and signs URLs for this bucket.

DO $$
BEGIN
  IF to_regclass('storage.buckets') IS NOT NULL THEN
    INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    VALUES (
      'tts-audio',
      'tts-audio',
      false,
      10485760,
      ARRAY['audio/mpeg']
    )
    ON CONFLICT (id) DO UPDATE SET
      public = EXCLUDED.public,
      file_size_limit = EXCLUDED.file_size_limit,
      allowed_mime_types = EXCLUDED.allowed_mime_types;
  END IF;
END $$;
