-- DreamGuide Migration 001: Extensions, sequences, and shared trigger helpers
-- Safe, idempotent foundation for local-first sync and timestamp management.

CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Global monotonic sequence used for deterministic delta synchronization
-- between PostgreSQL and local expo-sqlite clients (immune to clock skew).
CREATE SEQUENCE IF NOT EXISTS public.sync_version_seq START WITH 1 INCREMENT BY 1;

CREATE OR REPLACE FUNCTION public.tg_set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.tg_bump_sync_version()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.sync_version := nextval('public.sync_version_seq');
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.tg_reject_mutation()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'Table %.% is append-only/immutable and cannot be modified.',
    TG_TABLE_SCHEMA, TG_TABLE_NAME
    USING ERRCODE = '42501';
END;
$$;
