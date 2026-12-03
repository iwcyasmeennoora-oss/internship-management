# VIRELEO Database Architecture — Phase 1

This document describes the normalized PostgreSQL schema designed for the VIRELEO Internship Management Portal on **Supabase PostgreSQL**, accessed exclusively from the **Node.js + Express** backend via the `pg` driver.

> **Phase 1 Scope:** Schema architecture and documentation only. No live database connection is active, and `001_initial_schema.sql` has **not** been executed automatically.

---

## 1. Entity Groups & Table Reference

| # | Table | Purpose |
|---|-------|---------|
| 1 | `users` | Authentication identities (`email`, `password_hash`, `auth_user_id`), role (`intern` \| `admin`), and `account_status` (`Active` \| `Deactivated`). Enforces `UNIQUE (id, role)` for strict role isolation. |
| 2 | `departments` | Organizational engineering/product tracks (`Platform & Product Systems`, `Frontend Engineering`, `Data & Analytics`, `Quality & Reliability`). |
| 3 | `cohorts` | Program batches (`batch_code`, `cohort_name`, `start_date`, `end_date`, `current_week`, `total_weeks`, core hours, late threshold). |
| 4 | `organization_settings` | Global operational defaults (`org_name`, `org_domain`, `org_timezone`, notification toggles, offer/certificate templates). |
| 5 | `cohort_holidays` | Studio-wide (`cohort_id IS NULL`) and cohort-specific observed holidays. |
| 6 | `admin_profiles` | Admin metadata (`title`, `department_id`) and explicit governance permissions (`can_approve_trials`, `can_issue_documents`, `can_manage_admins`). |
| 7 | `intern_profiles` | Intern roster profile (`intern_code`, `department_id`, `cohort_id`, `supervisor_admin_id`, `role_title`, `work_mode`, GitHub/LinkedIn links, `internship_status`, `trial_status`, `account_status`). |
| 8 | `attendance_records` | Daily attendance sessions preserving `clock_in_at` and `clock_out_at` timestamps, `hours_logged`, `work_mode`, `status`, and `approval_status` / `is_locked`. |
| 9 | `attendance_requests` | Leave requests (`Academic Exam`, `Medical`, `Personal`) and attendance time-log correction requests with admin reviewer decision metadata. |
| 10 | `daily_reports` | Current state of each intern's daily engineering report (task, summary, skills, deliverables, blockers, links, feedback, review status). |
| 11 | `daily_report_versions` | Immutable per-version snapshots (`v1.0`, `v1.1`, ...) preserving prior summaries, links, review statuses, and reviewer feedback across resubmissions. |
| 12 | `weekly_task_packs` | Admin-authored weekly sprint packs scoped to cohort/department with Friday demo, GitHub, Live URL, and LinkedIn proof requirements. |
| 13 | `weekly_tasks` | Monday–Friday tasks inside a pack; tracks `requirement_level` (`Mandatory` \| `Optional`) and generated `is_mandatory` flag separately. |
| 14 | `weekly_pack_assignments` | Assigns a `weekly_task_packs` record to selected `intern_profiles`. |
| 15 | `weekly_task_assignments` | Per-intern completion state, evidence links, and reviewer status for each assigned `weekly_tasks` item. |
| 16 | `weekly_submissions` | Package-level weekly deliverable submission with proof URLs, completion flags, reviewer decision, score, and feedback. |
| 17 | `intern_completed_weeks` | Ledger guaranteeing each week (`intern_id`, `cohort_id`, `week_number`) is counted **at most once** after mandatory tasks and required Friday demo acceptance. |
| 18 | `submission_versions` | Unified immutable evidence version snapshots (`v1.0`, `v2.0`, ...) for both daily reports and weekly deliverable packs. |
| 19 | `submission_review_decisions` | Immutable reviewer decision log retaining `reviewer_admin_id`, `decision_status`, `score`, `feedback`, and `decided_at`. |
| 20 | `trial_evaluations` | Trial window evaluation (`trial_start_date`, `trial_end_date`, `evaluation_status`, snapshot metrics, `decided_by_admin_id`, `decided_at`). |
| 21 | `documents` | Official and onboarding documents (`Offer Letter`, `Internship Certificate`, `Onboarding`, `Policy`, `Template`, `Evaluation`), verification code, and issuance/revocation metadata. |
| 22 | `document_history` | Append-only document issuance, verification update, and revocation history. |
| 23 | `notifications` | User-targeted portal alerts across the 7 notification categories with read state and target section. |
| 24 | `announcements` & `announcement_targets` | Admin announcements targeted to `All Interns`, `Department`, `Batch`, or `Selected Interns`. |
| 25 | `learning_resources` & `intern_learning_resource_progress` | Department-scoped guides and per-intern completion percentage tracking. |
| 26 | `performance_evaluations`, `performance_competency_scores`, `reviewer_suggestions` | Weekly rubric evaluations (`overall_score`, 7 competency dimensions), normalized competency breakdown rows, and mentor suggestions. |
| 27 | `audit_logs` | Append-only administrative audit trail capturing actor, action, target entity, `previous_value`, `updated_value`, and timestamp. |
| 28 | `activity_events` | Chronological intern workspace activity timeline entries. |

---

## 2. Key Relationships & Foreign Keys

- **Strict Role Isolation:** `users` defines `UNIQUE (id, role)`. `intern_profiles` fixes `role = 'intern'` and references `users(id, role)`; `admin_profiles` fixes `role = 'admin'` and references `users(id, role)`. A user cannot hold both profiles or assume the opposite role at the database level.
- **Cohort & Mentorship Binding:** `intern_profiles.cohort_id -> cohorts(id)`, `intern_profiles.department_id -> departments(id)`, and `intern_profiles.supervisor_admin_id -> admin_profiles(id)`.
- **Task Pack Targeting:** `weekly_task_packs` -> `weekly_tasks` (1:N) and `weekly_pack_assignments` (M:N with `intern_profiles`), expanded into `weekly_task_assignments` with composite foreign keys verifying matching `pack_id` and `intern_id`.
- **Unified Submission Auditability:** `submission_versions` enforces mutually exclusive parent integrity via CHECK constraint (`daily_report_id` XOR `weekly_submission_id`) and connects 1:N to `submission_review_decisions`.
- **Document Gating:** `documents.trial_evaluation_id -> trial_evaluations(id)`, `documents.issued_by_admin_id -> admin_profiles(id)`, and `documents.revoked_by_admin_id -> admin_profiles(id)`.

---

## 3. Enforced Business Constraints & Triggers

1. **Accepted Attendance Immutability & Clock-Out (`trg_attendance_immutability`)**:
   - Interns can clock in (`INSERT`) and clock out (`UPDATE`) while `approval_status = 'Pending'` and `is_locked = FALSE`.
   - Once `approval_status` becomes `'Accepted'` or `'Corrected'` (which automatically locks `is_locked = TRUE`), updates and deletions on `attendance_records` raise a PostgreSQL exception unless an authorized Admin explicitly enables transaction-local `SET LOCAL vireleo.allow_attendance_correction = 'on'`.
2. **Daily Report & Submission Retention (`protect_*_intern_update`)**:
   - `daily_reports` enforces one active record per `(intern_id, report_date)` and prevents interns from modifying report dates, ownership, or reviewer metadata during resubmissions, while `daily_report_versions` and `submission_versions` retain immutable snapshots.
3. **Weekly Counting Gate (`trg_weekly_submissions_acceptance_gate` & `trg_intern_completed_weeks_integrity`)**:
   - `weekly_submissions` cannot transition to `Accepted` unless the intern is assigned to the pack, `week_number` matches, **all mandatory `weekly_tasks` in `weekly_task_assignments` are `'Accepted'`**, any required `github_url`, `live_url`, `linkedin_proof_url`, or `friday_demo_accepted` + Friday demo task acceptance + `friday_video_url` are satisfied, and an authorized reviewer + timestamp are present.
   - `intern_completed_weeks` defines `UNIQUE (intern_id, cohort_id, week_number)` and verifies the linked submission is `'Accepted'` for the same intern, week, and cohort so a week can never be counted twice.
4. **Trial & Document Issuance Governance (`trg_trial_evaluations_authorized_admin`, `trg_documents_issuance_rules`)**:
   - Trial decisions require an active Admin with `admin_profiles.can_approve_trials = TRUE`.
   - `Offer Letter` issuance requires an `Approved` `trial_evaluations` record for the same intern, `intern_profiles.trial_status = 'Approved'`, and `admin_profiles.can_issue_documents = TRUE`.
   - `Internship Certificate` issuance requires `intern_profiles.internship_status = 'Completed'`, `final_completion_approved = TRUE`, and `can_issue_documents = TRUE`. Document revocation also enforces `can_issue_documents = TRUE`, and issued documents cannot revert to `Pending Issue`.
5. **Immutable Trails (`prevent_immutable_log_mutation`)**:
   - `audit_logs`, `document_history`, `daily_report_versions`, `submission_versions`, and `submission_review_decisions` reject `UPDATE` and `DELETE` statements at the trigger level so audit records, reviews, and version histories are permanently preserved.

---

## 4. Status Lifecycles

- **Account Status:** `Active` ↔ `Deactivated` (synchronized between `users` and `intern_profiles`)
- **Internship Status:** `Onboarding` → `In Trial` → `Active` → `Completed`
- **Trial Evaluation:** `Awaiting Decision` → `Approved` | `Not Approved`
- **Attendance Status:** `Present` | `Late` | `Absent` | `Leave` | `Holiday` (Approval: `Pending` → `Accepted` | `Rejected` → `Corrected`)
- **Daily Reports:** `Draft` → `Submitted` → `In Review` → `Accepted` | `Needs Revision` | `Rejected` (resubmission increments `version_number`, snapshots to `daily_report_versions`, and returns to `Submitted`)
- **Weekly Task Assignments (Intern / Reviewer):** `Scheduled` → `In Progress` → `In Review` → `Completed` (Reviewer: `Not Submitted` → `Pending Review` → `Accepted` | `Needs Revision` | `Rejected`)
- **Weekly Submissions:** `Pending Review` → `Accepted` | `Needs Revision` | `Rejected`
- **Documents:** `Pending Issue` → `Issued` → `Revoked` (Verification: `Not Applicable` | `Active` | `Suspended`)

---

## 5. Security Design & Supabase Access Plan

1. **Server-Side-Only Credentials:**
   - The Express backend connects to Supabase PostgreSQL using `pg` with server-only environment variables (`DATABASE_URL` and optional `SUPABASE_SERVICE_ROLE_KEY` for storage/admin tasks later).
   - **Never** prefix PostgreSQL connection strings or service-role keys with `VITE_`, and never expose them to Vercel client bundles.
2. **Row Level Security (RLS) & Non-Bypass Runtime Role (`vireleo_app`):**
   - Every table enables and forces `ROW LEVEL SECURITY` with default-deny for `anon`/unauthenticated callers.
   - Express middleware executes database work inside explicit `BEGIN ... COMMIT` transactions using `SET LOCAL ROLE vireleo_app` (`NOBYPASSRLS`) and `SELECT set_config('app.current_user_id', $1, true)` after verifying server-side auth (to be implemented in Phase 2), ensuring PostgreSQL RLS is actively enforced on every backend query.
   - Policies scope interns strictly to their own profile, attendance (including clock-in and unlocked pending clock-out), reports, assigned tasks, submissions/resubmissions, documents, notifications (read-state only), trial evaluation status, and performance evaluations (`vireleo_current_intern_id()`).
   - Admin governance operations on `admin_profiles` and admin `users` rows are restricted to admins with `can_manage_admins = TRUE` (`vireleo_can_manage_admins()`).
3. **Server-Side Authorization Boundaries:**
   - Required server-side checks: trial decisions (`can_approve_trials`), offer/certificate issuance & revocation (`can_issue_documents`), admin privilege management (`can_manage_admins`), attendance correction overrides, weekly completion counting (`intern_completed_weeks`), task pack publishing, and cohort/intern management.

---

## 6. Executing the Migration Manually in Supabase SQL Editor

1. Open your Supabase project dashboard and navigate to **SQL Editor**.
2. Click **New query**.
3. Copy the complete contents of `server/database/migrations/001_initial_schema.sql` into the editor.
4. Review the transaction (`BEGIN; ... COMMIT;`) and verify no pre-existing conflicting tables exist.
5. Click **Run** to execute the DDL migration.
6. Confirm all 32 tables, triggers, indexes, and RLS policies were created under **Database → Tables** and **Database → Policies**.

---

## 7. Assumptions & Notes for Subsequent Backend Phases

- **Daily Report Status Alignment:** The frontend Intern workspace (`src/types/portal.ts`) uses `Draft`, `Submitted`, `In Review`, `Accepted`, `Needs Revision`, and `Rejected`, whereas the Admin queue (`src/types/admin.ts`) displays `Submitted` / `In Review` as `Pending Review`. The `daily_reports` table supports all 6 canonical intern statuses while the Express API will map `Submitted` / `In Review` to the Admin review queue cleanly.
- **Submission Score & History:** `submission_review_decisions` stores optional numeric scores (`0–100`) to preserve historical scores shown in `My Submissions` (`sub-01` = 94, `sub-02` = 78, `sub-05` = 90) even though Admin Daily Report Reviews currently focus on feedback + status.
- **Unresolved Items for Phase 2+:** Storage bucket naming for uploaded PDFs (Offer Letters, Certificates, Handbooks), password hashing / session provider choice (`Supabase Auth` via `auth_user_id` vs custom Express JWT/sessions), and initial seed script creation (`002_seed_demo_data.sql` if desired) will be finalized during backend API integration.
