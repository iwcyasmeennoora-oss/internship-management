-- ============================================================================
-- VIRELEO Internship Management Portal — Phase 2A Additive Auth Helpers
-- Target Platform: PostgreSQL 15+ on Supabase
-- Additive Only: Does NOT modify 001_initial_schema.sql tables or policies.
-- Execution: Run manually in Supabase SQL Editor as the schema owner (`postgres`).
-- ============================================================================

BEGIN;

-- ----------------------------------------------------------------------------
-- 0. Permanent Singleton Bootstrap Ledger (Immutable, Default-Deny RLS)
--    Guarantees initial Super Admin bootstrap can happen AT MOST ONCE in
--    database history, even if the first Super Admin is deactivated or deleted.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.system_bootstrap_state (
  id SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  bootstrapped_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  bootstrapped_user_id UUID NOT NULL,
  bootstrapped_email TEXT NOT NULL,
  CONSTRAINT chk_bootstrap_email_nonblank CHECK (BTRIM(bootstrapped_email) <> '')
);

ALTER TABLE public.system_bootstrap_state ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.system_bootstrap_state FORCE ROW LEVEL SECURITY;

DROP TRIGGER IF EXISTS trg_system_bootstrap_state_immutable ON public.system_bootstrap_state;
CREATE TRIGGER trg_system_bootstrap_state_immutable
  BEFORE UPDATE OR DELETE ON public.system_bootstrap_state
  FOR EACH ROW EXECUTE FUNCTION public.prevent_immutable_log_mutation();

REVOKE ALL ON TABLE public.system_bootstrap_state FROM PUBLIC;

-- ----------------------------------------------------------------------------
-- 1. Minimal Pre-RLS Auth Identity Lookup
--    Resolves a verified Supabase auth.users.id to ONLY the three minimal
--    authorization fields required before establishing RLS context:
--      - user_id
--      - role
--      - account_status
--    Profile fields (email, full_name, avatar_url) are loaded afterwards
--    under full PostgreSQL RLS (`app.current_user_id`).
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.vireleo_resolve_auth_identity(
  p_auth_user_id UUID
)
RETURNS TABLE (
  user_id UUID,
  role TEXT,
  account_status TEXT
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT
    u.id AS user_id,
    u.role,
    u.account_status
  FROM public.users u
  WHERE p_auth_user_id IS NOT NULL
    AND u.auth_user_id = p_auth_user_id
  LIMIT 1;
$$;

-- ----------------------------------------------------------------------------
-- 2. Safe One-Time Linking of Pre-Provisioned Users
--    Atomically binds `auth_user_id` ONLY when:
--      - `p_email_verified` is explicitly TRUE (verified by Express from Supabase Auth)
--      - `p_auth_user_id` is NOT already bound to any account
--      - A pre-provisioned `public.users` row matches the normalized email,
--        has `auth_user_id IS NULL`, and has `account_status = 'Active'`
--    Never overwrites an existing `auth_user_id`, never links inactive rows,
--    and never auto-creates new user records.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.vireleo_link_preprovisioned_user(
  p_auth_user_id UUID,
  p_email TEXT,
  p_email_verified BOOLEAN DEFAULT FALSE
)
RETURNS TABLE (
  user_id UUID,
  role TEXT,
  account_status TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_normalized_email TEXT := LOWER(BTRIM(COALESCE(p_email, '')));
BEGIN
  IF p_email_verified IS DISTINCT FROM TRUE
     OR p_auth_user_id IS NULL
     OR v_normalized_email = '' THEN
    RETURN;
  END IF;

  -- Prevent duplicate or cross-account binding if auth_user_id is already linked
  IF EXISTS (
    SELECT 1 FROM public.users u WHERE u.auth_user_id = p_auth_user_id
  ) THEN
    RETURN;
  END IF;

  RETURN QUERY
  UPDATE public.users u
  SET auth_user_id = p_auth_user_id
  WHERE LOWER(BTRIM(u.email)) = v_normalized_email
    AND u.auth_user_id IS NULL
    AND u.account_status = 'Active'
  RETURNING
    u.id AS user_id,
    u.role,
    u.account_status;
END;
$$;

-- ----------------------------------------------------------------------------
-- 3. Scoped Login Timestamp Update
--    Must be called inside an established `app.current_user_id` RLS context
--    and can only update `last_login_at` for the authenticated Active user.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.vireleo_record_user_login(
  p_user_id UUID
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_ctx_user_id UUID := public.vireleo_current_user_id();
BEGIN
  IF p_user_id IS NULL
     OR v_ctx_user_id IS NULL
     OR p_user_id IS DISTINCT FROM v_ctx_user_id THEN
    RAISE EXCEPTION 'Login timestamp update requires a matching authenticated user context.';
  END IF;

  UPDATE public.users
  SET last_login_at = NOW()
  WHERE id = p_user_id
    AND account_status = 'Active';
END;
$$;

-- ----------------------------------------------------------------------------
-- 4A. Scoped Runtime Auth Security Audit Writer (`vireleo_app` callable)
--     Writes immutable runtime authentication events to `public.audit_logs`.
--     - Strictly excludes `AUTH_BOOTSTRAP_ADMIN` (reserved for isolated CLI)
--       and explicitly rejects `p_action IS NULL`.
--     - Authenticated RLS context:
--       * `AUTH_LOGIN`, `AUTH_LOGOUT`, `AUTH_PASSWORD_CHANGED` strictly require
--         `p_actor_user_id = vireleo_current_user_id()` for all roles.
--       * `AUTH_LOGIN_BLOCKED` and `AUTH_LINK_PREPROVISIONED_USER` require
--         `p_actor_user_id = vireleo_current_user_id()`, except authorized
--         active-admin operations may pass `NULL` for system-attributed events.
--     - Unauthenticated / pre-RLS context (`vireleo_current_user_id() IS NULL`):
--       * Only `AUTH_LOGIN_BLOCKED` and `AUTH_LINK_PREPROVISIONED_USER` allowed,
--         and `p_actor_user_id` MUST be `NULL`.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.vireleo_append_auth_audit_log(
  p_action TEXT,
  p_actor_user_id UUID,
  p_actor_label TEXT,
  p_entity_id UUID,
  p_related_record TEXT,
  p_description TEXT,
  p_previous_value TEXT DEFAULT NULL,
  p_updated_value TEXT DEFAULT NULL,
  p_ip_address INET DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_log_id UUID;
  v_ctx_user_id UUID := public.vireleo_current_user_id();
  v_is_admin BOOLEAN := public.vireleo_is_active_admin();
BEGIN
  IF p_action IS NULL OR p_action NOT IN (
    'AUTH_LOGIN',
    'AUTH_LOGIN_BLOCKED',
    'AUTH_LINK_PREPROVISIONED_USER',
    'AUTH_LOGOUT',
    'AUTH_PASSWORD_CHANGED'
  ) THEN
    RAISE EXCEPTION 'Disallowed runtime auth audit action: %', COALESCE(p_action, '<NULL>');
  END IF;

  IF v_ctx_user_id IS NULL THEN
    -- Unauthenticated / pre-RLS callers may only log pre-session events with NULL actor_user_id
    IF p_action IN ('AUTH_LOGIN', 'AUTH_LOGOUT', 'AUTH_PASSWORD_CHANGED') THEN
      RAISE EXCEPTION 'Action % requires an authenticated RLS context.', p_action;
    END IF;
    IF p_actor_user_id IS NOT NULL THEN
      RAISE EXCEPTION 'Unauthenticated audit events must not attribute actor_user_id.';
    END IF;
  ELSE
    IF p_action IN ('AUTH_LOGIN', 'AUTH_LOGOUT', 'AUTH_PASSWORD_CHANGED') THEN
      IF p_actor_user_id IS DISTINCT FROM v_ctx_user_id THEN
        RAISE EXCEPTION 'Authenticated % audit event must attribute current session user.', p_action;
      END IF;
    ELSIF v_is_admin THEN
      IF p_actor_user_id IS NOT NULL AND p_actor_user_id IS DISTINCT FROM v_ctx_user_id THEN
        RAISE EXCEPTION 'Active admin audit actor_user_id must match current session user or be NULL.';
      END IF;
    ELSE
      IF p_actor_user_id IS DISTINCT FROM v_ctx_user_id THEN
        RAISE EXCEPTION 'Authenticated actor_user_id must match current session user.';
      END IF;
    END IF;
  END IF;

  INSERT INTO public.audit_logs (
    action,
    actor_user_id,
    actor_label,
    entity_type,
    entity_id,
    related_record,
    description,
    previous_value,
    updated_value,
    ip_address
  )
  VALUES (
    p_action,
    p_actor_user_id,
    COALESCE(NULLIF(BTRIM(p_actor_label), ''), 'System'),
    'user',
    p_entity_id,
    COALESCE(NULLIF(BTRIM(p_related_record), ''), 'Authentication'),
    COALESCE(NULLIF(BTRIM(p_description), ''), p_action),
    p_previous_value,
    p_updated_value,
    p_ip_address
  )
  RETURNING id INTO v_log_id;

  RETURN v_log_id;
END;
$$;

-- ----------------------------------------------------------------------------
-- 4B. Isolated Bootstrap Audit Writer (Owner-Only, NOT `vireleo_app` callable)
--     Records `AUTH_BOOTSTRAP_ADMIN` exclusively for the out-of-band CLI
--     bootstrap process after `system_bootstrap_state` has been populated.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.vireleo_append_bootstrap_audit_log(
  p_bootstrapped_user_id UUID,
  p_actor_label TEXT,
  p_related_record TEXT,
  p_description TEXT
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_log_id UUID;
BEGIN
  IF p_bootstrapped_user_id IS NULL THEN
    RAISE EXCEPTION 'bootstrapped_user_id is required for bootstrap audit logging.';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.system_bootstrap_state s
    WHERE s.id = 1
      AND s.bootstrapped_user_id = p_bootstrapped_user_id
  ) THEN
    RAISE EXCEPTION 'Bootstrap audit log requires matching completed system_bootstrap_state record.';
  END IF;

  INSERT INTO public.audit_logs (
    action,
    actor_user_id,
    actor_label,
    entity_type,
    entity_id,
    related_record,
    description,
    previous_value,
    updated_value,
    ip_address
  )
  VALUES (
    'AUTH_BOOTSTRAP_ADMIN',
    p_bootstrapped_user_id,
    COALESCE(NULLIF(BTRIM(p_actor_label), ''), 'Bootstrap CLI'),
    'user',
    p_bootstrapped_user_id,
    COALESCE(NULLIF(BTRIM(p_related_record), ''), 'Initial Super Admin'),
    COALESCE(NULLIF(BTRIM(p_description), ''), 'Initial Super Admin bootstrapped.'),
    NULL,
    'can_manage_admins=true',
    NULL
  )
  RETURNING id INTO v_log_id;

  RETURN v_log_id;
END;
$$;

-- ----------------------------------------------------------------------------
-- 5. Initial Super Admin Bootstrap Helpers (Permanent One-Time Gate)
--    - Checks `system_bootstrap_state` AND any existing `can_manage_admins`
--      admin_profiles row (regardless of Active/Deactivated status), so
--      deactivating or deleting the first Super Admin NEVER reopens bootstrap.
--    - `vireleo_bootstrap_initial_admin` is NOT granted to `vireleo_app`,
--      preventing any ordinary `vireleo_app` API transaction from calling it.
--      It may only be called by the schema owner (`postgres`) after the
--      backend validates `BOOTSTRAP_ADMIN_SECRET`.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.vireleo_bootstrap_allowed()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT NOT EXISTS (
    SELECT 1 FROM public.system_bootstrap_state WHERE id = 1
  )
  AND NOT EXISTS (
    SELECT 1 FROM public.admin_profiles WHERE can_manage_admins = TRUE
  );
$$;

CREATE OR REPLACE FUNCTION public.vireleo_bootstrap_initial_admin(
  p_auth_user_id UUID,
  p_email TEXT,
  p_full_name TEXT,
  p_title TEXT DEFAULT 'Program Operations Lead',
  p_admin_code TEXT DEFAULT 'ADM-001'
)
RETURNS TABLE (
  user_id UUID,
  admin_profile_id UUID,
  email TEXT,
  role TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id UUID;
  v_admin_profile_id UUID;
  v_clean_email TEXT := LOWER(BTRIM(COALESCE(p_email, '')));
  v_clean_name TEXT := BTRIM(COALESCE(p_full_name, ''));
BEGIN
  IF p_auth_user_id IS NULL OR v_clean_email = '' OR v_clean_name = '' THEN
    RAISE EXCEPTION 'auth_user_id, email, and full_name are required for initial admin bootstrap.';
  END IF;

  -- Serialize concurrent bootstrap attempts across database transactions
  PERFORM pg_advisory_xact_lock(hashtext('vireleo_initial_admin_bootstrap'));

  IF EXISTS (SELECT 1 FROM public.system_bootstrap_state WHERE id = 1)
     OR EXISTS (SELECT 1 FROM public.admin_profiles WHERE can_manage_admins = TRUE) THEN
    RAISE EXCEPTION 'Initial Super Admin bootstrap has already been used and is permanently closed.';
  END IF;

  INSERT INTO public.users (
    auth_user_id,
    email,
    password_hash,
    role,
    full_name,
    account_status
  )
  VALUES (
    p_auth_user_id,
    v_clean_email,
    NULL,
    'admin',
    v_clean_name,
    'Active'
  )
  RETURNING id INTO v_user_id;

  INSERT INTO public.admin_profiles (
    user_id,
    role,
    admin_code,
    title,
    can_approve_trials,
    can_issue_documents,
    can_manage_admins
  )
  VALUES (
    v_user_id,
    'admin',
    COALESCE(NULLIF(BTRIM(p_admin_code), ''), 'ADM-001'),
    COALESCE(NULLIF(BTRIM(p_title), ''), 'Program Operations Lead'),
    TRUE,
    TRUE,
    TRUE
  )
  RETURNING id INTO v_admin_profile_id;

  INSERT INTO public.system_bootstrap_state (
    id,
    bootstrapped_user_id,
    bootstrapped_email
  )
  VALUES (
    1,
    v_user_id,
    v_clean_email
  );

  RETURN QUERY
  SELECT v_user_id, v_admin_profile_id, v_clean_email, 'admin'::TEXT;
END;
$$;

-- ----------------------------------------------------------------------------
-- 6. Safe Intern Supervisor Display Lookup
--    Allows an active intern to read only display-safe mentor metadata
--    without exposing `public.users.email` or `password_hash`.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.vireleo_get_my_supervisor()
RETURNS TABLE (
  admin_profile_id UUID,
  full_name TEXT,
  avatar_url TEXT,
  title TEXT
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT
    ap.id AS admin_profile_id,
    u.full_name,
    u.avatar_url,
    ap.title
  FROM public.intern_profiles ip
  JOIN public.admin_profiles ap ON ap.id = ip.supervisor_admin_id
  JOIN public.users u ON u.id = ap.user_id
  WHERE ip.id = public.vireleo_current_intern_id()
  LIMIT 1;
$$;

-- ----------------------------------------------------------------------------
-- 7. Strict Permission Hardening (Tables & SECURITY DEFINER Functions)
--    - All SECURITY DEFINER helpers remain owned by the privileged migration
--      owner (`postgres`), NOT `vireleo_app`, with fixed `search_path`.
--    - Revoke PUBLIC / `anon` / `authenticated` access on every helper and
--      on `system_bootstrap_state`.
--    - Grant EXECUTE to `vireleo_app` only for runtime auth/audit/supervisor
--      helpers. `vireleo_bootstrap_initial_admin` and
--      `vireleo_append_bootstrap_audit_log` are intentionally withheld from
--      `vireleo_app` so ordinary API transactions can never call them.
-- ----------------------------------------------------------------------------
REVOKE ALL ON TABLE public.system_bootstrap_state FROM vireleo_app;

REVOKE ALL ON FUNCTION public.vireleo_resolve_auth_identity(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.vireleo_link_preprovisioned_user(UUID, TEXT, BOOLEAN) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.vireleo_record_user_login(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.vireleo_append_auth_audit_log(TEXT, UUID, TEXT, UUID, TEXT, TEXT, TEXT, TEXT, INET) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.vireleo_append_bootstrap_audit_log(UUID, TEXT, TEXT, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.vireleo_bootstrap_allowed() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.vireleo_bootstrap_initial_admin(UUID, TEXT, TEXT, TEXT, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.vireleo_get_my_supervisor() FROM PUBLIC;

REVOKE ALL ON FUNCTION public.vireleo_bootstrap_initial_admin(UUID, TEXT, TEXT, TEXT, TEXT) FROM vireleo_app;
REVOKE ALL ON FUNCTION public.vireleo_append_bootstrap_audit_log(UUID, TEXT, TEXT, TEXT) FROM vireleo_app;

DO $$
DECLARE
  v_role TEXT;
BEGIN
  FOREACH v_role IN ARRAY ARRAY['anon', 'authenticated', 'service_role'] LOOP
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = v_role) THEN
      EXECUTE format('REVOKE ALL ON TABLE public.system_bootstrap_state FROM %I', v_role);
      EXECUTE format('REVOKE ALL ON FUNCTION public.vireleo_resolve_auth_identity(UUID) FROM %I', v_role);
      EXECUTE format('REVOKE ALL ON FUNCTION public.vireleo_link_preprovisioned_user(UUID, TEXT, BOOLEAN) FROM %I', v_role);
      EXECUTE format('REVOKE ALL ON FUNCTION public.vireleo_record_user_login(UUID) FROM %I', v_role);
      EXECUTE format('REVOKE ALL ON FUNCTION public.vireleo_append_auth_audit_log(TEXT, UUID, TEXT, UUID, TEXT, TEXT, TEXT, TEXT, INET) FROM %I', v_role);
      EXECUTE format('REVOKE ALL ON FUNCTION public.vireleo_append_bootstrap_audit_log(UUID, TEXT, TEXT, TEXT) FROM %I', v_role);
      EXECUTE format('REVOKE ALL ON FUNCTION public.vireleo_bootstrap_allowed() FROM %I', v_role);
      EXECUTE format('REVOKE ALL ON FUNCTION public.vireleo_bootstrap_initial_admin(UUID, TEXT, TEXT, TEXT, TEXT) FROM %I', v_role);
      EXECUTE format('REVOKE ALL ON FUNCTION public.vireleo_get_my_supervisor() FROM %I', v_role);
    END IF;
  END LOOP;
END;
$$;

GRANT EXECUTE ON FUNCTION
  public.vireleo_resolve_auth_identity(UUID),
  public.vireleo_link_preprovisioned_user(UUID, TEXT, BOOLEAN),
  public.vireleo_record_user_login(UUID),
  public.vireleo_append_auth_audit_log(TEXT, UUID, TEXT, UUID, TEXT, TEXT, TEXT, TEXT, INET),
  public.vireleo_bootstrap_allowed(),
  public.vireleo_get_my_supervisor()
TO vireleo_app;

COMMIT;
