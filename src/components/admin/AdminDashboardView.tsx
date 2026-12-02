import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  ClipboardCheck,
  FileCheck,
  FolderCog,
  UserCheck,
  Users,
} from 'lucide-react';
import {
  AdminDailyReportReviewItem,
  AdminDocumentRecord,
  AdminInternRecord,
  AdminSectionId,
  AdminTrialRecord,
  AdminWeeklySubmissionItem,
  AuditLogEntry,
} from '../../types/admin';
import { usePortalState } from '../../context/PortalStateContext';
import { DemoNoticeBanner } from '../common/DemoNoticeBanner';
import { StatusText } from '../common/StatusText';
import { PageHeader } from '../layout/PageHeader';

interface AdminDashboardViewProps {
  interns: AdminInternRecord[];
  reportReviews: AdminDailyReportReviewItem[];
  weeklySubmissions: AdminWeeklySubmissionItem[];
  trials: AdminTrialRecord[];
  documents: AdminDocumentRecord[];
  auditLogs: AuditLogEntry[];
  onNavigate: (section: AdminSectionId) => void;
}

const WEEKLY_COHORT_CHART = [
  { label: 'Wk 1', attendance: 97, submissions: 95 },
  { label: 'Wk 2', attendance: 96, submissions: 92 },
  { label: 'Wk 3', attendance: 94, submissions: 89 },
  { label: 'Wk 4', attendance: 91, submissions: 86 },
  { label: 'Wk 5', attendance: 96, submissions: 94 },
  { label: 'Wk 6', attendance: 95, submissions: 88 },
];

export const AdminDashboardView: React.FC<AdminDashboardViewProps> = ({
  interns,
  reportReviews,
  weeklySubmissions,
  trials,
  documents,
  auditLogs,
  onNavigate,
}) => {
  const { adminAttendanceRequests, attendanceSession } = usePortalState();
  const totalInterns = interns.length;
  const activeInterns = interns.filter((i) => i.internshipStatus === 'Active').length;
  const trialInterns = interns.filter((i) => i.internshipStatus === 'In Trial').length;
  const completedInterns = interns.filter((i) => i.internshipStatus === 'Completed').length;

  const pendingReports = reportReviews.filter((r) => r.status === 'Pending Review').length;
  const pendingWeekly = weeklySubmissions.filter((w) => w.status === 'Pending Review').length;
  const incompletePacks = weeklySubmissions.filter((w) =>
    w.checklist.some((c) => c.mandatory && !c.completed)
  ).length;
  const awaitingTrials = trials.filter((t) => t.evaluationStatus === 'Awaiting Decision').length;
  const issuedDocuments = documents.filter((d) => d.status === 'Issued').length;
  const pendingAttendanceRequests = adminAttendanceRequests.filter(
    (r) => r.status === 'Pending'
  ).length;

  // Today's attendance overview reflecting live intern clock-in session
  const clockedInToday = attendanceSession.clockState === 'clocked-in' ? 3 : 2;
  const clockedOutToday = attendanceSession.clockState === 'clocked-out' ? 2 : 1;
  const onLeaveOrAbsent = 1;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Admin Dashboard"
        subtitle="Cohort operations overview, today's attendance status, review queues, trial approvals, and issued documents."
        breadcrumbRoot="VIRELEO Admin"
        breadcrumbSection="Admin Dashboard"
      />

      <DemoNoticeBanner message="Admin metrics and queues reflect local frontend demonstration records. No real permission enforcement or server sync is active in Phase 3." />

      {/* Top Hero Cohort Bar */}
      <section className="rounded-xl bg-[#0B1530] text-white border border-[#111C36] p-5 sm:p-6 shadow-[0_2px_10px_rgba(11,21,48,0.12)]">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div>
            <div className="text-xs text-slate-300 font-medium">
              VIRELEO Operations · Fall 2026 Program Cycle
            </div>
            <h2 className="text-xl font-semibold mt-1">Cohort Operations Summary</h2>
            <p className="text-xs text-slate-300 mt-1">
              Monitor intern onboarding, daily attendance, trial eligibility, and weekly deliverable reviews.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('admin-interns')}
              className="px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1d4ed8] text-xs font-medium text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              Manage Interns
            </button>
            <button
              type="button"
              onClick={() => onNavigate('admin-trials')}
              className="px-4 py-2 rounded-lg bg-[#111C36] hover:bg-[#19284b] border border-white/15 text-xs font-medium text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              Review Trial Decisions
            </button>
          </div>
        </div>
      </section>

      {/* Primary KPI Grid (4 + 4 cards) */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('admin-interns')}
          className="text-left bg-white rounded-xl border border-slate-200/90 p-5 shadow-[0_1px_2px_rgba(11,21,48,0.04)] hover:border-slate-300 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-[#64748B]">
            <span>Total Interns</span>
            <Users className="w-4 h-4 text-[#2563EB]" aria-hidden="true" />
          </div>
          <div className="mt-2.5 text-2xl font-semibold font-mono tabular-nums text-[#0B1530]">
            {totalInterns}
          </div>
          <p className="mt-1.5 text-xs text-[#64748B] tabular-nums">
            {activeInterns} active · {trialInterns} in trial · {completedInterns} completed
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('admin-attendance')}
          className="text-left bg-white rounded-xl border border-slate-200/90 p-5 shadow-[0_1px_2px_rgba(11,21,48,0.04)] hover:border-slate-300 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-[#64748B]">
            <span>Today&apos;s Attendance</span>
            <CalendarClock className="w-4 h-4 text-[#2563EB]" aria-hidden="true" />
          </div>
          <div className="mt-2.5 flex items-baseline gap-2 tabular-nums">
            <span className="text-2xl font-semibold font-mono text-[#0B1530]">
              {clockedInToday}
            </span>
            <span className="text-xs text-[#64748B]">clocked in</span>
            <span className="text-slate-300">·</span>
            <span className="text-sm font-mono font-semibold text-[#0B1530]">
              {clockedOutToday}
            </span>
            <span className="text-xs text-[#64748B]">out</span>
          </div>
          <p className="mt-1.5 text-xs text-[#64748B] tabular-nums">
            {onLeaveOrAbsent} on leave / unlogged today
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('admin-daily-reports')}
          className="text-left bg-white rounded-xl border border-slate-200/90 p-5 shadow-[0_1px_2px_rgba(11,21,48,0.04)] hover:border-slate-300 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-[#64748B]">
            <span>Pending Report Reviews</span>
            <FileCheck className="w-4 h-4 text-[#6D43E8]" aria-hidden="true" />
          </div>
          <div className="mt-2.5 flex items-baseline justify-between">
            <span className="text-2xl font-semibold font-mono tabular-nums text-[#0B1530]">
              {pendingReports}
            </span>
            <StatusText label="Queue Open" tone={pendingReports > 0 ? 'warning' : 'success'} />
          </div>
          <p className="mt-1.5 text-xs text-[#64748B] tabular-nums">
            {pendingWeekly} weekly submissions · {incompletePacks} incomplete packs
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('admin-trials')}
          className="text-left bg-white rounded-xl border border-slate-200/90 p-5 shadow-[0_1px_2px_rgba(11,21,48,0.04)] hover:border-slate-300 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-[#64748B]">
            <span>Trial &amp; Documents</span>
            <UserCheck className="w-4 h-4 text-[#6D43E8]" aria-hidden="true" />
          </div>
          <div className="mt-2.5 flex items-baseline justify-between">
            <span className="text-2xl font-semibold font-mono tabular-nums text-[#0B1530]">
              {awaitingTrials}
            </span>
            <span className="text-xs font-mono tabular-nums text-[#2563EB] font-medium">
              {issuedDocuments} docs issued
            </span>
          </div>
          <p className="mt-1.5 text-xs text-[#64748B]">
            Trial decisions awaiting Admin approval
          </p>
        </button>
      </section>

      {/* Secondary Queue Breakdown Strip */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200/90 p-4">
          <div className="text-xs text-[#64748B]">Active Interns</div>
          <div className="mt-1 text-lg font-semibold font-mono tabular-nums text-[#0B1530]">
            {activeInterns}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200/90 p-4">
          <div className="text-xs text-[#64748B]">Interns In Trial</div>
          <div className="mt-1 text-lg font-semibold font-mono tabular-nums text-[#6D43E8]">
            {trialInterns}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200/90 p-4">
          <div className="text-xs text-[#64748B]">Completed Internships</div>
          <div className="mt-1 text-lg font-semibold font-mono tabular-nums text-emerald-700">
            {completedInterns}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200/90 p-4">
          <div className="text-xs text-[#64748B]">Incomplete Weekly Packs</div>
          <div className="mt-1 text-lg font-semibold font-mono tabular-nums text-amber-700">
            {incompletePacks}
          </div>
        </div>
      </section>

      {/* Charts + Operational Queues */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Cohort Attendance & Submission Rate Chart */}
        <section className="xl:col-span-7 bg-white rounded-xl border border-slate-200/90 p-5 sm:p-6 shadow-[0_1px_2px_rgba(11,21,48,0.04)]">
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-100">
            <div>
              <h3 className="text-base font-semibold text-[#0B1530]">
                Cohort Attendance &amp; Deliverable Compliance
              </h3>
              <p className="text-xs text-[#64748B] mt-0.5">
                Weekly average attendance % vs weekly submission completion %
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-[#64748B]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#2563EB]" />
                Attendance %
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#6D43E8]" />
                Submissions %
              </span>
            </div>
          </div>

          <div className="mt-6 h-52 flex items-end justify-between gap-3 sm:gap-5 px-2 pb-2 border-b border-slate-200">
            {WEEKLY_COHORT_CHART.map((wk) => (
              <div key={wk.label} className="flex-1 h-full flex flex-col items-center justify-end">
                <div className="w-full flex items-end justify-center gap-1.5 h-[160px]">
                  <div
                    className="w-4 sm:w-5 rounded-t bg-[#2563EB]"
                    style={{ height: `${wk.attendance}%` }}
                    title={`${wk.label} Attendance: ${wk.attendance}%`}
                  />
                  <div
                    className="w-4 sm:w-5 rounded-t bg-[#6D43E8]"
                    style={{ height: `${wk.submissions}%` }}
                    title={`${wk.label} Submissions: ${wk.submissions}%`}
                  />
                </div>
              </div>
            ))}
          </div>
          <div className="flex items-center justify-between gap-3 sm:gap-5 px-2 pt-2.5">
            {WEEKLY_COHORT_CHART.map((wk) => (
              <div key={wk.label} className="flex-1 text-center text-xs text-[#64748B] tabular-nums">
                {wk.label}
              </div>
            ))}
          </div>
        </section>

        {/* Action Queues & Important Alerts */}
        <section className="xl:col-span-5 bg-white rounded-xl border border-slate-200/90 p-5 sm:p-6 shadow-[0_1px_2px_rgba(11,21,48,0.04)] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-100">
              <div>
                <h3 className="text-base font-semibold text-[#0B1530]">Important Alerts</h3>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Items requiring administrative attention
                </p>
              </div>
              <AlertTriangle className="w-4 h-4 text-amber-600" aria-hidden="true" />
            </div>

            <ul className="divide-y divide-slate-100 mt-2">
              <li className="py-3">
                <button
                  type="button"
                  onClick={() => onNavigate('admin-trials')}
                  className="w-full text-left flex items-center justify-between gap-3 group cursor-pointer"
                >
                  <div>
                    <p className="text-sm font-medium text-[#0B1530] group-hover:text-[#2563EB]">
                      {awaitingTrials} trial evaluations awaiting decision
                    </p>
                    <p className="text-xs text-[#64748B] mt-0.5">
                      Offer letters remain blocked until Admin approves trial completion.
                    </p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-[#2563EB] shrink-0" />
                </button>
              </li>

              <li className="py-3">
                <button
                  type="button"
                  onClick={() => onNavigate('admin-weekly-submissions')}
                  className="w-full text-left flex items-center justify-between gap-3 group cursor-pointer"
                >
                  <div>
                    <p className="text-sm font-medium text-[#0B1530] group-hover:text-[#2563EB]">
                      {incompletePacks} intern weekly pack missing mandatory links
                    </p>
                    <p className="text-xs text-[#64748B] mt-0.5">
                      Week 6 submission from Noah Takahashi missing Live URL and Demo Video.
                    </p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-[#2563EB] shrink-0" />
                </button>
              </li>

              <li className="py-3">
                <button
                  type="button"
                  onClick={() => onNavigate('admin-attendance')}
                  className="w-full text-left flex items-center justify-between gap-3 group cursor-pointer"
                >
                  <div>
                    <p className="text-sm font-medium text-[#0B1530] group-hover:text-[#2563EB]">
                      {pendingAttendanceRequests} leave &amp; correction request{pendingAttendanceRequests === 1 ? '' : 's'} queued
                    </p>
                    <p className="text-xs text-[#64748B] mt-0.5">
                      Review pending attendance adjustments from Fall 2026 cohorts.
                    </p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-[#2563EB] shrink-0" />
                </button>
              </li>
            </ul>
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-[#64748B] inline-flex items-center gap-1.5">
              <FolderCog className="w-3.5 h-3.5 text-[#2563EB]" />
              <span>{issuedDocuments} official documents issued</span>
            </span>
            <button
              type="button"
              onClick={() => onNavigate('admin-documents')}
              className="font-medium text-[#2563EB] hover:underline cursor-pointer"
            >
              Documents Center
            </button>
          </div>
        </section>
      </div>

      {/* Recent Admin Activities */}
      <section className="bg-white rounded-xl border border-slate-200/90 p-5 sm:p-6 shadow-[0_1px_2px_rgba(11,21,48,0.04)]">
        <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-100">
          <div>
            <h3 className="text-base font-semibold text-[#0B1530]">Recent Admin Activities</h3>
            <p className="text-xs text-[#64748B] mt-0.5">
              Latest administrative approvals, document issuance, and review actions
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('admin-audit-logs')}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#2563EB] hover:underline cursor-pointer"
          >
            <ClipboardCheck className="w-3.5 h-3.5" />
            <span>Full Audit Logs</span>
          </button>
        </div>

        <div className="divide-y divide-slate-100">
          {auditLogs.slice(0, 4).map((log) => (
            <div key={log.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <p className="text-sm font-medium text-[#0B1530]">
                  {log.action} · <span className="text-[#64748B] font-normal">{log.relatedRecord}</span>
                </p>
                <p className="text-xs text-[#64748B] mt-0.5">{log.description}</p>
              </div>
              <div className="text-xs text-[#64748B] sm:text-right tabular-nums shrink-0">
                <div className="font-medium text-[#0B1530]">{log.actor}</div>
                <div>{log.timestamp}</div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
