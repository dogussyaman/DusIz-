-- DreamGuide Migration 009: Subscriptions, Server-Verified Entitlements, Credits & Promotions (Phase B-10)
-- Security rule: clients NEVER write subscriptions, user_entitlements, credit_wallets, or credit_ledger.

CREATE TABLE public.plans (
  code text PRIMARY KEY CHECK (code ~ '^[a-z0-9_]{2,32}$'),
  labels jsonb NOT NULL,
  rank integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true
);

CREATE TABLE public.usage_limits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_code text NOT NULL REFERENCES public.plans(code) ON DELETE CASCADE,
  feature_key text NOT NULL,
  period_unit text NOT NULL CHECK (period_unit IN ('day', 'week', 'month', 'lifetime')),
  max_count integer NOT NULL CHECK (max_count >= 0),
  UNIQUE (plan_code, feature_key, period_unit)
);

CREATE TABLE public.subscription_products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_code text NOT NULL REFERENCES public.plans(code) ON DELETE RESTRICT,
  store_provider text NOT NULL CHECK (store_provider IN ('apple_app_store', 'google_play', 'stripe_web')),
  external_product_id text NOT NULL,
  billing_period text NOT NULL CHECK (billing_period IN ('monthly', 'quarterly', 'yearly', 'lifetime')),
  trial_days integer NOT NULL DEFAULT 0 CHECK (trial_days >= 0),
  monthly_credit_grant integer NOT NULL DEFAULT 0 CHECK (monthly_credit_grant >= 0),
  is_active boolean NOT NULL DEFAULT true,
  UNIQUE (store_provider, external_product_id)
);

CREATE TABLE public.subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  product_id uuid REFERENCES public.subscription_products(id) ON DELETE SET NULL,
  plan_code text NOT NULL REFERENCES public.plans(code) ON DELETE RESTRICT,
  store_provider text NOT NULL CHECK (store_provider IN ('apple_app_store', 'google_play', 'stripe_web', 'promo')),
  original_transaction_id text NOT NULL,
  environment text NOT NULL CHECK (environment IN ('sandbox', 'production')),
  status text NOT NULL CHECK (
    status IN ('trialing', 'active', 'grace_period', 'billing_retry', 'paused', 'expired', 'revoked', 'refunded')
  ),
  current_period_start timestamptz,
  current_period_end timestamptz,
  trial_ends_at timestamptz,
  grace_period_ends_at timestamptz,
  auto_renew_enabled boolean NOT NULL DEFAULT false,
  verified_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (store_provider, original_transaction_id)
);

CREATE INDEX idx_subscriptions_user_status ON public.subscriptions (user_id, status);
CREATE INDEX idx_subscriptions_period_end ON public.subscriptions (current_period_end);

CREATE TRIGGER trg_subscriptions_updated_at
  BEFORE UPDATE ON public.subscriptions
  FOR EACH ROW EXECUTE FUNCTION public.tg_set_updated_at();

CREATE TABLE public.subscription_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  subscription_id uuid REFERENCES public.subscriptions(id) ON DELETE SET NULL,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  store_provider text NOT NULL,
  store_transaction_id text NOT NULL,
  event_type text NOT NULL CHECK (
    event_type IN (
      'initial_purchase', 'renewal', 'upgrade', 'downgrade',
      'trial_start', 'grace_entered', 'refund', 'revoke', 'restore_verify'
    )
  ),
  environment text NOT NULL CHECK (environment IN ('sandbox', 'production')),
  verification_payload_hash text NOT NULL,
  purchased_at timestamptz,
  expires_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (store_provider, store_transaction_id, event_type)
);

CREATE TRIGGER trg_subscription_tx_immutable
  BEFORE UPDATE OR DELETE ON public.subscription_transactions
  FOR EACH ROW EXECUTE FUNCTION public.tg_reject_mutation();

CREATE TABLE public.user_entitlements (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  entitlement_key text NOT NULL,
  plan_code text NOT NULL REFERENCES public.plans(code) ON DELETE RESTRICT,
  is_active boolean NOT NULL DEFAULT false,
  source text NOT NULL CHECK (source IN ('subscription', 'promotion', 'admin_grant')),
  source_id uuid,
  expires_at timestamptz,
  verified_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, entitlement_key)
);

CREATE TRIGGER trg_user_entitlements_updated_at
  BEFORE UPDATE ON public.user_entitlements
  FOR EACH ROW EXECUTE FUNCTION public.tg_set_updated_at();

CREATE TABLE public.credit_wallets (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  balance integer NOT NULL DEFAULT 0 CHECK (balance >= 0),
  lifetime_granted integer NOT NULL DEFAULT 0 CHECK (lifetime_granted >= 0),
  lifetime_spent integer NOT NULL DEFAULT 0 CHECK (lifetime_spent >= 0),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.credit_ledger (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  delta integer NOT NULL CHECK (delta <> 0),
  balance_after integer NOT NULL CHECK (balance_after >= 0),
  reason text NOT NULL CHECK (
    reason IN (
      'monthly_grant', 'trial_grant', 'purchase_pack',
      'ai_analysis_debit', 'ai_analysis_refund',
      'promotion', 'admin_adjustment', 'expiration'
    )
  ),
  reference_id uuid,
  idempotency_key text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_credit_ledger_user ON public.credit_ledger (user_id, created_at DESC);

CREATE TRIGGER trg_credit_ledger_immutable
  BEFORE UPDATE OR DELETE ON public.credit_ledger
  FOR EACH ROW EXECUTE FUNCTION public.tg_reject_mutation();

CREATE TABLE public.promotions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  promo_type text NOT NULL CHECK (promo_type IN ('trial_extension', 'credit_grant', 'entitlement_grant')),
  plan_code text REFERENCES public.plans(code) ON DELETE SET NULL,
  credit_amount integer CHECK (credit_amount IS NULL OR credit_amount > 0),
  duration_days integer CHECK (duration_days IS NULL OR duration_days > 0),
  max_redemptions integer CHECK (max_redemptions IS NULL OR max_redemptions > 0),
  redemption_count integer NOT NULL DEFAULT 0 CHECK (redemption_count >= 0),
  starts_at timestamptz,
  ends_at timestamptz,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.promotion_redemptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  promotion_id uuid NOT NULL REFERENCES public.promotions(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  redeemed_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (promotion_id, user_id)
);

-- Atomic, idempotent credit wallet RPCs (callable ONLY by service_role)
CREATE OR REPLACE FUNCTION public.apply_credit_delta(
  p_user_id uuid,
  p_delta integer,
  p_reason text,
  p_idempotency_key text,
  p_reference_id uuid DEFAULT NULL
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_existing_balance integer;
  v_new_balance integer;
BEGIN
  IF p_delta = 0 THEN
    RAISE EXCEPTION 'Credit delta must be non-zero.' USING ERRCODE = '22023';
  END IF;

  SELECT balance_after INTO v_existing_balance
  FROM public.credit_ledger
  WHERE idempotency_key = p_idempotency_key;

  IF FOUND THEN
    RETURN v_existing_balance;
  END IF;

  INSERT INTO public.credit_wallets (user_id, balance, lifetime_granted, lifetime_spent)
  VALUES (p_user_id, 0, 0, 0)
  ON CONFLICT (user_id) DO NOTHING;

  UPDATE public.credit_wallets
  SET
    balance = balance + p_delta,
    lifetime_granted = lifetime_granted + GREATEST(p_delta, 0),
    lifetime_spent = lifetime_spent + GREATEST(-p_delta, 0),
    updated_at = now()
  WHERE user_id = p_user_id AND balance + p_delta >= 0
  RETURNING balance INTO v_new_balance;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Insufficient credit balance.' USING ERRCODE = 'P0001';
  END IF;

  INSERT INTO public.credit_ledger (user_id, delta, balance_after, reason, reference_id, idempotency_key)
  VALUES (p_user_id, p_delta, v_new_balance, p_reason, p_reference_id, p_idempotency_key);

  RETURN v_new_balance;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.apply_credit_delta(uuid, integer, text, text, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.apply_credit_delta(uuid, integer, text, text, uuid) TO service_role;

-- Row Level Security
ALTER TABLE public.plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.usage_limits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscription_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscription_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_entitlements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.credit_wallets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.credit_ledger ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.promotions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.promotion_redemptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY plans_read ON public.plans FOR SELECT TO anon, authenticated USING (is_active = true OR public.has_role('admin'));
CREATE POLICY plans_admin ON public.plans FOR ALL TO authenticated USING (public.has_role('admin')) WITH CHECK (public.has_role('admin'));

CREATE POLICY usage_limits_read ON public.usage_limits FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY usage_limits_admin ON public.usage_limits FOR ALL TO authenticated USING (public.has_role('admin')) WITH CHECK (public.has_role('admin'));

CREATE POLICY subscription_products_read ON public.subscription_products FOR SELECT TO anon, authenticated USING (is_active = true OR public.has_role('admin'));
CREATE POLICY subscription_products_admin ON public.subscription_products FOR ALL TO authenticated USING (public.has_role('admin')) WITH CHECK (public.has_role('admin'));

CREATE POLICY subscriptions_select_own_or_admin ON public.subscriptions FOR SELECT TO authenticated USING ((SELECT auth.uid()) = user_id OR public.has_role('admin'));
CREATE POLICY subscription_tx_select_own_or_admin ON public.subscription_transactions FOR SELECT TO authenticated USING ((SELECT auth.uid()) = user_id OR public.has_role('admin'));
CREATE POLICY user_entitlements_select_own_or_admin ON public.user_entitlements FOR SELECT TO authenticated USING ((SELECT auth.uid()) = user_id OR public.has_role('admin'));
CREATE POLICY credit_wallets_select_own ON public.credit_wallets FOR SELECT TO authenticated USING ((SELECT auth.uid()) = user_id);
CREATE POLICY credit_ledger_select_own ON public.credit_ledger FOR SELECT TO authenticated USING ((SELECT auth.uid()) = user_id);
CREATE POLICY promotions_admin ON public.promotions FOR ALL TO authenticated USING (public.has_role('admin')) WITH CHECK (public.has_role('admin'));
CREATE POLICY promotion_redemptions_select_own_or_admin ON public.promotion_redemptions FOR SELECT TO authenticated USING ((SELECT auth.uid()) = user_id OR public.has_role('admin'));
