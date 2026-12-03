-- ============================================================================
-- VIRELEO Internship Management Portal — Phase 1 Initial PostgreSQL Schema
-- Target Platform: PostgreSQL 15+ on Supabase
-- Access Model: Node.js (`pg`) backend service ONLY (no direct browser DB access)
-- Note: Safe, dependency-ordered DDL for manual review before execution.
--       Do NOT run destructive drops; intended for clean database initialization.
-- ============================================================================

BEGIN;

-- Required extension for UUID generation (enabled by default in Supabase)
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ============================================================================
-- 0. SHARED UTILITY, IMMUTABILITY & ROLE CONTEXT HELPERS
-- ============================================================================

-- Non-superuser, non-BYPASSRLS runtime role for Express `pg` connections so RLS
-- policies are strictly enforced on every backend transaction.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'vireleo_app') THEN
    CREATE ROLE vireleo_app NOLOGIN NOBYPASSRLS;
  END IF;

  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'postgres') THEN
    GRANT vireleo_app TO postgres;
  END IF;
END
$$;

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.prevent_immutable_log_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'Rows in %.% are append-only and cannot be modified or deleted.',
    TG_TABLE_SCHEMA, TG_TABLE_NAME;
END;
$$;

-- ============================================================================
-- 1. USER ACCOUNTS & ROLE SEPARATION
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  -- Optional link to Supabase auth.users when authentication is integrated in a later phase
  auth_user_id UUID UNIQUE,
  email TEXT NOT NULL,
  password_hash TEXT,
  role TEXT NOT NULL CHECK (role IN ('intern', 'admin')),
  full_name TEXT NOT NULL,
  avatar_url TEXT,
  account_status TEXT NOT NULL DEFAULT 'Active' CHECK (account_status IN ('Active', 'Deactivated')),
  last_login_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  -- Composite key used by intern_profiles and admin_profiles to enforce role isolation at DB level
  CONSTRAINT uq_users_id_role UNIQUE (id, role),
  CONSTRAINT chk_users_email_nonblank CHECK (BTRIM(email) <> '')
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_users_email_lower ON public.users (LOWER(BTRIM(email)));
CREATE INDEX IF NOT EXISTS idx_users_role_status ON public.users (role, account_status);

CREATE TRIGGER trg_users_updated_at
  BEFORE UPDATE ON public.users
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 2. DEPARTMENTS, COHORTS, HOLIDAYS & PORTAL SETTINGS
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.departments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL UNIQUE,
  description TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_departments_updated_at
  BEFORE UPDATE ON public.departments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.cohorts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_code TEXT NOT NULL UNIQUE,
  cohort_name TEXT NOT NULL,
  department_id UUID REFERENCES public.departments(id) ON DELETE RESTRICT,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  total_weeks SMALLINT NOT NULL DEFAULT 12 CHECK (total_weeks BETWEEN 1 AND 52),
  current_week SMALLINT NOT NULL DEFAULT 1 CHECK (current_week >= 1 AND current_week <= total_weeks),
  core_start TIME NOT NULL DEFAULT '09:00:00',
  core_end TIME NOT NULL DEFAULT '17:00:00',
  late_threshold_mins SMALLINT NOT NULL DEFAULT 15 CHECK (late_threshold_mins >= 0),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_cohorts_date_range CHECK (end_date >= start_date)
);

CREATE INDEX IF NOT EXISTS idx_cohorts_department ON public.cohorts (department_id);

CREATE TRIGGER trg_cohorts_updated_at
  BEFORE UPDATE ON public.cohorts
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.organization_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  is_singleton BOOLEAN NOT NULL DEFAULT TRUE UNIQUE CHECK (is_singleton = TRUE),
  org_name TEXT NOT NULL,
  org_domain TEXT NOT NULL,
  org_timezone TEXT NOT NULL DEFAULT 'America/Los_Angeles',
  late_threshold_mins SMALLINT NOT NULL DEFAULT 15 CHECK (late_threshold_mins >= 0),
  core_start TIME NOT NULL DEFAULT '09:00:00',
  core_end TIME NOT NULL DEFAULT '17:00:00',
  notify_late BOOLEAN NOT NULL DEFAULT TRUE,
  notify_trial_due BOOLEAN NOT NULL DEFAULT TRUE,
  notify_daily_digest BOOLEAN NOT NULL DEFAULT FALSE,
  offer_template_title TEXT NOT NULL,
  cert_template_title TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_organization_settings_updated_at
  BEFORE UPDATE ON public.organization_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.cohort_holidays (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cohort_id UUID REFERENCES public.cohorts(id) ON DELETE CASCADE,
  holiday_date DATE NOT NULL,
  label TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Separate unique indexes handle global studio holidays (cohort_id IS NULL) and cohort-specific holidays
CREATE UNIQUE INDEX IF NOT EXISTS uq_cohort_holidays_global_date
  ON public.cohort_holidays (holiday_date) WHERE cohort_id IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_cohort_holidays_cohort_date
  ON public.cohort_holidays (cohort_id, holiday_date) WHERE cohort_id IS NOT NULL;

-- ============================================================================
-- 3. ADMIN PROFILES
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.admin_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE,
  role TEXT NOT NULL DEFAULT 'admin' CHECK (role = 'admin'),
  admin_code TEXT UNIQUE,
  title TEXT NOT NULL DEFAULT 'Program Administrator',
  department_id UUID REFERENCES public.departments(id) ON DELETE SET NULL,
  can_approve_trials BOOLEAN NOT NULL DEFAULT TRUE,
  can_issue_documents BOOLEAN NOT NULL DEFAULT TRUE,
  can_manage_admins BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT fk_admin_profiles_user_role
    FOREIGN KEY (user_id, role) REFERENCES public.users(id, role) ON DELETE CASCADE
);

CREATE TRIGGER trg_admin_profiles_updated_at
  BEFORE UPDATE ON public.admin_profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 4. INTERN PROFILES
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.intern_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE,
  role TEXT NOT NULL DEFAULT 'intern' CHECK (role = 'intern'),
  intern_code TEXT NOT NULL UNIQUE,
  department_id UUID NOT NULL REFERENCES public.departments(id) ON DELETE RESTRICT,
  cohort_id UUID NOT NULL REFERENCES public.cohorts(id) ON DELETE RESTRICT,
  supervisor_admin_id UUID REFERENCES public.admin_profiles(id) ON DELETE SET NULL,
  role_title TEXT NOT NULL DEFAULT 'Software Engineering Intern',
  phone TEXT,
  university TEXT,
  location TEXT,
  work_mode TEXT NOT NULL DEFAULT 'On-Site' CHECK (work_mode IN ('On-Site', 'Remote', 'Hybrid')),
  work_mode_label TEXT,
  github_url TEXT,
  linkedin_url TEXT,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  internship_status TEXT NOT NULL DEFAULT 'In Trial'
    CHECK (internship_status IN ('Onboarding', 'In Trial', 'Active', 'Completed')),
  trial_status TEXT NOT NULL DEFAULT 'Pending Review'
    CHECK (trial_status IN ('Pending Review', 'Approved', 'Not Approved')),
  account_status TEXT NOT NULL DEFAULT 'Active'
    CHECK (account_status IN ('Active', 'Deactivated')),
  attendance_rate_cached NUMERIC(5,2) NOT NULL DEFAULT 0.00 CHECK (attendance_rate_cached BETWEEN 0 AND 100),
  overall_score_cached NUMERIC(5,2) NOT NULL DEFAULT 0.00 CHECK (overall_score_cached BETWEEN 0 AND 100),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT fk_intern_profiles_user_role
    FOREIGN KEY (user_id, role) REFERENCES public.users(id, role) ON DELETE CASCADE,
  CONSTRAINT chk_intern_dates CHECK (end_date >= start_date)
);

CREATE INDEX IF NOT EXISTS idx_intern_profiles_cohort ON public.intern_profiles (cohort_id);
CREATE INDEX IF NOT EXISTS idx_intern_profiles_department ON public.intern_profiles (department_id);
CREATE INDEX IF NOT EXISTS idx_intern_profiles_supervisor ON public.intern_profiles (supervisor_admin_id);
CREATE INDEX IF NOT EXISTS idx_intern_profiles_status ON public.intern_profiles (internship_status, trial_status);

CREATE TRIGGER trg_intern_profiles_updated_at
  BEFORE UPDATE ON public.intern_profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Keep users.account_status and intern_profiles.account_status synchronized
CREATE OR REPLACE FUNCTION public.sync_account_status_between_user_and_intern()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF pg_trigger_depth() > 1 THEN
    RETURN NEW;
  END IF;

  IF TG_TABLE_NAME = 'users' AND NEW.role = 'intern' AND NEW.account_status IS DISTINCT FROM OLD.account_status THEN
    UPDATE public.intern_profiles
      SET account_status = NEW.account_status
      WHERE user_id = NEW.id AND account_status IS DISTINCT FROM NEW.account_status;
  ELSIF TG_TABLE_NAME = 'intern_profiles' THEN
    IF TG_OP = 'INSERT' THEN
      SELECT account_status INTO NEW.account_status
        FROM public.users
        WHERE id = NEW.user_id;
    ELSIF NEW.account_status IS DISTINCT FROM OLD.account_status THEN
      UPDATE public.users
        SET account_status = NEW.account_status
        WHERE id = NEW.user_id AND account_status IS DISTINCT FROM NEW.account_status;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_users_sync_intern_status
  AFTER UPDATE OF account_status ON public.users
  FOR EACH ROW EXECUTE FUNCTION public.sync_account_status_between_user_and_intern();

CREATE TRIGGER trg_intern_profiles_sync_user_status
  BEFORE INSERT OR UPDATE OF account_status ON public.intern_profiles
  FOR EACH ROW EXECUTE FUNCTION public.sync_account_status_between_user_and_intern();

-- ============================================================================
-- 5. RLS IDENTITY & ADMIN ROLE HELPER FUNCTIONS (USED BY TRIGGERS & POLICIES)
-- ============================================================================
-- Note:
--   * Express executes queries inside explicit transactions using `vireleo_app`
--     and `SELECT set_config('app.current_user_id', $1, true)`.
--   * Supabase PostgREST callers authenticate via `auth.uid()`.

CREATE OR REPLACE FUNCTION public.vireleo_current_user_id()
RETURNS UUID
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
  v_raw TEXT := NULLIF(BTRIM(current_setting('app.current_user_id', true)), '');
  v_uid UUID;
BEGIN
  IF v_raw IS NOT NULL AND v_raw ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN
    RETURN v_raw::UUID;
  END IF;

  SELECT u.id INTO v_uid
  FROM public.users u
  WHERE u.auth_user_id = auth.uid()
  LIMIT 1;

  RETURN v_uid;
END;
$$;

CREATE OR REPLACE FUNCTION public.vireleo_is_active_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.users u
    JOIN public.admin_profiles ap ON ap.user_id = u.id
    WHERE u.id = public.vireleo_current_user_id()
      AND u.role = 'admin'
      AND u.account_status = 'Active'
  );
$$;

CREATE OR REPLACE FUNCTION public.vireleo_can_manage_admins()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.users u
    JOIN public.admin_profiles ap ON ap.user_id = u.id
    WHERE u.id = public.vireleo_current_user_id()
      AND u.role = 'admin'
      AND u.account_status = 'Active'
      AND ap.can_manage_admins = TRUE
  );
$$;

CREATE OR REPLACE FUNCTION public.vireleo_current_intern_id()
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT ip.id
  FROM public.intern_profiles ip
  JOIN public.users u ON u.id = ip.user_id
  WHERE u.id = public.vireleo_current_user_id()
    AND u.role = 'intern'
    AND u.account_status = 'Active'
    AND ip.account_status = 'Active'
  LIMIT 1;
$$;

-- ============================================================================
-- 6. ATTENDANCE RECORDS (WITH CLOCK TIMESTAMPS & OVERWRITE PROTECTION)
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.attendance_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  intern_id UUID NOT NULL REFERENCES public.intern_profiles(id) ON DELETE CASCADE,
  attendance_date DATE NOT NULL,
  clock_in_at TIMESTAMPTZ,
  clock_out_at TIMESTAMPTZ,
  hours_logged NUMERIC(5,2) NOT NULL DEFAULT 0.00 CHECK (hours_logged >= 0 AND hours_logged <= 24),
  work_mode TEXT NOT NULL CHECK (work_mode IN ('On-Site', 'Remote', 'Leave', 'Holiday', 'Absent')),
  status TEXT NOT NULL CHECK (status IN ('Present', 'Late', 'Absent', 'Leave', 'Holiday')),
  approval_status TEXT NOT NULL DEFAULT 'Pending'
    CHECK (approval_status IN ('Pending', 'Accepted', 'Corrected', 'Rejected')),
  is_locked BOOLEAN NOT NULL DEFAULT FALSE,
  accepted_by_admin_id UUID REFERENCES public.admin_profiles(id) ON DELETE SET NULL,
  accepted_at TIMESTAMPTZ,
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_attendance_intern_date UNIQUE (intern_id, attendance_date),
  CONSTRAINT chk_attendance_clock_order CHECK (
    clock_out_at IS NULL OR clock_in_at IS NULL OR clock_out_at >= clock_in_at
  ),
  CONSTRAINT chk_attendance_acceptance_meta CHECK (
    approval_status NOT IN ('Accepted', 'Corrected')
    OR (accepted_by_admin_id IS NOT NULL AND accepted_at IS NOT NULL)
  )
);

CREATE INDEX IF NOT EXISTS idx_attendance_date_status ON public.attendance_records (attendance_date, status);
CREATE INDEX IF NOT EXISTS idx_attendance_intern_date ON public.attendance_records (intern_id, attendance_date DESC);

-- Prevent silent overwrites or deletions once an attendance record is Accepted, Corrected, or locked.
-- Corrections require an active Admin setting transaction-local `vireleo.allow_attendance_correction = 'on'`.
CREATE OR REPLACE FUNCTION public.enforce_accepted_attendance_immutability()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_allow_correction TEXT := current_setting('vireleo.allow_attendance_correction', true);
  v_current_uid UUID := public.vireleo_current_user_id();
  v_is_admin BOOLEAN := public.vireleo_is_active_admin();
BEGIN
  IF TG_OP = 'DELETE' THEN
    IF OLD.approval_status IN ('Accepted', 'Corrected') OR OLD.is_locked = TRUE THEN
      IF NOT (COALESCE(v_allow_correction, '') = 'on' AND (v_is_admin OR v_current_uid IS NULL)) THEN
        RAISE EXCEPTION 'Accepted or locked attendance records cannot be deleted.';
      END IF;
    END IF;
    RETURN OLD;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    -- Prevent interns from altering ownership or date during clock-out updates
    IF v_current_uid IS NOT NULL AND NOT v_is_admin THEN
      IF NEW.intern_id IS DISTINCT FROM OLD.intern_id
         OR NEW.attendance_date IS DISTINCT FROM OLD.attendance_date THEN
        RAISE EXCEPTION 'Interns cannot modify attendance intern ownership or date.';
      END IF;
    END IF;

    IF OLD.approval_status IN ('Accepted', 'Corrected') OR OLD.is_locked = TRUE THEN
      IF NOT (COALESCE(v_allow_correction, '') = 'on' AND (v_is_admin OR v_current_uid IS NULL)) THEN
        RAISE EXCEPTION 'Accepted or locked attendance records are immutable and require an authorized Admin correction.';
      END IF;
    END IF;
  END IF;

  IF NEW.approval_status IN ('Accepted', 'Corrected') THEN
    NEW.is_locked := TRUE;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_attendance_immutability
  BEFORE INSERT OR UPDATE OR DELETE ON public.attendance_records
  FOR EACH ROW EXECUTE FUNCTION public.enforce_accepted_attendance_immutability();

CREATE TRIGGER trg_attendance_records_updated_at
  BEFORE UPDATE ON public.attendance_records
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 7. LEAVE & ATTENDANCE CORRECTION REQUESTS
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.attendance_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  intern_id UUID NOT NULL REFERENCES public.intern_profiles(id) ON DELETE CASCADE,
  attendance_record_id UUID REFERENCES public.attendance_records(id) ON DELETE SET NULL,
  request_type TEXT NOT NULL CHECK (request_type IN ('Leave', 'Correction')),
  leave_type TEXT CHECK (leave_type IN ('Academic Exam', 'Medical', 'Personal')),
  target_date DATE NOT NULL,
  end_date DATE,
  requested_clock_in TIMESTAMPTZ,
  requested_clock_out TIMESTAMPTZ,
  detail TEXT,
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Approved', 'Rejected')),
  reviewed_by_admin_id UUID REFERENCES public.admin_profiles(id) ON DELETE SET NULL,
  admin_reason TEXT,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_attendance_req_leave_fields CHECK (
    (request_type = 'Leave' AND leave_type IS NOT NULL AND (end_date IS NULL OR end_date >= target_date))
    OR
    (request_type = 'Correction' AND requested_clock_in IS NOT NULL AND requested_clock_out IS NOT NULL AND requested_clock_out >= requested_clock_in)
  ),
  CONSTRAINT chk_attendance_req_decision_meta CHECK (
    status = 'Pending' OR (reviewed_by_admin_id IS NOT NULL AND reviewed_at IS NOT NULL)
  )
);

CREATE INDEX IF NOT EXISTS idx_attendance_requests_intern ON public.attendance_requests (intern_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_attendance_requests_status ON public.attendance_requests (status, target_date);

CREATE TRIGGER trg_attendance_requests_updated_at
  BEFORE UPDATE ON public.attendance_requests
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 8. DAILY REPORTS & DAILY REPORT REVISION HISTORY (IMMUTABLE SNAPSHOTS)
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.daily_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_code TEXT UNIQUE,
  intern_id UUID NOT NULL REFERENCES public.intern_profiles(id) ON DELETE CASCADE,
  report_date DATE NOT NULL,
  week_number SMALLINT NOT NULL CHECK (week_number >= 1),
  current_version_number INTEGER NOT NULL DEFAULT 1 CHECK (current_version_number >= 1),
  version_label TEXT NOT NULL DEFAULT 'v1.0',
  title TEXT NOT NULL,
  assigned_task TEXT NOT NULL,
  summary TEXT NOT NULL,
  work_in_progress TEXT,
  skills_learned TEXT[] NOT NULL DEFAULT '{}',
  deliverables TEXT[] NOT NULL DEFAULT '{}',
  blockers TEXT,
  next_steps TEXT,
  github_url TEXT,
  live_url TEXT,
  evidence_note TEXT,
  additional_notes TEXT,
  review_status TEXT NOT NULL DEFAULT 'Draft'
    CHECK (review_status IN ('Draft', 'Submitted', 'In Review', 'Needs Revision', 'Accepted', 'Rejected')),
  submitted_at TIMESTAMPTZ,
  reviewed_by_admin_id UUID REFERENCES public.admin_profiles(id) ON DELETE SET NULL,
  reviewer_feedback TEXT,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_daily_reports_intern_date UNIQUE (intern_id, report_date)
);

CREATE INDEX IF NOT EXISTS idx_daily_reports_status ON public.daily_reports (review_status, report_date DESC);
CREATE INDEX IF NOT EXISTS idx_daily_reports_intern_week ON public.daily_reports (intern_id, week_number);

CREATE OR REPLACE FUNCTION public.protect_daily_report_intern_update()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF public.vireleo_current_user_id() IS NOT NULL AND NOT public.vireleo_is_active_admin() THEN
    IF NEW.intern_id IS DISTINCT FROM OLD.intern_id
       OR NEW.report_date IS DISTINCT FROM OLD.report_date
       OR NEW.reviewed_by_admin_id IS DISTINCT FROM OLD.reviewed_by_admin_id
       OR NEW.reviewed_at IS DISTINCT FROM OLD.reviewed_at
       OR NEW.reviewer_feedback IS DISTINCT FROM OLD.reviewer_feedback THEN
      RAISE EXCEPTION 'Interns cannot modify report date, ownership, or reviewer metadata.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_daily_reports_protect_intern_update
  BEFORE UPDATE ON public.daily_reports
  FOR EACH ROW EXECUTE FUNCTION public.protect_daily_report_intern_update();

CREATE TRIGGER trg_daily_reports_updated_at
  BEFORE UPDATE ON public.daily_reports
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.daily_report_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  daily_report_id UUID NOT NULL REFERENCES public.daily_reports(id) ON DELETE CASCADE,
  version_number INTEGER NOT NULL CHECK (version_number >= 1),
  version_label TEXT NOT NULL,
  title TEXT NOT NULL,
  assigned_task TEXT NOT NULL,
  summary TEXT NOT NULL,
  work_in_progress TEXT,
  skills_learned TEXT[] NOT NULL DEFAULT '{}',
  deliverables TEXT[] NOT NULL DEFAULT '{}',
  blockers TEXT,
  next_steps TEXT,
  github_url TEXT,
  live_url TEXT,
  evidence_note TEXT,
  review_status TEXT NOT NULL
    CHECK (review_status IN ('Draft', 'Submitted', 'In Review', 'Needs Revision', 'Accepted', 'Rejected')),
  reviewed_by_admin_id UUID REFERENCES public.admin_profiles(id) ON DELETE SET NULL,
  reviewer_feedback TEXT,
  submitted_at TIMESTAMPTZ,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_daily_report_versions_num UNIQUE (daily_report_id, version_number)
);

CREATE INDEX IF NOT EXISTS idx_daily_report_versions_report ON public.daily_report_versions (daily_report_id, version_number DESC);

CREATE TRIGGER trg_daily_report_versions_immutable
  BEFORE UPDATE OR DELETE ON public.daily_report_versions
  FOR EACH ROW EXECUTE FUNCTION public.prevent_immutable_log_mutation();

-- ============================================================================
-- 9. WEEKLY TASK PACKS, WEEKLY TASKS & TASK ASSIGNMENTS
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.weekly_task_packs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pack_code TEXT UNIQUE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  -- NULL department_id indicates All Departments
  department_id UUID REFERENCES public.departments(id) ON DELETE SET NULL,
  cohort_id UUID REFERENCES public.cohorts(id) ON DELETE SET NULL,
  week_number SMALLINT NOT NULL CHECK (week_number >= 1),
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  require_github BOOLEAN NOT NULL DEFAULT TRUE,
  require_live_url BOOLEAN NOT NULL DEFAULT TRUE,
  require_friday_demo BOOLEAN NOT NULL DEFAULT TRUE,
  require_linkedin BOOLEAN NOT NULL DEFAULT FALSE,
  rubric TEXT,
  is_published BOOLEAN NOT NULL DEFAULT FALSE,
  published_label TEXT,
  created_by_admin_id UUID REFERENCES public.admin_profiles(id) ON DELETE SET NULL,
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_pack_date_range CHECK (end_date >= start_date)
);

CREATE INDEX IF NOT EXISTS idx_weekly_task_packs_scope ON public.weekly_task_packs (cohort_id, department_id, week_number);

CREATE TRIGGER trg_weekly_task_packs_updated_at
  BEFORE UPDATE ON public.weekly_task_packs
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.weekly_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pack_id UUID NOT NULL REFERENCES public.weekly_task_packs(id) ON DELETE CASCADE,
  day_of_week TEXT NOT NULL CHECK (day_of_week IN ('Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday')),
  title TEXT NOT NULL,
  track TEXT,
  description TEXT,
  due_date DATE NOT NULL,
  deadline_time TIME NOT NULL DEFAULT '18:00:00',
  requirement_level TEXT NOT NULL CHECK (requirement_level IN ('Mandatory', 'Optional')),
  is_mandatory BOOLEAN GENERATED ALWAYS AS (requirement_level = 'Mandatory') STORED,
  priority TEXT NOT NULL DEFAULT 'Medium' CHECK (priority IN ('High', 'Medium', 'Low')),
  estimated_hours NUMERIC(4,1) NOT NULL DEFAULT 6.0 CHECK (estimated_hours >= 0),
  is_friday_demo_task BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order SMALLINT NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_weekly_tasks_id_pack UNIQUE (id, pack_id)
);

CREATE INDEX IF NOT EXISTS idx_weekly_tasks_pack_mandatory ON public.weekly_tasks (pack_id, is_mandatory, day_of_week);

CREATE TRIGGER trg_weekly_tasks_updated_at
  BEFORE UPDATE ON public.weekly_tasks
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Selected interns assigned to a weekly task pack
CREATE TABLE IF NOT EXISTS public.weekly_pack_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pack_id UUID NOT NULL REFERENCES public.weekly_task_packs(id) ON DELETE CASCADE,
  intern_id UUID NOT NULL REFERENCES public.intern_profiles(id) ON DELETE CASCADE,
  assigned_by_admin_id UUID REFERENCES public.admin_profiles(id) ON DELETE SET NULL,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_weekly_pack_assignment UNIQUE (pack_id, intern_id),
  CONSTRAINT uq_weekly_pack_assignment_composite UNIQUE (id, pack_id, intern_id)
);

CREATE INDEX IF NOT EXISTS idx_weekly_pack_assignments_intern ON public.weekly_pack_assignments (intern_id);

-- Individual task completion & evidence links per assigned intern (cross-pack validated)
CREATE TABLE IF NOT EXISTS public.weekly_task_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  weekly_task_id UUID NOT NULL,
  pack_id UUID NOT NULL,
  intern_id UUID NOT NULL REFERENCES public.intern_profiles(id) ON DELETE CASCADE,
  pack_assignment_id UUID NOT NULL,
  intern_marked_complete BOOLEAN NOT NULL DEFAULT FALSE,
  completed_at TIMESTAMPTZ,
  task_status TEXT NOT NULL DEFAULT 'Scheduled'
    CHECK (task_status IN ('Scheduled', 'In Progress', 'In Review', 'Completed')),
  reviewer_status TEXT NOT NULL DEFAULT 'Not Submitted'
    CHECK (reviewer_status IN ('Not Submitted', 'Pending Review', 'Accepted', 'Needs Revision', 'Rejected')),
  github_url TEXT,
  live_url TEXT,
  video_url TEXT,
  linkedin_proof_url TEXT,
  reviewed_by_admin_id UUID REFERENCES public.admin_profiles(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  reviewer_comment TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_weekly_task_assignment UNIQUE (weekly_task_id, intern_id),
  CONSTRAINT fk_wta_task_pack
    FOREIGN KEY (weekly_task_id, pack_id) REFERENCES public.weekly_tasks(id, pack_id) ON DELETE CASCADE,
  CONSTRAINT fk_wta_pack_assignment
    FOREIGN KEY (pack_assignment_id, pack_id, intern_id) REFERENCES public.weekly_pack_assignments(id, pack_id, intern_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_weekly_task_assignments_intern ON public.weekly_task_assignments (intern_id, reviewer_status);
CREATE INDEX IF NOT EXISTS idx_weekly_task_assignments_pack_intern ON public.weekly_task_assignments (pack_id, intern_id);

CREATE OR REPLACE FUNCTION public.protect_task_assignment_intern_update()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF public.vireleo_current_user_id() IS NOT NULL AND NOT public.vireleo_is_active_admin() THEN
    IF NEW.weekly_task_id IS DISTINCT FROM OLD.weekly_task_id
       OR NEW.pack_id IS DISTINCT FROM OLD.pack_id
       OR NEW.intern_id IS DISTINCT FROM OLD.intern_id
       OR NEW.pack_assignment_id IS DISTINCT FROM OLD.pack_assignment_id
       OR NEW.reviewed_by_admin_id IS DISTINCT FROM OLD.reviewed_by_admin_id
       OR NEW.reviewed_at IS DISTINCT FROM OLD.reviewed_at
       OR NEW.reviewer_comment IS DISTINCT FROM OLD.reviewer_comment THEN
      RAISE EXCEPTION 'Interns cannot modify task linkage or reviewer fields.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_weekly_task_assignments_protect_intern
  BEFORE UPDATE ON public.weekly_task_assignments
  FOR EACH ROW EXECUTE FUNCTION public.protect_task_assignment_intern_update();

CREATE TRIGGER trg_weekly_task_assignments_updated_at
  BEFORE UPDATE ON public.weekly_task_assignments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 10. WEEKLY SUBMISSIONS & ANTI-DOUBLE-COUNTING COMPLETED WEEKS LEDGER
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.weekly_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pack_id UUID NOT NULL REFERENCES public.weekly_task_packs(id) ON DELETE RESTRICT,
  intern_id UUID NOT NULL REFERENCES public.intern_profiles(id) ON DELETE CASCADE,
  week_number SMALLINT NOT NULL CHECK (week_number >= 1),
  current_version_number INTEGER NOT NULL DEFAULT 1 CHECK (current_version_number >= 1),
  version_label TEXT NOT NULL DEFAULT 'v1.0',
  github_url TEXT,
  live_url TEXT,
  friday_video_url TEXT,
  linkedin_proof_url TEXT,
  all_mandatory_tasks_accepted BOOLEAN NOT NULL DEFAULT FALSE,
  friday_demo_accepted BOOLEAN NOT NULL DEFAULT FALSE,
  status TEXT NOT NULL DEFAULT 'Pending Review'
    CHECK (status IN ('Pending Review', 'Needs Revision', 'Accepted', 'Rejected')),
  score NUMERIC(5,2) CHECK (score IS NULL OR (score >= 0 AND score <= 100)),
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  reviewed_by_admin_id UUID REFERENCES public.admin_profiles(id) ON DELETE SET NULL,
  reviewer_feedback TEXT,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_weekly_submissions_intern_pack UNIQUE (intern_id, pack_id),
  CONSTRAINT chk_weekly_submission_acceptance_gate CHECK (
    status <> 'Accepted'
    OR (
      all_mandatory_tasks_accepted = TRUE
      AND reviewed_by_admin_id IS NOT NULL
      AND reviewed_at IS NOT NULL
    )
  )
);

CREATE INDEX IF NOT EXISTS idx_weekly_submissions_status ON public.weekly_submissions (status, week_number);

-- Enforce pack assignment, week consistency, mandatory task acceptance, and Friday demo gate
CREATE OR REPLACE FUNCTION public.enforce_weekly_submission_completion_rules()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_pack_week SMALLINT;
  v_require_github BOOLEAN;
  v_require_live BOOLEAN;
  v_require_friday_demo BOOLEAN;
  v_require_linkedin BOOLEAN;
  v_unaccepted_mandatory_count INTEGER;
  v_has_friday_demo_task BOOLEAN;
  v_unaccepted_friday_demo_count INTEGER;
BEGIN
  -- Ensure intern is assigned to this pack and week_number matches the pack
  IF NOT EXISTS (
    SELECT 1
    FROM public.weekly_pack_assignments wpa
    WHERE wpa.pack_id = NEW.pack_id AND wpa.intern_id = NEW.intern_id
  ) THEN
    RAISE EXCEPTION 'Intern must be assigned to the weekly task pack before submitting.';
  END IF;

  SELECT week_number, require_github, require_live_url, require_friday_demo, require_linkedin
    INTO v_pack_week, v_require_github, v_require_live, v_require_friday_demo, v_require_linkedin
    FROM public.weekly_task_packs
    WHERE id = NEW.pack_id;

  IF v_pack_week IS NULL THEN
    RAISE EXCEPTION 'Referenced weekly task pack does not exist.';
  END IF;

  IF NEW.week_number <> v_pack_week THEN
    RAISE EXCEPTION 'Weekly submission week_number (%) must match task pack week (%).', NEW.week_number, v_pack_week;
  END IF;

  -- Prevent interns from altering linkage or review metadata on update/resubmission
  IF TG_OP = 'UPDATE' AND public.vireleo_current_user_id() IS NOT NULL AND NOT public.vireleo_is_active_admin() THEN
    IF NEW.pack_id IS DISTINCT FROM OLD.pack_id
       OR NEW.intern_id IS DISTINCT FROM OLD.intern_id
       OR NEW.week_number IS DISTINCT FROM OLD.week_number
       OR NEW.reviewed_by_admin_id IS DISTINCT FROM OLD.reviewed_by_admin_id
       OR NEW.reviewed_at IS DISTINCT FROM OLD.reviewed_at
       OR NEW.reviewer_feedback IS DISTINCT FROM OLD.reviewer_feedback THEN
      RAISE EXCEPTION 'Interns cannot modify weekly submission linkage or reviewer metadata.';
    END IF;
    NEW.all_mandatory_tasks_accepted := FALSE;
    NEW.friday_demo_accepted := FALSE;
    NEW.score := NULL;
  END IF;

  IF NEW.status = 'Accepted' THEN
    -- Verify every mandatory task in this pack has been accepted for this intern
    SELECT COUNT(*) INTO v_unaccepted_mandatory_count
      FROM public.weekly_tasks wt
      LEFT JOIN public.weekly_task_assignments wta
        ON wta.weekly_task_id = wt.id AND wta.intern_id = NEW.intern_id
      WHERE wt.pack_id = NEW.pack_id
        AND wt.is_mandatory = TRUE
        AND COALESCE(wta.reviewer_status, 'Not Submitted') <> 'Accepted';

    IF v_unaccepted_mandatory_count > 0 OR COALESCE(NEW.all_mandatory_tasks_accepted, FALSE) = FALSE THEN
      RAISE EXCEPTION 'Cannot accept weekly submission before all mandatory tasks are reviewed and accepted.';
    END IF;

    IF v_require_github AND NULLIF(BTRIM(COALESCE(NEW.github_url, '')), '') IS NULL THEN
      RAISE EXCEPTION 'Cannot accept weekly submission: GitHub URL is required by the task pack.';
    END IF;

    IF v_require_live AND NULLIF(BTRIM(COALESCE(NEW.live_url, '')), '') IS NULL THEN
      RAISE EXCEPTION 'Cannot accept weekly submission: Live URL is required by the task pack.';
    END IF;

    IF v_require_friday_demo THEN
      SELECT EXISTS (
        SELECT 1 FROM public.weekly_tasks wt
        WHERE wt.pack_id = NEW.pack_id AND wt.is_friday_demo_task = TRUE
      ) INTO v_has_friday_demo_task;

      IF v_has_friday_demo_task THEN
        SELECT COUNT(*) INTO v_unaccepted_friday_demo_count
          FROM public.weekly_tasks wt
          LEFT JOIN public.weekly_task_assignments wta
            ON wta.weekly_task_id = wt.id AND wta.intern_id = NEW.intern_id
          WHERE wt.pack_id = NEW.pack_id
            AND wt.is_friday_demo_task = TRUE
            AND COALESCE(wta.reviewer_status, 'Not Submitted') <> 'Accepted';

        IF v_unaccepted_friday_demo_count > 0 THEN
          RAISE EXCEPTION 'Cannot accept weekly submission before the assigned Friday demo task is accepted.';
        END IF;
      END IF;

      IF COALESCE(NEW.friday_demo_accepted, FALSE) = FALSE
         OR NULLIF(BTRIM(COALESCE(NEW.friday_video_url, '')), '') IS NULL THEN
        RAISE EXCEPTION 'Cannot accept weekly submission: required Friday demo must be submitted and accepted.';
      END IF;
    END IF;

    IF v_require_linkedin AND NULLIF(BTRIM(COALESCE(NEW.linkedin_proof_url, '')), '') IS NULL THEN
      RAISE EXCEPTION 'Cannot accept weekly submission: LinkedIn proof URL is required by the task pack.';
    END IF;

    NEW.all_mandatory_tasks_accepted := TRUE;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_weekly_submissions_acceptance_gate
  BEFORE INSERT OR UPDATE ON public.weekly_submissions
  FOR EACH ROW EXECUTE FUNCTION public.enforce_weekly_submission_completion_rules();

CREATE TRIGGER trg_weekly_submissions_updated_at
  BEFORE UPDATE ON public.weekly_submissions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Ledger guaranteeing each internship week can be counted at most once per intern & cohort
CREATE TABLE IF NOT EXISTS public.intern_completed_weeks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  intern_id UUID NOT NULL REFERENCES public.intern_profiles(id) ON DELETE CASCADE,
  cohort_id UUID NOT NULL REFERENCES public.cohorts(id) ON DELETE RESTRICT,
  week_number SMALLINT NOT NULL CHECK (week_number >= 1),
  weekly_submission_id UUID NOT NULL UNIQUE REFERENCES public.weekly_submissions(id) ON DELETE RESTRICT,
  friday_demo_accepted BOOLEAN NOT NULL,
  approved_by_admin_id UUID NOT NULL REFERENCES public.admin_profiles(id) ON DELETE RESTRICT,
  counted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_intern_completed_week_once UNIQUE (intern_id, cohort_id, week_number)
);

CREATE OR REPLACE FUNCTION public.enforce_completed_week_integrity()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_sub_status TEXT;
  v_sub_intern_id UUID;
  v_sub_week SMALLINT;
  v_sub_friday_accepted BOOLEAN;
  v_require_friday BOOLEAN;
  v_intern_cohort_id UUID;
  v_is_active_admin BOOLEAN;
BEGIN
  SELECT ws.status, ws.intern_id, ws.week_number, ws.friday_demo_accepted, p.require_friday_demo
    INTO v_sub_status, v_sub_intern_id, v_sub_week, v_sub_friday_accepted, v_require_friday
    FROM public.weekly_submissions ws
    JOIN public.weekly_task_packs p ON p.id = ws.pack_id
    WHERE ws.id = NEW.weekly_submission_id;

  IF v_sub_status IS DISTINCT FROM 'Accepted' THEN
    RAISE EXCEPTION 'Only Accepted weekly submissions can be recorded as completed weeks.';
  END IF;

  IF v_sub_intern_id IS DISTINCT FROM NEW.intern_id OR v_sub_week IS DISTINCT FROM NEW.week_number THEN
    RAISE EXCEPTION 'Completed week intern_id and week_number must match the weekly submission.';
  END IF;

  IF v_require_friday AND (COALESCE(v_sub_friday_accepted, FALSE) = FALSE OR COALESCE(NEW.friday_demo_accepted, FALSE) = FALSE) THEN
    RAISE EXCEPTION 'Cannot count completed week when required Friday demo is not accepted.';
  END IF;

  SELECT cohort_id INTO v_intern_cohort_id
    FROM public.intern_profiles
    WHERE id = NEW.intern_id;

  IF v_intern_cohort_id IS DISTINCT FROM NEW.cohort_id THEN
    RAISE EXCEPTION 'Completed week cohort_id must match intern_profiles.cohort_id.';
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.admin_profiles ap
    JOIN public.users u ON u.id = ap.user_id
    WHERE ap.id = NEW.approved_by_admin_id AND u.account_status = 'Active'
  ) INTO v_is_active_admin;

  IF NOT COALESCE(v_is_active_admin, FALSE) THEN
    RAISE EXCEPTION 'Completed week approval must reference an active Admin.';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_intern_completed_weeks_integrity
  BEFORE INSERT OR UPDATE ON public.intern_completed_weeks
  FOR EACH ROW EXECUTE FUNCTION public.enforce_completed_week_integrity();

-- ============================================================================
-- 11. SUBMISSION EVIDENCE VERSIONS & REVIEW DECISIONS (IMMUTABLE)
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.submission_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_type TEXT NOT NULL CHECK (submission_type IN ('Daily Report', 'Weekly Deliverable')),
  daily_report_id UUID REFERENCES public.daily_reports(id) ON DELETE CASCADE,
  weekly_submission_id UUID REFERENCES public.weekly_submissions(id) ON DELETE CASCADE,
  intern_id UUID NOT NULL REFERENCES public.intern_profiles(id) ON DELETE CASCADE,
  version_number INTEGER NOT NULL CHECK (version_number >= 1),
  version_label TEXT NOT NULL,
  title TEXT NOT NULL,
  category TEXT,
  notes TEXT,
  github_url TEXT,
  live_url TEXT,
  friday_video_url TEXT,
  linkedin_proof_url TEXT,
  review_status TEXT NOT NULL
    CHECK (review_status IN ('Under Review', 'Pending Review', 'Needs Revision', 'Accepted', 'Rejected')),
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_submission_version_parent CHECK (
    (submission_type = 'Daily Report' AND daily_report_id IS NOT NULL AND weekly_submission_id IS NULL)
    OR
    (submission_type = 'Weekly Deliverable' AND weekly_submission_id IS NOT NULL AND daily_report_id IS NULL)
  )
);

CREATE INDEX IF NOT EXISTS idx_submission_versions_intern ON public.submission_versions (intern_id, submitted_at DESC);
CREATE INDEX IF NOT EXISTS idx_submission_versions_daily ON public.submission_versions (daily_report_id);
CREATE INDEX IF NOT EXISTS idx_submission_versions_weekly ON public.submission_versions (weekly_submission_id);

CREATE TRIGGER trg_submission_versions_immutable
  BEFORE UPDATE OR DELETE ON public.submission_versions
  FOR EACH ROW EXECUTE FUNCTION public.prevent_immutable_log_mutation();

CREATE TABLE IF NOT EXISTS public.submission_review_decisions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_version_id UUID NOT NULL REFERENCES public.submission_versions(id) ON DELETE CASCADE,
  reviewer_admin_id UUID NOT NULL REFERENCES public.admin_profiles(id) ON DELETE RESTRICT,
  decision_status TEXT NOT NULL CHECK (decision_status IN ('Accepted', 'Needs Revision', 'Rejected')),
  score NUMERIC(5,2) CHECK (score IS NULL OR (score >= 0 AND score <= 100)),
  feedback TEXT NOT NULL,
  decided_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_submission_review_decisions_version ON public.submission_review_decisions (submission_version_id, decided_at DESC);

CREATE TRIGGER trg_submission_review_decisions_immutable
  BEFORE UPDATE OR DELETE ON public.submission_review_decisions
  FOR EACH ROW EXECUTE FUNCTION public.prevent_immutable_log_mutation();

-- ============================================================================
-- 12. TRIAL EVALUATIONS & DECISIONS
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.trial_evaluations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  intern_id UUID NOT NULL REFERENCES public.intern_profiles(id) ON DELETE CASCADE,
  supervisor_admin_id UUID REFERENCES public.admin_profiles(id) ON DELETE SET NULL,
  trial_start_date DATE NOT NULL,
  trial_end_date DATE NOT NULL,
  evaluation_status TEXT NOT NULL DEFAULT 'Awaiting Decision'
    CHECK (evaluation_status IN ('Awaiting Decision', 'Approved', 'Not Approved')),
  attendance_rate_snapshot NUMERIC(5,2) CHECK (attendance_rate_snapshot IS NULL OR (attendance_rate_snapshot BETWEEN 0 AND 100)),
  tasks_completed_count INTEGER NOT NULL DEFAULT 0 CHECK (tasks_completed_count >= 0),
  tasks_total_count INTEGER NOT NULL DEFAULT 0 CHECK (tasks_total_count >= 0),
  reviewer_comments TEXT,
  decided_by_admin_id UUID REFERENCES public.admin_profiles(id) ON DELETE RESTRICT,
  decided_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_trial_evaluations_intern UNIQUE (intern_id),
  CONSTRAINT chk_trial_dates CHECK (trial_end_date >= trial_start_date),
  CONSTRAINT chk_trial_decision_meta CHECK (
    evaluation_status = 'Awaiting Decision'
    OR (decided_by_admin_id IS NOT NULL AND decided_at IS NOT NULL)
  )
);

CREATE INDEX IF NOT EXISTS idx_trial_evaluations_intern ON public.trial_evaluations (intern_id);
CREATE INDEX IF NOT EXISTS idx_trial_evaluations_status ON public.trial_evaluations (evaluation_status, trial_end_date);

CREATE OR REPLACE FUNCTION public.enforce_authorized_trial_decider()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_can_approve BOOLEAN;
BEGIN
  IF NEW.evaluation_status IN ('Approved', 'Not Approved') THEN
    SELECT ap.can_approve_trials INTO v_can_approve
      FROM public.admin_profiles ap
      JOIN public.users u ON u.id = ap.user_id
      WHERE ap.id = NEW.decided_by_admin_id
        AND u.account_status = 'Active';
    IF COALESCE(v_can_approve, FALSE) = FALSE THEN
      RAISE EXCEPTION 'Trial decisions must be recorded by an active Admin with trial approval privileges.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_trial_evaluations_authorized_admin
  BEFORE INSERT OR UPDATE ON public.trial_evaluations
  FOR EACH ROW EXECUTE FUNCTION public.enforce_authorized_trial_decider();

CREATE TRIGGER trg_trial_evaluations_updated_at
  BEFORE UPDATE ON public.trial_evaluations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 13. DOCUMENTS & IMMUTABLE ISSUANCE / REVOCATION HISTORY
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  intern_id UUID NOT NULL REFERENCES public.intern_profiles(id) ON DELETE CASCADE,
  document_type TEXT NOT NULL CHECK (
    document_type IN ('Offer Letter', 'Internship Certificate', 'Onboarding', 'Policy', 'Template', 'Evaluation')
  ),
  category TEXT NOT NULL CHECK (
    category IN ('Offer & Status', 'Certificate', 'Onboarding', 'Policy', 'Template', 'Evaluation')
  ),
  title TEXT NOT NULL,
  file_type TEXT NOT NULL DEFAULT 'PDF',
  file_size_label TEXT,
  storage_path TEXT,
  summary TEXT,
  issuance_status TEXT NOT NULL DEFAULT 'Pending Issue'
    CHECK (issuance_status IN ('Pending Issue', 'Issued', 'Revoked')),
  acknowledgement_status TEXT NOT NULL DEFAULT 'Reference Only'
    CHECK (acknowledgement_status IN ('Acknowledged', 'Reference Only', 'Action Required', 'Pending Completion')),
  trial_evaluation_id UUID REFERENCES public.trial_evaluations(id) ON DELETE RESTRICT,
  trial_approved_snapshot BOOLEAN NOT NULL DEFAULT FALSE,
  final_completion_approved BOOLEAN NOT NULL DEFAULT FALSE,
  issued_by_admin_id UUID REFERENCES public.admin_profiles(id) ON DELETE RESTRICT,
  issue_date DATE,
  issued_at TIMESTAMPTZ,
  revoked_by_admin_id UUID REFERENCES public.admin_profiles(id) ON DELETE RESTRICT,
  revoked_at TIMESTAMPTZ,
  revocation_reason TEXT,
  verification_code TEXT UNIQUE,
  verification_status TEXT NOT NULL DEFAULT 'Not Applicable'
    CHECK (verification_status IN ('Active', 'Suspended', 'Not Applicable')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_document_revocation_meta CHECK (
    issuance_status <> 'Revoked' OR (revoked_by_admin_id IS NOT NULL AND revoked_at IS NOT NULL)
  )
);

CREATE INDEX IF NOT EXISTS idx_documents_intern_type ON public.documents (intern_id, document_type, issuance_status);
CREATE INDEX IF NOT EXISTS idx_documents_verification ON public.documents (verification_code) WHERE verification_code IS NOT NULL;

CREATE OR REPLACE FUNCTION public.enforce_document_issuance_rules()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_can_issue BOOLEAN;
  v_can_revoke BOOLEAN;
  v_intern_status TEXT;
  v_intern_trial_status TEXT;
  v_eval_status TEXT;
BEGIN
  IF TG_OP = 'UPDATE' AND OLD.issuance_status = 'Issued' THEN
    IF NEW.issuance_status = 'Pending Issue' THEN
      RAISE EXCEPTION 'Issued documents cannot revert to Pending Issue; revoke the document instead.';
    END IF;
    IF NEW.intern_id IS DISTINCT FROM OLD.intern_id
       OR NEW.document_type IS DISTINCT FROM OLD.document_type
       OR NEW.issued_by_admin_id IS DISTINCT FROM OLD.issued_by_admin_id
       OR NEW.issued_at IS DISTINCT FROM OLD.issued_at
       OR NEW.trial_evaluation_id IS DISTINCT FROM OLD.trial_evaluation_id THEN
      RAISE EXCEPTION 'Core issuance metadata on an Issued document cannot be altered.';
    END IF;
  END IF;

  IF NEW.issuance_status = 'Revoked' THEN
    SELECT ap.can_issue_documents INTO v_can_revoke
      FROM public.admin_profiles ap
      JOIN public.users u ON u.id = ap.user_id
      WHERE ap.id = NEW.revoked_by_admin_id
        AND u.account_status = 'Active';
    IF COALESCE(v_can_revoke, FALSE) = FALSE THEN
      RAISE EXCEPTION 'Only an active Admin with document issuance privileges can revoke official documents.';
    END IF;
  END IF;

  IF NEW.issuance_status = 'Issued' THEN
    IF NEW.issued_by_admin_id IS NULL OR NEW.issued_at IS NULL THEN
      RAISE EXCEPTION 'Issued documents must record issuing Admin and timestamp.';
    END IF;

    SELECT ap.can_issue_documents INTO v_can_issue
      FROM public.admin_profiles ap
      JOIN public.users u ON u.id = ap.user_id
      WHERE ap.id = NEW.issued_by_admin_id
        AND u.account_status = 'Active';
    IF COALESCE(v_can_issue, FALSE) = FALSE THEN
      RAISE EXCEPTION 'Only an active Admin with document issuance privileges can issue official documents.';
    END IF;

    SELECT internship_status, trial_status
      INTO v_intern_status, v_intern_trial_status
      FROM public.intern_profiles
      WHERE id = NEW.intern_id;

    -- Rule: Offer letters are issued only after verified trial approval
    IF NEW.document_type = 'Offer Letter' THEN
      IF NEW.trial_evaluation_id IS NOT NULL THEN
        SELECT evaluation_status INTO v_eval_status
          FROM public.trial_evaluations
          WHERE id = NEW.trial_evaluation_id AND intern_id = NEW.intern_id;
        IF NOT FOUND THEN
          RAISE EXCEPTION 'Provided trial_evaluation_id does not belong to the target intern.';
        END IF;
      ELSE
        SELECT evaluation_status INTO v_eval_status
          FROM public.trial_evaluations
          WHERE intern_id = NEW.intern_id;
      END IF;

      IF v_eval_status IS DISTINCT FROM 'Approved' OR v_intern_trial_status IS DISTINCT FROM 'Approved' THEN
        RAISE EXCEPTION 'Offer letters can only be issued after trial approval.';
      END IF;

      NEW.trial_approved_snapshot := TRUE;
    END IF;

    -- Rule: Certificates are issued only after final completion and Admin approval
    IF NEW.document_type = 'Internship Certificate' THEN
      IF v_intern_status <> 'Completed' OR COALESCE(NEW.final_completion_approved, FALSE) = FALSE THEN
        RAISE EXCEPTION 'Internship certificates can only be issued after final completion and Admin approval.';
      END IF;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_documents_issuance_rules
  BEFORE INSERT OR UPDATE ON public.documents
  FOR EACH ROW EXECUTE FUNCTION public.enforce_document_issuance_rules();

CREATE TRIGGER trg_documents_updated_at
  BEFORE UPDATE ON public.documents
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.document_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID NOT NULL REFERENCES public.documents(id) ON DELETE CASCADE,
  actor_admin_id UUID REFERENCES public.admin_profiles(id) ON DELETE SET NULL,
  actor_name TEXT NOT NULL,
  previous_status TEXT,
  new_status TEXT NOT NULL CHECK (new_status IN ('Pending Issue', 'Issued', 'Revoked', 'Verification Updated')),
  verification_status TEXT CHECK (verification_status IN ('Active', 'Suspended', 'Not Applicable')),
  note TEXT NOT NULL,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_document_history_doc ON public.document_history (document_id, recorded_at DESC);

CREATE TRIGGER trg_document_history_immutable
  BEFORE UPDATE OR DELETE ON public.document_history
  FOR EACH ROW EXECUTE FUNCTION public.prevent_immutable_log_mutation();

-- ============================================================================
-- 14. NOTIFICATIONS (IMMUTABLE CONTENT FOR INTERNS; ONLY READ STATE MUTABLE)
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  category TEXT NOT NULL CHECK (
    category IN (
      'Task assignments',
      'Report deadlines',
      'Review feedback',
      'Revision requests',
      'Weekly approvals',
      'Announcements',
      'Document availability'
    )
  ),
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  read_at TIMESTAMPTZ,
  target_section TEXT NOT NULL,
  related_entity_type TEXT,
  related_entity_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_recipient_unread
  ON public.notifications (recipient_user_id, is_read, created_at DESC);

CREATE OR REPLACE FUNCTION public.protect_notification_recipient_update()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF public.vireleo_current_user_id() IS NOT NULL AND NOT public.vireleo_is_active_admin() THEN
    IF NEW.recipient_user_id IS DISTINCT FROM OLD.recipient_user_id
       OR NEW.title IS DISTINCT FROM OLD.title
       OR NEW.message IS DISTINCT FROM OLD.message
       OR NEW.category IS DISTINCT FROM OLD.category
       OR NEW.target_section IS DISTINCT FROM OLD.target_section
       OR NEW.related_entity_type IS DISTINCT FROM OLD.related_entity_type
       OR NEW.related_entity_id IS DISTINCT FROM OLD.related_entity_id
       OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
      RAISE EXCEPTION 'Recipients may only update notification read state.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_notifications_protect_recipient_update
  BEFORE UPDATE ON public.notifications
  FOR EACH ROW EXECUTE FUNCTION public.protect_notification_recipient_update();

-- ============================================================================
-- 15. ANNOUNCEMENTS & TARGETING
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.announcements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  audience_type TEXT NOT NULL CHECK (
    audience_type IN ('All Interns', 'Department', 'Batch', 'Selected Interns')
  ),
  department_id UUID REFERENCES public.departments(id) ON DELETE SET NULL,
  cohort_id UUID REFERENCES public.cohorts(id) ON DELETE SET NULL,
  audience_target_label TEXT NOT NULL,
  priority TEXT NOT NULL DEFAULT 'Cohort Update' CHECK (priority IN ('Important', 'Cohort Update')),
  publish_date DATE NOT NULL,
  expiry_date DATE,
  author_admin_id UUID REFERENCES public.admin_profiles(id) ON DELETE SET NULL,
  author_name TEXT NOT NULL,
  author_role TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_announcement_dates CHECK (expiry_date IS NULL OR expiry_date >= publish_date)
);

CREATE INDEX IF NOT EXISTS idx_announcements_publish ON public.announcements (publish_date DESC, audience_type);

CREATE TRIGGER trg_announcements_updated_at
  BEFORE UPDATE ON public.announcements
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.announcement_targets (
  announcement_id UUID NOT NULL REFERENCES public.announcements(id) ON DELETE CASCADE,
  intern_id UUID NOT NULL REFERENCES public.intern_profiles(id) ON DELETE CASCADE,
  PRIMARY KEY (announcement_id, intern_id)
);

-- ============================================================================
-- 16. LEARNING RESOURCES & PROGRESS
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.learning_resources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  category TEXT NOT NULL CHECK (
    category IN ('Tutorials', 'Documentation', 'Coding Guidelines', 'Project Setup Guides')
  ),
  -- NULL department_id indicates All Departments
  department_id UUID REFERENCES public.departments(id) ON DELETE SET NULL,
  track TEXT CHECK (
    track IN ('Frontend Architecture', 'Backend & APIs', 'Engineering Process', 'Career Readiness')
  ),
  format TEXT CHECK (
    format IN ('Interactive Guide', 'Reference Docs', 'Style Standard', 'Setup Walkthrough')
  ),
  duration_label TEXT,
  url TEXT NOT NULL,
  summary TEXT NOT NULL,
  guide_highlights TEXT[] NOT NULL DEFAULT '{}',
  created_by_admin_id UUID REFERENCES public.admin_profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_learning_resources_dept ON public.learning_resources (department_id, category);

CREATE TRIGGER trg_learning_resources_updated_at
  BEFORE UPDATE ON public.learning_resources
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.intern_learning_resource_progress (
  intern_id UUID NOT NULL REFERENCES public.intern_profiles(id) ON DELETE CASCADE,
  resource_id UUID NOT NULL REFERENCES public.learning_resources(id) ON DELETE CASCADE,
  progress_percent SMALLINT NOT NULL DEFAULT 0 CHECK (progress_percent BETWEEN 0 AND 100),
  completed_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (intern_id, resource_id)
);

CREATE TRIGGER trg_resource_progress_updated_at
  BEFORE UPDATE ON public.intern_learning_resource_progress
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 17. PERFORMANCE RECORDS, COMPETENCY SCORES & REVIEWER SUGGESTIONS
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.performance_evaluations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  intern_id UUID NOT NULL REFERENCES public.intern_profiles(id) ON DELETE CASCADE,
  cohort_id UUID NOT NULL REFERENCES public.cohorts(id) ON DELETE RESTRICT,
  week_number SMALLINT NOT NULL CHECK (week_number >= 1),
  attendance_trend NUMERIC(5,2) NOT NULL CHECK (attendance_trend BETWEEN 0 AND 100),
  task_completion NUMERIC(5,2) NOT NULL CHECK (task_completion BETWEEN 0 AND 100),
  punctuality NUMERIC(5,2) NOT NULL CHECK (punctuality BETWEEN 0 AND 100),
  submission_quality NUMERIC(5,2) NOT NULL CHECK (submission_quality BETWEEN 0 AND 100),
  technical_quality NUMERIC(5,2) NOT NULL CHECK (technical_quality BETWEEN 0 AND 100),
  communication NUMERIC(5,2) NOT NULL CHECK (communication BETWEEN 0 AND 100),
  consistency NUMERIC(5,2) NOT NULL CHECK (consistency BETWEEN 0 AND 100),
  overall_score NUMERIC(5,2) NOT NULL CHECK (overall_score BETWEEN 0 AND 100),
  evaluated_by_admin_id UUID REFERENCES public.admin_profiles(id) ON DELETE SET NULL,
  evaluated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_performance_intern_week UNIQUE (intern_id, cohort_id, week_number)
);

CREATE INDEX IF NOT EXISTS idx_performance_eval_intern ON public.performance_evaluations (intern_id, week_number DESC);

CREATE TRIGGER trg_performance_evaluations_updated_at
  BEFORE UPDATE ON public.performance_evaluations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.performance_competency_scores (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  evaluation_id UUID NOT NULL REFERENCES public.performance_evaluations(id) ON DELETE CASCADE,
  competency_key TEXT NOT NULL,
  label TEXT NOT NULL,
  score NUMERIC(5,2) NOT NULL CHECK (score >= 0),
  max_score NUMERIC(5,2) NOT NULL DEFAULT 100 CHECK (max_score > 0),
  delta_label TEXT,
  summary TEXT,
  CONSTRAINT uq_performance_competency UNIQUE (evaluation_id, competency_key),
  CONSTRAINT chk_competency_bounds CHECK (score <= max_score)
);

CREATE TABLE IF NOT EXISTS public.reviewer_suggestions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  intern_id UUID NOT NULL REFERENCES public.intern_profiles(id) ON DELETE CASCADE,
  reviewer_admin_id UUID REFERENCES public.admin_profiles(id) ON DELETE SET NULL,
  reviewer_label TEXT NOT NULL,
  focus_area TEXT NOT NULL,
  feedback TEXT NOT NULL,
  action_suggestion TEXT NOT NULL,
  suggested_date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_reviewer_suggestions_intern ON public.reviewer_suggestions (intern_id, suggested_date DESC);

-- ============================================================================
-- 18. AUDIT LOGS (IMMUTABLE) & INTERN ACTIVITY STREAM
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  action TEXT NOT NULL,
  actor_user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  actor_label TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id UUID,
  related_record TEXT NOT NULL,
  description TEXT NOT NULL,
  previous_value TEXT,
  updated_value TEXT,
  ip_address INET,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON public.audit_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_entity ON public.audit_logs (entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_actor ON public.audit_logs (actor_user_id);

CREATE TRIGGER trg_audit_logs_immutable
  BEFORE UPDATE OR DELETE ON public.audit_logs
  FOR EACH ROW EXECUTE FUNCTION public.prevent_immutable_log_mutation();

CREATE TABLE IF NOT EXISTS public.activity_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  intern_id UUID NOT NULL REFERENCES public.intern_profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  detail TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('Report', 'Task', 'Attendance', 'Review', 'Document')),
  target_section TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_activity_events_intern ON public.activity_events (intern_id, created_at DESC);

-- ============================================================================
-- 19. RUNTIME GRANTS & SUPABASE ROW LEVEL SECURITY (RLS)
-- ============================================================================

-- Grant runtime privileges to `vireleo_app` (Express `pg` role) and restrict helper execution
GRANT USAGE ON SCHEMA public TO vireleo_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO vireleo_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO vireleo_app;

REVOKE ALL ON FUNCTION public.vireleo_current_user_id() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.vireleo_is_active_admin() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.vireleo_can_manage_admins() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.vireleo_current_intern_id() FROM PUBLIC;

GRANT EXECUTE ON FUNCTION
  public.vireleo_current_user_id(),
  public.vireleo_is_active_admin(),
  public.vireleo_can_manage_admins(),
  public.vireleo_current_intern_id()
TO vireleo_app;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    GRANT EXECUTE ON FUNCTION
      public.vireleo_current_user_id(),
      public.vireleo_is_active_admin(),
      public.vireleo_can_manage_admins(),
      public.vireleo_current_intern_id()
    TO authenticated;
  END IF;

  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role') THEN
    GRANT EXECUTE ON FUNCTION
      public.vireleo_current_user_id(),
      public.vireleo_is_active_admin(),
      public.vireleo_can_manage_admins(),
      public.vireleo_current_intern_id()
    TO service_role;
  END IF;
END
$$;

-- Enable & Force RLS across every table (default-deny for unauthenticated/anon callers)
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.users FORCE ROW LEVEL SECURITY;
ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.departments FORCE ROW LEVEL SECURITY;
ALTER TABLE public.cohorts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cohorts FORCE ROW LEVEL SECURITY;
ALTER TABLE public.organization_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_settings FORCE ROW LEVEL SECURITY;
ALTER TABLE public.cohort_holidays ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cohort_holidays FORCE ROW LEVEL SECURITY;
ALTER TABLE public.admin_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_profiles FORCE ROW LEVEL SECURITY;
ALTER TABLE public.intern_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.intern_profiles FORCE ROW LEVEL SECURITY;
ALTER TABLE public.attendance_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance_records FORCE ROW LEVEL SECURITY;
ALTER TABLE public.attendance_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance_requests FORCE ROW LEVEL SECURITY;
ALTER TABLE public.daily_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_reports FORCE ROW LEVEL SECURITY;
ALTER TABLE public.daily_report_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_report_versions FORCE ROW LEVEL SECURITY;
ALTER TABLE public.weekly_task_packs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.weekly_task_packs FORCE ROW LEVEL SECURITY;
ALTER TABLE public.weekly_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.weekly_tasks FORCE ROW LEVEL SECURITY;
ALTER TABLE public.weekly_pack_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.weekly_pack_assignments FORCE ROW LEVEL SECURITY;
ALTER TABLE public.weekly_task_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.weekly_task_assignments FORCE ROW LEVEL SECURITY;
ALTER TABLE public.weekly_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.weekly_submissions FORCE ROW LEVEL SECURITY;
ALTER TABLE public.intern_completed_weeks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.intern_completed_weeks FORCE ROW LEVEL SECURITY;
ALTER TABLE public.submission_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.submission_versions FORCE ROW LEVEL SECURITY;
ALTER TABLE public.submission_review_decisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.submission_review_decisions FORCE ROW LEVEL SECURITY;
ALTER TABLE public.trial_evaluations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trial_evaluations FORCE ROW LEVEL SECURITY;
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.documents FORCE ROW LEVEL SECURITY;
ALTER TABLE public.document_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.document_history FORCE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications FORCE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements FORCE ROW LEVEL SECURITY;
ALTER TABLE public.announcement_targets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcement_targets FORCE ROW LEVEL SECURITY;
ALTER TABLE public.learning_resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_resources FORCE ROW LEVEL SECURITY;
ALTER TABLE public.intern_learning_resource_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.intern_learning_resource_progress FORCE ROW LEVEL SECURITY;
ALTER TABLE public.performance_evaluations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.performance_evaluations FORCE ROW LEVEL SECURITY;
ALTER TABLE public.performance_competency_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.performance_competency_scores FORCE ROW LEVEL SECURITY;
ALTER TABLE public.reviewer_suggestions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviewer_suggestions FORCE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs FORCE ROW LEVEL SECURITY;
ALTER TABLE public.activity_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_events FORCE ROW LEVEL SECURITY;

-- ----------------------------------------------------------------------------
-- Admin Policies (with strict privilege separation for Admin account governance)
-- ----------------------------------------------------------------------------

-- Any active admin can read users & manage intern user accounts;
-- only admins with `can_manage_admins = TRUE` can create/edit/deactivate admin accounts.
CREATE POLICY p_admin_select_users ON public.users
  FOR SELECT USING (public.vireleo_is_active_admin());
CREATE POLICY p_admin_manage_intern_users ON public.users
  FOR ALL
  USING (public.vireleo_is_active_admin() AND role = 'intern')
  WITH CHECK (public.vireleo_is_active_admin() AND role = 'intern');
CREATE POLICY p_superadmin_manage_all_users ON public.users
  FOR ALL
  USING (public.vireleo_can_manage_admins())
  WITH CHECK (public.vireleo_can_manage_admins());

-- Any active admin can view admin_profiles; only `can_manage_admins = TRUE` can modify privilege flags or add/remove admins.
CREATE POLICY p_admin_select_admin_profiles ON public.admin_profiles
  FOR SELECT USING (public.vireleo_is_active_admin());
CREATE POLICY p_superadmin_manage_admin_profiles ON public.admin_profiles
  FOR ALL
  USING (public.vireleo_can_manage_admins())
  WITH CHECK (public.vireleo_can_manage_admins());

CREATE POLICY p_admin_all_departments ON public.departments
  FOR ALL USING (public.vireleo_is_active_admin()) WITH CHECK (public.vireleo_is_active_admin());
CREATE POLICY p_admin_all_cohorts ON public.cohorts
  FOR ALL USING (public.vireleo_is_active_admin()) WITH CHECK (public.vireleo_is_active_admin());
CREATE POLICY p_admin_all_settings ON public.organization_settings
  FOR ALL USING (public.vireleo_is_active_admin()) WITH CHECK (public.vireleo_is_active_admin());
CREATE POLICY p_admin_all_holidays ON public.cohort_holidays
  FOR ALL USING (public.vireleo_is_active_admin()) WITH CHECK (public.vireleo_is_active_admin());
CREATE POLICY p_admin_all_intern_profiles ON public.intern_profiles
  FOR ALL USING (public.vireleo_is_active_admin()) WITH CHECK (public.vireleo_is_active_admin());
CREATE POLICY p_admin_all_attendance ON public.attendance_records
  FOR ALL USING (public.vireleo_is_active_admin()) WITH CHECK (public.vireleo_is_active_admin());
CREATE POLICY p_admin_all_attendance_requests ON public.attendance_requests
  FOR ALL USING (public.vireleo_is_active_admin()) WITH CHECK (public.vireleo_is_active_admin());
CREATE POLICY p_admin_all_daily_reports ON public.daily_reports
  FOR ALL USING (public.vireleo_is_active_admin()) WITH CHECK (public.vireleo_is_active_admin());
CREATE POLICY p_admin_select_daily_report_versions ON public.daily_report_versions
  FOR SELECT USING (public.vireleo_is_active_admin());
CREATE POLICY p_admin_insert_daily_report_versions ON public.daily_report_versions
  FOR INSERT WITH CHECK (public.vireleo_is_active_admin());
CREATE POLICY p_admin_all_weekly_packs ON public.weekly_task_packs
  FOR ALL USING (public.vireleo_is_active_admin()) WITH CHECK (public.vireleo_is_active_admin());
CREATE POLICY p_admin_all_weekly_tasks ON public.weekly_tasks
  FOR ALL USING (public.vireleo_is_active_admin()) WITH CHECK (public.vireleo_is_active_admin());
CREATE POLICY p_admin_all_pack_assignments ON public.weekly_pack_assignments
  FOR ALL USING (public.vireleo_is_active_admin()) WITH CHECK (public.vireleo_is_active_admin());
CREATE POLICY p_admin_all_task_assignments ON public.weekly_task_assignments
  FOR ALL USING (public.vireleo_is_active_admin()) WITH CHECK (public.vireleo_is_active_admin());
CREATE POLICY p_admin_all_weekly_submissions ON public.weekly_submissions
  FOR ALL USING (public.vireleo_is_active_admin()) WITH CHECK (public.vireleo_is_active_admin());
CREATE POLICY p_admin_all_completed_weeks ON public.intern_completed_weeks
  FOR ALL USING (public.vireleo_is_active_admin()) WITH CHECK (public.vireleo_is_active_admin());
CREATE POLICY p_admin_select_submission_versions ON public.submission_versions
  FOR SELECT USING (public.vireleo_is_active_admin());
CREATE POLICY p_admin_insert_submission_versions ON public.submission_versions
  FOR INSERT WITH CHECK (public.vireleo_is_active_admin());
CREATE POLICY p_admin_select_submission_decisions ON public.submission_review_decisions
  FOR SELECT USING (public.vireleo_is_active_admin());
CREATE POLICY p_admin_insert_submission_decisions ON public.submission_review_decisions
  FOR INSERT WITH CHECK (public.vireleo_is_active_admin());
CREATE POLICY p_admin_all_trials ON public.trial_evaluations
  FOR ALL USING (public.vireleo_is_active_admin()) WITH CHECK (public.vireleo_is_active_admin());
CREATE POLICY p_admin_all_documents ON public.documents
  FOR ALL USING (public.vireleo_is_active_admin()) WITH CHECK (public.vireleo_is_active_admin());
CREATE POLICY p_admin_select_doc_history ON public.document_history
  FOR SELECT USING (public.vireleo_is_active_admin());
CREATE POLICY p_admin_insert_doc_history ON public.document_history
  FOR INSERT WITH CHECK (public.vireleo_is_active_admin());
CREATE POLICY p_admin_all_notifications ON public.notifications
  FOR ALL USING (public.vireleo_is_active_admin()) WITH CHECK (public.vireleo_is_active_admin());
CREATE POLICY p_admin_all_announcements ON public.announcements
  FOR ALL USING (public.vireleo_is_active_admin()) WITH CHECK (public.vireleo_is_active_admin());
CREATE POLICY p_admin_all_announcement_targets ON public.announcement_targets
  FOR ALL USING (public.vireleo_is_active_admin()) WITH CHECK (public.vireleo_is_active_admin());
CREATE POLICY p_admin_all_resources ON public.learning_resources
  FOR ALL USING (public.vireleo_is_active_admin()) WITH CHECK (public.vireleo_is_active_admin());
CREATE POLICY p_admin_all_resource_progress ON public.intern_learning_resource_progress
  FOR ALL USING (public.vireleo_is_active_admin()) WITH CHECK (public.vireleo_is_active_admin());
CREATE POLICY p_admin_all_perf_evals ON public.performance_evaluations
  FOR ALL USING (public.vireleo_is_active_admin()) WITH CHECK (public.vireleo_is_active_admin());
CREATE POLICY p_admin_all_perf_scores ON public.performance_competency_scores
  FOR ALL USING (public.vireleo_is_active_admin()) WITH CHECK (public.vireleo_is_active_admin());
CREATE POLICY p_admin_all_suggestions ON public.reviewer_suggestions
  FOR ALL USING (public.vireleo_is_active_admin()) WITH CHECK (public.vireleo_is_active_admin());
CREATE POLICY p_admin_read_audit_logs ON public.audit_logs
  FOR SELECT USING (public.vireleo_is_active_admin());
CREATE POLICY p_admin_insert_audit_logs ON public.audit_logs
  FOR INSERT WITH CHECK (
    public.vireleo_is_active_admin()
    AND (actor_user_id IS NULL OR actor_user_id = public.vireleo_current_user_id())
  );
CREATE POLICY p_admin_all_activity_events ON public.activity_events
  FOR ALL USING (public.vireleo_is_active_admin()) WITH CHECK (public.vireleo_is_active_admin());

-- ----------------------------------------------------------------------------
-- Intern Scoped Self-Service Policies (never permitting administrative decisions)
-- ----------------------------------------------------------------------------

CREATE POLICY p_intern_select_self_user ON public.users
  FOR SELECT USING (id = public.vireleo_current_user_id());

CREATE POLICY p_intern_select_self_profile ON public.intern_profiles
  FOR SELECT USING (id = public.vireleo_current_intern_id());

CREATE POLICY p_intern_select_assigned_supervisor ON public.admin_profiles
  FOR SELECT USING (
    id IN (
      SELECT supervisor_admin_id
      FROM public.intern_profiles
      WHERE id = public.vireleo_current_intern_id()
    )
  );

CREATE POLICY p_intern_select_departments ON public.departments
  FOR SELECT USING (public.vireleo_current_intern_id() IS NOT NULL);

CREATE POLICY p_intern_select_cohorts ON public.cohorts
  FOR SELECT USING (
    id IN (SELECT cohort_id FROM public.intern_profiles WHERE id = public.vireleo_current_intern_id())
  );

CREATE POLICY p_intern_select_holidays ON public.cohort_holidays
  FOR SELECT USING (public.vireleo_current_intern_id() IS NOT NULL);

-- Attendance: clock in (INSERT), view own rows (SELECT), and clock out while Pending & unlocked (UPDATE)
CREATE POLICY p_intern_select_own_attendance ON public.attendance_records
  FOR SELECT USING (intern_id = public.vireleo_current_intern_id());
CREATE POLICY p_intern_insert_own_attendance ON public.attendance_records
  FOR INSERT WITH CHECK (
    intern_id = public.vireleo_current_intern_id()
    AND approval_status = 'Pending'
    AND is_locked = FALSE
    AND accepted_by_admin_id IS NULL
    AND accepted_at IS NULL
  );
CREATE POLICY p_intern_clock_out_own_attendance ON public.attendance_records
  FOR UPDATE
  USING (
    intern_id = public.vireleo_current_intern_id()
    AND approval_status = 'Pending'
    AND is_locked = FALSE
  )
  WITH CHECK (
    intern_id = public.vireleo_current_intern_id()
    AND approval_status = 'Pending'
    AND is_locked = FALSE
    AND accepted_by_admin_id IS NULL
    AND accepted_at IS NULL
  );

-- Leave & correction requests
CREATE POLICY p_intern_select_own_att_req ON public.attendance_requests
  FOR SELECT USING (intern_id = public.vireleo_current_intern_id());
CREATE POLICY p_intern_insert_own_att_req ON public.attendance_requests
  FOR INSERT WITH CHECK (
    intern_id = public.vireleo_current_intern_id()
    AND status = 'Pending'
    AND reviewed_by_admin_id IS NULL
    AND reviewed_at IS NULL
    AND admin_reason IS NULL
  );

-- Daily reports & immutable version snapshots
CREATE POLICY p_intern_select_own_reports ON public.daily_reports
  FOR SELECT USING (intern_id = public.vireleo_current_intern_id());
CREATE POLICY p_intern_insert_own_reports ON public.daily_reports
  FOR INSERT WITH CHECK (
    intern_id = public.vireleo_current_intern_id()
    AND review_status IN ('Draft', 'Submitted')
    AND reviewed_by_admin_id IS NULL
    AND reviewed_at IS NULL
    AND reviewer_feedback IS NULL
  );
CREATE POLICY p_intern_update_own_reports ON public.daily_reports
  FOR UPDATE USING (
    intern_id = public.vireleo_current_intern_id()
    AND review_status IN ('Draft', 'Needs Revision')
  )
  WITH CHECK (
    intern_id = public.vireleo_current_intern_id()
    AND review_status IN ('Draft', 'Submitted')
  );

CREATE POLICY p_intern_select_own_report_versions ON public.daily_report_versions
  FOR SELECT USING (
    daily_report_id IN (
      SELECT id FROM public.daily_reports WHERE intern_id = public.vireleo_current_intern_id()
    )
  );
CREATE POLICY p_intern_insert_own_report_versions ON public.daily_report_versions
  FOR INSERT WITH CHECK (
    review_status IN ('Draft', 'Submitted')
    AND reviewed_by_admin_id IS NULL
    AND reviewed_at IS NULL
    AND reviewer_feedback IS NULL
    AND daily_report_id IN (
      SELECT id FROM public.daily_reports WHERE intern_id = public.vireleo_current_intern_id()
    )
  );

-- Weekly task packs & task assignments
CREATE POLICY p_intern_select_assigned_packs ON public.weekly_task_packs
  FOR SELECT USING (
    is_published = TRUE AND id IN (
      SELECT pack_id FROM public.weekly_pack_assignments WHERE intern_id = public.vireleo_current_intern_id()
    )
  );

CREATE POLICY p_intern_select_assigned_tasks ON public.weekly_tasks
  FOR SELECT USING (
    pack_id IN (
      SELECT pack_id FROM public.weekly_pack_assignments WHERE intern_id = public.vireleo_current_intern_id()
    )
  );

CREATE POLICY p_intern_select_own_pack_assignments ON public.weekly_pack_assignments
  FOR SELECT USING (intern_id = public.vireleo_current_intern_id());

CREATE POLICY p_intern_select_own_task_assignments ON public.weekly_task_assignments
  FOR SELECT USING (intern_id = public.vireleo_current_intern_id());
CREATE POLICY p_intern_update_own_task_assignments ON public.weekly_task_assignments
  FOR UPDATE USING (
    intern_id = public.vireleo_current_intern_id()
    AND reviewer_status IN ('Not Submitted', 'Pending Review', 'Needs Revision')
  )
  WITH CHECK (
    intern_id = public.vireleo_current_intern_id()
    AND reviewer_status IN ('Not Submitted', 'Pending Review')
    AND task_status IN ('Scheduled', 'In Progress', 'In Review')
  );

-- Weekly deliverable submissions (initial submit + resubmission when Needs Revision)
CREATE POLICY p_intern_select_own_weekly_submissions ON public.weekly_submissions
  FOR SELECT USING (intern_id = public.vireleo_current_intern_id());
CREATE POLICY p_intern_insert_own_weekly_submissions ON public.weekly_submissions
  FOR INSERT WITH CHECK (
    intern_id = public.vireleo_current_intern_id()
    AND status = 'Pending Review'
    AND all_mandatory_tasks_accepted = FALSE
    AND friday_demo_accepted = FALSE
    AND score IS NULL
    AND reviewed_by_admin_id IS NULL
    AND reviewed_at IS NULL
    AND reviewer_feedback IS NULL
    AND pack_id IN (
      SELECT pack_id FROM public.weekly_pack_assignments WHERE intern_id = public.vireleo_current_intern_id()
    )
  );
CREATE POLICY p_intern_resubmit_own_weekly_submissions ON public.weekly_submissions
  FOR UPDATE USING (
    intern_id = public.vireleo_current_intern_id()
    AND status = 'Needs Revision'
  )
  WITH CHECK (
    intern_id = public.vireleo_current_intern_id()
    AND status = 'Pending Review'
    AND all_mandatory_tasks_accepted = FALSE
    AND friday_demo_accepted = FALSE
    AND score IS NULL
  );

CREATE POLICY p_intern_select_own_completed_weeks ON public.intern_completed_weeks
  FOR SELECT USING (intern_id = public.vireleo_current_intern_id());

CREATE POLICY p_intern_select_own_submission_versions ON public.submission_versions
  FOR SELECT USING (intern_id = public.vireleo_current_intern_id());
CREATE POLICY p_intern_insert_own_submission_versions ON public.submission_versions
  FOR INSERT WITH CHECK (
    intern_id = public.vireleo_current_intern_id()
    AND review_status IN ('Under Review', 'Pending Review')
    AND (
      (submission_type = 'Daily Report' AND daily_report_id IN (
        SELECT id FROM public.daily_reports WHERE intern_id = public.vireleo_current_intern_id()
      ))
      OR
      (submission_type = 'Weekly Deliverable' AND weekly_submission_id IN (
        SELECT id FROM public.weekly_submissions WHERE intern_id = public.vireleo_current_intern_id()
      ))
    )
  );

CREATE POLICY p_intern_select_own_submission_decisions ON public.submission_review_decisions
  FOR SELECT USING (
    submission_version_id IN (
      SELECT id FROM public.submission_versions WHERE intern_id = public.vireleo_current_intern_id()
    )
  );

CREATE POLICY p_intern_select_own_trial ON public.trial_evaluations
  FOR SELECT USING (intern_id = public.vireleo_current_intern_id());

CREATE POLICY p_intern_select_own_documents ON public.documents
  FOR SELECT USING (intern_id = public.vireleo_current_intern_id());

CREATE POLICY p_intern_select_own_doc_history ON public.document_history
  FOR SELECT USING (
    document_id IN (SELECT id FROM public.documents WHERE intern_id = public.vireleo_current_intern_id())
  );

CREATE POLICY p_intern_select_own_notifications ON public.notifications
  FOR SELECT USING (recipient_user_id = public.vireleo_current_user_id());
CREATE POLICY p_intern_update_own_notifications ON public.notifications
  FOR UPDATE USING (recipient_user_id = public.vireleo_current_user_id())
  WITH CHECK (recipient_user_id = public.vireleo_current_user_id());

CREATE POLICY p_intern_select_targeted_announcements ON public.announcements
  FOR SELECT USING (
    public.vireleo_current_intern_id() IS NOT NULL AND (
      audience_type = 'All Interns'
      OR (audience_type = 'Department' AND department_id IN (
        SELECT department_id FROM public.intern_profiles WHERE id = public.vireleo_current_intern_id()
      ))
      OR (audience_type = 'Batch' AND cohort_id IN (
        SELECT cohort_id FROM public.intern_profiles WHERE id = public.vireleo_current_intern_id()
      ))
      OR (audience_type = 'Selected Interns' AND id IN (
        SELECT announcement_id FROM public.announcement_targets WHERE intern_id = public.vireleo_current_intern_id()
      ))
    )
  );

CREATE POLICY p_intern_select_resources ON public.learning_resources
  FOR SELECT USING (
    public.vireleo_current_intern_id() IS NOT NULL AND (
      department_id IS NULL OR department_id IN (
        SELECT department_id FROM public.intern_profiles WHERE id = public.vireleo_current_intern_id()
      )
    )
  );

CREATE POLICY p_intern_rw_own_resource_progress ON public.intern_learning_resource_progress
  FOR ALL USING (intern_id = public.vireleo_current_intern_id())
  WITH CHECK (intern_id = public.vireleo_current_intern_id());

CREATE POLICY p_intern_select_own_perf ON public.performance_evaluations
  FOR SELECT USING (intern_id = public.vireleo_current_intern_id());

CREATE POLICY p_intern_select_own_perf_scores ON public.performance_competency_scores
  FOR SELECT USING (
    evaluation_id IN (
      SELECT id FROM public.performance_evaluations WHERE intern_id = public.vireleo_current_intern_id()
    )
  );

CREATE POLICY p_intern_select_own_suggestions ON public.reviewer_suggestions
  FOR SELECT USING (intern_id = public.vireleo_current_intern_id());

CREATE POLICY p_intern_select_own_activities ON public.activity_events
  FOR SELECT USING (intern_id = public.vireleo_current_intern_id());

COMMIT;
