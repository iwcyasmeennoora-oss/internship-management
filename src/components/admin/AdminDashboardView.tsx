import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  CalendarClock,
  ClipboardCheck,
  FileCheck,
  FolderCog,
  Layers,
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
import { SAMPLE_ADMIN_ATTENDANCE } from '../../data/sampleAdminData';
import { DemoNoticeBanner } from '../common/DemoNoticeBanner';
import { StatusText } from '../common/StatusText';
import {
  ChartContainer,
  EmptyState,
  KpiCard,
  SectionHeader,
  SurfaceCard,
} from '../common/SurfaceCard';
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
  const [selectedChartWeek, setSelectedChartWeek] = useState<string>(
    WEEKLY_COHORT_CHART[WEEKLY_COHORT_CHART.length - 1].label
  );

  const totalInterns = interns.length;
  const activeInterns = interns.filter((i) => i.internshipStatus === 'Active').length;
  const trialInterns = interns.filter((i) => i.internshipStatus === 'In Trial').length;
  const completedInterns = interns.filter((i) => i.internshipStatus === 'Completed').length;

  const pendingReports = reportReviews.filter((r) => r.status === 'Pending Review').length;
  const pendingWeekly = weeklySubmissions.filter((w) => w.status === 'Pending Review').length;
  const incompletePacksList = weeklySubmissions.filter(
    (w) =>
      w.checklist.some((c) => c.mandatory && !c.completed) ||
      (w.githubRequired !== false && !w.githubUrl.trim()) ||
      (w.liveRequired !== false && !w.liveUrl.trim()) ||
      (w.fridayDemoRequired !== false && !w.fridayVideoUrl.trim()) ||
      (Boolean(w.linkedInRequired) && !(w.linkedInProofUrl ?? '').trim())
  );
  const incompletePacks = incompletePacksList.length;
  const awaitingTrials = trials.filter((t) => t.evaluationStatus === 'Awaiting Decision').length;
  const issuedDocuments = documents.filter((d) => d.status === 'Issued').length;
  const pendingAttendanceRequests = adminAttendanceRequests.filter(
    (r) => r.status === 'Pending'
  ).length;

  // Today's attendance overview derived from active cohort, sample daily logs, approved leaves, and live intern clock-in session
  const TODAY_DATE = '2026-12-01';
  const activeCohort = interns.filter((i) => i.accountStatus !== 'Deactivated');
  const approvedTodayLeaveIds = new Set(
    adminAttendanceRequests
      .filter(
        (r) =>
          r.requestType === 'Leave' &&
          r.status === 'Approved' &&
          r.targetDate.includes(TODAY_DATE)
      )
      .map((r) => r.internId ?? r.internName)
  );

  let clockedInToday = 0;
  let clockedOutToday = 0;
  let onLeaveOrAbsent = 0;

  activeCohort.forEach((intern) => {
    const onLeave =
      approvedTodayLeaveIds.has(intern.id) || approvedTodayLeaveIds.has(intern.name);
    const rec = SAMPLE_ADMIN_ATTENDANCE.find(
      (a) => a.date === TODAY_DATE && (a.internId === intern.id || a.internName === intern.name)
    );

    if (intern.id === 'int-101') {
      if (attendanceSession.clockState === 'clocked-in') {
        clockedInToday += 1;
        return;
      }
      if (attendanceSession.clockState === 'clocked-out') {
        clockedOutToday += 1;
        return;
      }
    }

    if (onLeave || rec?.status === 'Leave' || rec?.status === 'Absent' || !rec) {
      onLeaveOrAbsent += 1;
    } else if (rec.checkOut === 'Active') {
      clockedInToday += 1;
    } else {
      clockedOutToday += 1;
    }
  });

  const selectedWeekPoint =
    WEEKLY_COHORT_CHART.find((w) => w.label === selectedChartWeek) ??
    WEEKLY_COHORT_CHART[WEEKLY_COHORT_CHART.length - 1];
  const activePercent =
    totalInterns > 0 ? Math.round((activeInterns / totalInterns) * 100) : 0;
  const trialPercent =
    totalInterns > 0 ? Math.round((trialInterns / totalInterns) * 100) : 0;
  const completedPercent =
    totalInterns > 0 ? Math.max(0, 100 - activePercent - trialPercent) : 0;
  const attendancePresentPercent =
    activeCohort.length > 0
      ? Math.round(((clockedInToday + clockedOutToday) / activeCohort.length) * 100)
      : 0;
  const openReviewQueueTotal = pendingReports + pendingWeekly + awaitingTrials;
  const totalUrgentActions =
    pendingReports + awaitingTrials + incompletePacks + pendingAttendanceRequests;
  const reportClearPercent =
    reportReviews.length > 0
      ? Math.round(((reportReviews.length - pendingReports) / reportReviews.length) * 100)
      : 100;
  const docIssuedPercent =
    documents.length > 0 ? Math.round((issuedDocuments / documents.length) * 100) : 0;
  const incompletePackPercent =
    weeklySubmissions.length > 0
      ? Math.round((incompletePacks / weeklySubmissions.length) * 100)
      : 0;

  return (
    <div className="space-y-7">
      <PageHeader
        title="Admin Dashboard"
        subtitle="Cohort operations overview, today's attendance status, review queues, trial approvals, and issued documents."
        breadcrumbRoot="VIRELEO Admin"
        breadcrumbSection="Admin Dashboard"
      />

      <DemoNoticeBanner message="Admin metrics and queues reflect local frontend demonstration records. No real permission enforcement or server sync is active in Phase 3." />

      {/* Section 1: Deep Navy Command Banner & Primary Operational KPIs */}
      <div className="space-y-5">
        <section
          aria-label="Cohort operations summary"
          className="rounded-xl bg-[#101C36] text-white border border-[#1E2E52] shadow-[0_10px_28px_-10px_rgba(16,28,54,0.32)] overflow-hidden bg-[radial-gradient(ellipse_at_top_right,rgba(49,87,200,0.28),transparent_58%),radial-gradient(ellipse_at_bottom_left,rgba(139,120,216,0.18),transparent_55%)]"
        >
          <div className="p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
            {/* Primary Executive Context Column */}
            <div className="max-w-2xl min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#B3BDD1] mb-2.5">
                <span className="font-display font-semibold tracking-[0.06em] text-[#8EA9FF]">
                  VIRELEO OPS
                </span>
                <span className="text-white/25" aria-hidden="true">·</span>
                <span>Fall 2026 Program Cycle</span>
                <span className="text-white/25 hidden sm:inline" aria-hidden="true">·</span>
                <span className="hidden sm:inline text-[#C2B6F2] font-medium tabular-nums">
                  {openReviewQueueTotal} open review{openReviewQueueTotal === 1 ? '' : 's'}
                </span>
              </div>

              <h2 className="font-display text-[22px] sm:text-[27px] font-semibold tracking-[-0.025em] leading-tight text-white text-balance">
                Cohort Operations Summary
              </h2>

              <p className="font-support text-sm text-[#CDD5E5] mt-2 leading-relaxed max-w-xl">
                Monitor intern onboarding, daily attendance cadence, trial conversion eligibility, and weekly deliverable compliance.
              </p>

              <div className="mt-5 pt-4 border-t border-white/[0.12] flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#B3BDD1] tabular-nums">
                <span>
                  <strong className="text-white font-mono">{clockedInToday}</strong> clocked in now
                </span>
                <span className="text-white/25" aria-hidden="true">·</span>
                <span>
                  <strong className="text-white font-mono">{pendingReports}</strong> daily reports queued
                </span>
                <span className="text-white/25" aria-hidden="true">·</span>
                <span>
                  <strong className="text-white font-mono">{awaitingTrials}</strong> trial decisions pending
                </span>
                <span className="text-white/25 hidden sm:inline" aria-hidden="true">·</span>
                <span className="hidden sm:inline">
                  <strong className="text-[#F0C27B] font-mono">{incompletePacks}</strong> incomplete pack{incompletePacks === 1 ? '' : 's'}
                </span>
              </div>
            </div>

            {/* Right Action Rail */}
            <div className="lg:pl-7 lg:border-l lg:border-white/[0.12] flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end justify-between gap-3 shrink-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onNavigate('admin-interns')}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-white hover:bg-[#F5F4F0] text-[#101C36] text-xs sm:text-sm font-semibold transition-colors duration-150 cursor-pointer whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  <span>Manage Interns</span>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('admin-trials')}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-white/[0.08] hover:bg-white/[0.14] border border-white/[0.16] text-white text-xs sm:text-sm font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  <span>Review Trial Decisions</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-4 text-xs text-[#C2CBE0] pt-1">
                <button
                  type="button"
                  onClick={() => onNavigate('admin-daily-reports')}
                  className="inline-flex items-center gap-1.5 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                >
                  <FileCheck className="w-3.5 h-3.5 text-[#F0C27B]" aria-hidden="true" />
                  <span>Daily Report Reviews</span>
                </button>
                <span className="text-white/25" aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => onNavigate('admin-weekly-submissions')}
                  className="inline-flex items-center gap-1.5 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Layers className="w-3.5 h-3.5 text-[#C2B6F2]" aria-hidden="true" />
                  <span>Weekly Submissions</span>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Primary Operational KPI Grid */}
        <section
          aria-label="Primary operational metrics"
          className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5"
        >
          {/* 1. Total Cohort Enrollment — multi-segment composition bar */}
          <KpiCard
            label="Total Cohort Enrollment"
            value={totalInterns}
            subValue="enrolled"
            icon={<Users className="w-4 h-4 text-[#3157C8]" />}
            iconWrapperClass="bg-[#3157C8]/[0.08] border border-[#3157C8]/20"
            status={
              <span className="text-xs font-mono font-semibold text-[#3157C8] tabular-nums">
                {activePercent}% active
              </span>
            }
            indicator={
              <div className="w-full h-1.5 bg-[#F0EFEA] rounded-full overflow-hidden flex">
                <div
                  className="h-full bg-[#3157C8] transition-all duration-200"
                  style={{ width: `${activePercent}%` }}
                  title={`Active: ${activeInterns}`}
                />
                {trialPercent > 0 && (
                  <div
                    className="h-full bg-[#8B78D8] transition-all duration-200"
                    style={{ width: `${trialPercent}%` }}
                    title={`In Trial: ${trialInterns}`}
                  />
                )}
                {completedPercent > 0 && (
                  <div
                    className="h-full bg-[#168568] transition-all duration-200"
                    style={{ width: `${completedPercent}%` }}
                    title={`Completed: ${completedInterns}`}
                  />
                )}
              </div>
            }
            footer={`${activeInterns} active · ${trialInterns} trial · ${completedInterns} completed`}
            onClick={() => onNavigate('admin-interns')}
          />

          {/* 2. Today's Attendance — live presence vs target threshold */}
          <KpiCard
            label="Today's Attendance"
            value={clockedInToday}
            subValue={`/ ${activeCohort.length} active`}
            icon={<CalendarClock className="w-4 h-4 text-[#168568]" />}
            iconWrapperClass="bg-[#168568]/[0.08] border border-[#168568]/20"
            status={
              <StatusText
                variant="inline"
                label={`${clockedOutToday} clocked out`}
                tone="success"
              />
            }
            indicator={
              <div className="relative w-full h-1.5 bg-[#F0EFEA] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#168568] rounded-full transition-all duration-200"
                  style={{ width: `${Math.min(100, attendancePresentPercent)}%` }}
                />
                <span
                  className="absolute top-0 bottom-0 w-px bg-[#17233B]/30"
                  style={{ left: '90%' }}
                  title="90% attendance benchmark"
                  aria-hidden="true"
                />
              </div>
            }
            footer={`${attendancePresentPercent}% present · ${onLeaveOrAbsent} on leave / unlogged`}
            onClick={() => onNavigate('admin-attendance')}
          />

          {/* 3. Pending Report Reviews — featured operational priority KPI */}
          <KpiCard
            variant="featured"
            label="Pending Report Reviews"
            value={pendingReports}
            subValue="queued"
            icon={<FileCheck className="w-4 h-4 text-[#A87224]" />}
            iconWrapperClass="bg-[#C58A36]/[0.12] border border-[#C58A36]/25"
            status={
              <StatusText
                variant="inline"
                label={pendingReports > 0 ? 'Queue Open' : 'All Clear'}
                tone={pendingReports > 0 ? 'warning' : 'success'}
              />
            }
            indicator={
              <div className="w-full h-1.5 bg-[#F0EFEA] rounded-full overflow-hidden flex">
                <div
                  className="h-full bg-[#3157C8] transition-all duration-200"
                  style={{ width: `${reportClearPercent}%` }}
                  title={`${reportClearPercent}% reviewed`}
                />
                {pendingReports > 0 && (
                  <div
                    className="h-full bg-[#C58A36] transition-all duration-200"
                    style={{ width: `${Math.max(0, 100 - reportClearPercent)}%` }}
                    title={`${pendingReports} awaiting review`}
                  />
                )}
              </div>
            }
            footer={`${pendingWeekly} weekly · ${incompletePacks} incomplete packs (${incompletePackPercent}%)`}
            onClick={() => onNavigate('admin-daily-reports')}
          />

          {/* 4. Trial & Documents — approval and issuance readiness */}
          <KpiCard
            label="Trial & Documents"
            value={awaitingTrials}
            subValue="awaiting"
            icon={<UserCheck className="w-4 h-4 text-[#8B78D8]" />}
            iconWrapperClass="bg-[#8B78D8]/[0.12] border border-[#8B78D8]/25"
            status={
              <StatusText
                variant="inline"
                label={`${issuedDocuments} docs issued`}
                tone="info"
              />
            }
            indicator={
              <div className="relative w-full h-1.5 bg-[#F0EFEA] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#8B78D8] rounded-full transition-all duration-200"
                  style={{ width: `${Math.min(100, docIssuedPercent)}%` }}
                />
              </div>
            }
            footer="Trial decisions & document issuance"
            onClick={() => onNavigate('admin-trials')}
          />
        </section>
      </div>

      {/* Section 2: Urgent Operations & Cohort Analytics */}
      <div className="pt-6 border-t border-[#E8E8E5]">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h2 className="font-display text-xs font-semibold uppercase tracking-[0.08em] text-[#68738A]">
            Urgent Operations &amp; Cohort Analytics
          </h2>
          <span className="text-xs font-mono font-medium text-[#17233B] tabular-nums">
            {totalUrgentActions} action item{totalUrgentActions === 1 ? '' : 's'} requiring review
          </span>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          {/* Pending Reviews & Urgent Operational Queues */}
          <div className="xl:col-span-5 flex flex-col">
            <SurfaceCard className="flex flex-col justify-between flex-1">
              <div>
                <SectionHeader
                  title="Pending Reviews & Urgent Actions"
                  description="Prioritized operational queues blocking cohort progression"
                  action={
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-mono font-semibold tabular-nums ${
                        totalUrgentActions > 0
                          ? 'bg-[#C58A36]/[0.10] border-[#C58A36]/25 text-[#A87224]'
                          : 'bg-[#168568]/[0.08] border-[#168568]/22 text-[#168568]'
                      }`}
                    >
                      <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{totalUrgentActions} open</span>
                    </span>
                  }
                />

                <ul className="divide-y divide-[#EFEFE9] mt-1">
                  {/* Daily Report Reviews Queue */}
                  <li className="py-2.5">
                    <button
                      type="button"
                      onClick={() => onNavigate('admin-daily-reports')}
                      className="w-full text-left flex items-start justify-between gap-3 group cursor-pointer hover:bg-[#FAF9F6] -mx-2 px-2 py-2 rounded-lg transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="text-sm font-semibold text-[#17233B] group-hover:text-[#3157C8] transition-colors">
                            Daily Report Reviews
                          </span>
                          <StatusText
                            variant="inline"
                            label={pendingReports > 0 ? 'Needs Review' : 'Cleared'}
                            tone={pendingReports > 0 ? 'warning' : 'success'}
                          />
                        </div>
                        <p className="font-support text-xs text-[#68738A] mt-1 leading-relaxed">
                          {pendingReports > 0
                            ? `${pendingReports} daily log${pendingReports === 1 ? '' : 's'} submitted by interns awaiting feedback.`
                            : 'All submitted daily reports have been reviewed.'}
                        </p>
                      </div>
                      <div className="flex items-center gap-2.5 shrink-0 pt-0.5">
                        <span
                          className={`text-sm font-mono font-semibold tabular-nums ${
                            pendingReports > 0 ? 'text-[#A87224]' : 'text-[#168568]'
                          }`}
                        >
                          {pendingReports}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-[#3157C8] group-hover:translate-x-0.5 transition-transform">
                          <span>Review</span>
                          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </span>
                      </div>
                    </button>
                  </li>

                  {/* Trial Evaluations Queue */}
                  <li className="py-2.5">
                    <button
                      type="button"
                      onClick={() => onNavigate('admin-trials')}
                      className="w-full text-left flex items-start justify-between gap-3 group cursor-pointer hover:bg-[#FAF9F6] -mx-2 px-2 py-2 rounded-lg transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="text-sm font-semibold text-[#17233B] group-hover:text-[#3157C8] transition-colors">
                            Trial Evaluation Decisions
                          </span>
                          <StatusText
                            variant="inline"
                            label={awaitingTrials > 0 ? 'Awaiting Approval' : 'Cleared'}
                            tone={awaitingTrials > 0 ? 'warning' : 'success'}
                          />
                        </div>
                        <p className="font-support text-xs text-[#68738A] mt-1 leading-relaxed">
                          Offer letters remain locked until Admin confirms trial completion.
                        </p>
                      </div>
                      <div className="flex items-center gap-2.5 shrink-0 pt-0.5">
                        <span
                          className={`text-sm font-mono font-semibold tabular-nums ${
                            awaitingTrials > 0 ? 'text-[#A87224]' : 'text-[#168568]'
                          }`}
                        >
                          {awaitingTrials}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-[#3157C8] group-hover:translate-x-0.5 transition-transform">
                          <span>Review</span>
                          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </span>
                      </div>
                    </button>
                  </li>

                  {/* Incomplete Weekly Packs */}
                  <li className="py-2.5">
                    <button
                      type="button"
                      onClick={() => onNavigate('admin-weekly-submissions')}
                      className="w-full text-left flex items-start justify-between gap-3 group cursor-pointer hover:bg-[#FAF9F6] -mx-2 px-2 py-2 rounded-lg transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="text-sm font-semibold text-[#17233B] group-hover:text-[#3157C8] transition-colors">
                            Incomplete Weekly Packs
                          </span>
                          <StatusText
                            variant="inline"
                            label={incompletePacks > 0 ? 'Action Needed' : 'Complete'}
                            tone={incompletePacks > 0 ? 'danger' : 'success'}
                          />
                        </div>
                        <p className="font-support text-xs text-[#68738A] mt-1 leading-relaxed">
                          {incompletePacks > 0
                            ? incompletePacksList
                                .map((w) => `Week ${w.weekNumber} (${w.internName})`)
                                .join(' · ')
                            : 'All submitted weekly packs currently include mandatory deliverables.'}
                        </p>
                      </div>
                      <div className="flex items-center gap-2.5 shrink-0 pt-0.5">
                        <span
                          className={`text-sm font-mono font-semibold tabular-nums ${
                            incompletePacks > 0 ? 'text-[#B54147]' : 'text-[#168568]'
                          }`}
                        >
                          {incompletePacks}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-[#3157C8] group-hover:translate-x-0.5 transition-transform">
                          <span>Inspect</span>
                          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </span>
                      </div>
                    </button>
                  </li>

                  {/* Attendance Requests */}
                  <li className="py-2.5">
                    <button
                      type="button"
                      onClick={() => onNavigate('admin-attendance')}
                      className="w-full text-left flex items-start justify-between gap-3 group cursor-pointer hover:bg-[#FAF9F6] -mx-2 px-2 py-2 rounded-lg transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="text-sm font-semibold text-[#17233B] group-hover:text-[#3157C8] transition-colors">
                            Attendance &amp; Leave Requests
                          </span>
                          <StatusText
                            variant="inline"
                            label={pendingAttendanceRequests > 0 ? 'Pending Review' : 'Up to Date'}
                            tone={pendingAttendanceRequests > 0 ? 'info' : 'success'}
                          />
                        </div>
                        <p className="font-support text-xs text-[#68738A] mt-1 leading-relaxed">
                          Review leave applications and time-log correction requests.
                        </p>
                      </div>
                      <div className="flex items-center gap-2.5 shrink-0 pt-0.5">
                        <span
                          className={`text-sm font-mono font-semibold tabular-nums ${
                            pendingAttendanceRequests > 0 ? 'text-[#3157C8]' : 'text-[#168568]'
                          }`}
                        >
                          {pendingAttendanceRequests}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-[#3157C8] group-hover:translate-x-0.5 transition-transform">
                          <span>Review</span>
                          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </span>
                      </div>
                    </button>
                  </li>
                </ul>
              </div>

              <div className="mt-3 pt-3.5 border-t border-[#EFEFE9] flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-[#68738A] inline-flex items-center gap-1.5 tabular-nums">
                  <FolderCog className="w-3.5 h-3.5 text-[#3157C8]" aria-hidden="true" />
                  <span>{issuedDocuments} official documents issued</span>
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate('admin-documents')}
                  className="inline-flex items-center gap-1 font-medium text-[#3157C8] hover:text-[#2646A8] cursor-pointer"
                >
                  <span>Documents Center</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </SurfaceCard>
          </div>

          {/* Cohort Attendance & Submission Compliance Responsive SVG Chart */}
          <div className="xl:col-span-7 flex flex-col">
            <ChartContainer
              title="Cohort Attendance & Deliverable Compliance"
              subtitle="Weekly average attendance % vs weekly submission completion %"
              className="flex-1"
              headerAction={
                <div className="flex flex-wrap items-center gap-4 text-xs text-[#68738A]">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-[2px] bg-[#3157C8]" aria-hidden="true" />
                    Attendance %
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-[2px] bg-[#8B78D8]" aria-hidden="true" />
                    Submissions %
                  </span>
                </div>
              }
              footer={
                <>
                  <span className="font-support text-[#68738A]">
                    Hover or select a week pair to inspect cohort compliance rates
                  </span>
                  <button
                    type="button"
                    onClick={() => onNavigate('admin-performance')}
                    className="inline-flex items-center gap-1 font-medium text-[#3157C8] hover:text-[#2646A8] cursor-pointer whitespace-nowrap"
                  >
                    <span>Performance analytics</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </>
              }
            >
              {/* Clean Inline Week Readout Strip */}
              <div className="py-3 border-b border-[#EFEFE9] flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 text-xs">
                  <span className="font-semibold text-[#17233B]">{selectedWeekPoint.label}</span>
                  <span className="text-[#D2D4CE]" aria-hidden="true">·</span>
                  <span className="text-[#68738A]">Cohort Weekly Benchmark</span>
                </div>
                <div className="flex items-center gap-4 text-xs font-mono tabular-nums">
                  <span className="text-[#3157C8] font-semibold">
                    {selectedWeekPoint.attendance}%{' '}
                    <span className="text-[#68738A] font-normal">attendance</span>
                  </span>
                  <span className="text-[#D2D4CE]" aria-hidden="true">|</span>
                  <span className="text-[#6F5CC4] font-semibold">
                    {selectedWeekPoint.submissions}%{' '}
                    <span className="text-[#68738A] font-normal">submissions</span>
                  </span>
                </div>
              </div>

              <div className="mt-4 flex-1 flex flex-col justify-end">
                {(() => {
                  const svgW = 540;
                  const svgH = 216;
                  const padL = 38;
                  const padR = 16;
                  const padT = 22;
                  const padB = 30;
                  const plotW = svgW - padL - padR;
                  const plotH = svgH - padT - padB;
                  const baseY = padT + plotH;
                  const targetY = baseY - 0.9 * plotH;
                  const yTicks = [100, 75, 50, 25];
                  const slotWidth = plotW / Math.max(1, WEEKLY_COHORT_CHART.length);
                  const singleBarW = Math.min(18, slotWidth * 0.24);
                  const barGap = 4;

                  return (
                    <svg
                      viewBox={`0 0 ${svgW} ${svgH}`}
                      className="w-full h-56 overflow-visible"
                      role="img"
                      aria-label="Cohort weekly attendance and submission compliance chart"
                    >
                      {/* Y-axis horizontal dashed gridlines */}
                      {yTicks.map((pct) => {
                        const y = baseY - (pct / 100) * plotH;
                        return (
                          <g key={pct}>
                            <line
                              x1={padL}
                              x2={svgW - padR}
                              y1={y}
                              y2={y}
                              stroke="#E8E8E5"
                              strokeDasharray="3 3"
                            />
                            <text
                              x={padL - 8}
                              y={y + 3.5}
                              textAnchor="end"
                              fontSize="10"
                              fill="#68738A"
                              className="font-mono tabular-nums"
                            >
                              {pct}%
                            </text>
                          </g>
                        );
                      })}

                      {/* Baseline axis */}
                      <line x1={padL} x2={svgW - padR} y1={baseY} y2={baseY} stroke="#E8E8E5" strokeWidth="1" />

                      {/* 90% Target benchmark line */}
                      <line
                        x1={padL}
                        x2={svgW - padR}
                        y1={targetY}
                        y2={targetY}
                        stroke="#3157C8"
                        strokeOpacity="0.45"
                        strokeDasharray="4 3"
                      />
                      <rect x={svgW - padR - 64} y={targetY - 14} width={64} height={13} fill="#FFFFFF" />
                      <text
                        x={svgW - padR}
                        y={targetY - 4}
                        textAnchor="end"
                        fontSize="9.5"
                        fontWeight="600"
                        fill="#3157C8"
                        className="font-mono"
                      >
                        Target 90%
                      </text>

                      {/* Grouped Bars */}
                      {WEEKLY_COHORT_CHART.map((wk, idx) => {
                        const isSelected = wk.label === selectedWeekPoint.label;
                        const centerX = padL + slotWidth * idx + slotWidth / 2;
                        const groupW = singleBarW * 2 + barGap;
                        const leftBarX = centerX - groupW / 2;
                        const rightBarX = leftBarX + singleBarW + barGap;

                        const attH = (Math.max(4, Math.min(100, wk.attendance)) / 100) * plotH;
                        const subH = (Math.max(4, Math.min(100, wk.submissions)) / 100) * plotH;
                        const attY = baseY - attH;
                        const subY = baseY - subH;

                        return (
                          <g
                            key={wk.label}
                            tabIndex={0}
                            role="button"
                            aria-label={`${wk.label}: ${wk.attendance}% attendance, ${wk.submissions}% submissions`}
                            onMouseEnter={() => setSelectedChartWeek(wk.label)}
                            onFocus={() => setSelectedChartWeek(wk.label)}
                            onClick={() => setSelectedChartWeek(wk.label)}
                            className="cursor-pointer focus:outline-none"
                          >
                            {/* Hit target */}
                            <rect
                              x={padL + slotWidth * idx}
                              y={padT}
                              width={slotWidth}
                              height={plotH + padB}
                              fill="transparent"
                            />

                            {/* Hover / Active Backdrop */}
                            {isSelected && (
                              <rect
                                x={leftBarX - 5}
                                y={padT}
                                width={groupW + 10}
                                height={plotH}
                                rx={6}
                                fill="#F5F4F0"
                                fillOpacity="0.65"
                              />
                            )}

                            {/* Background tracks */}
                            <rect
                              x={leftBarX}
                              y={padT}
                              width={singleBarW}
                              height={plotH}
                              rx={3.5}
                              fill="#F5F4F0"
                            />
                            <rect
                              x={rightBarX}
                              y={padT}
                              width={singleBarW}
                              height={plotH}
                              rx={3.5}
                              fill="#F5F4F0"
                            />

                            {/* Attendance % bar */}
                            <rect
                              x={leftBarX}
                              y={attY}
                              width={singleBarW}
                              height={attH}
                              rx={3.5}
                              fill={isSelected ? '#3157C8' : 'rgba(49, 87, 200, 0.78)'}
                            />

                            {/* Submissions % bar */}
                            <rect
                              x={rightBarX}
                              y={subY}
                              width={singleBarW}
                              height={subH}
                              rx={3.5}
                              fill={isSelected ? '#8B78D8' : 'rgba(139, 120, 216, 0.78)'}
                            />

                            {/* Value pair readout */}
                            <text
                              x={centerX}
                              y={Math.min(attY, subY) - 6}
                              textAnchor="middle"
                              fontSize="10"
                              fontWeight={isSelected ? '600' : '500'}
                              fill={isSelected ? '#17233B' : '#68738A'}
                              className="font-mono tabular-nums"
                            >
                              {wk.attendance}/{wk.submissions}
                            </text>

                            {/* X-axis label */}
                            <text
                              x={centerX}
                              y={baseY + 19}
                              textAnchor="middle"
                              fontSize="11.5"
                              fontWeight={isSelected ? '600' : '400'}
                              fill={isSelected ? '#17233B' : '#68738A'}
                            >
                              {wk.label}
                            </text>
                          </g>
                        );
                      })}
                    </svg>
                  );
                })()}
              </div>
            </ChartContainer>
          </div>
        </div>
      </div>

      {/* Section 3: Recent Audit Trail & Quick Management Actions */}
      <div className="pt-6 border-t border-[#E8E8E5]">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-xs font-semibold uppercase tracking-[0.08em] text-[#68738A]">
            Audit Activity &amp; Management Actions
          </h2>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          <div className="xl:col-span-8 flex flex-col">
            <SurfaceCard className="flex-1">
              <SectionHeader
                title="Recent Admin Activities"
                description="Latest administrative approvals, document issuance, and review actions"
                action={
                  <button
                    type="button"
                    onClick={() => onNavigate('admin-audit-logs')}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#3157C8] hover:text-[#2646A8] cursor-pointer"
                  >
                    <ClipboardCheck className="w-3.5 h-3.5" />
                    <span>Full Audit Logs</span>
                  </button>
                }
              />

              {auditLogs.length > 0 ? (
                <div className="divide-y divide-[#EFEFE9]">
                  {auditLogs.slice(0, 4).map((log) => (
                    <div
                      key={log.id}
                      className="py-3.5 first:pt-4 last:pb-1 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-medium text-[#17233B]">{log.action}</span>
                          <span className="text-[#D2D4CE]" aria-hidden="true">·</span>
                          <span className="text-xs font-medium text-[#3157C8]">
                            {log.relatedRecord}
                          </span>
                        </div>
                        <p className="font-support text-xs text-[#68738A] mt-1 leading-relaxed">
                          {log.description}
                        </p>
                      </div>
                      <div className="text-xs text-[#68738A] sm:text-right tabular-nums shrink-0">
                        <div className="font-medium text-[#17233B]">{log.actor}</div>
                        <div className="font-mono text-[11px] text-[#68738A] mt-0.5">{log.timestamp}</div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="mt-4">
                  <EmptyState
                    icon={<ClipboardCheck className="w-5 h-5 text-[#68738A]" />}
                    title="No admin activities logged"
                    description="Administrative approvals, document updates, and review actions will appear here."
                  />
                </div>
              )}
            </SurfaceCard>
          </div>

          <div className="xl:col-span-4 flex flex-col">
            <SurfaceCard className="flex flex-col justify-between flex-1">
              <div>
                <SectionHeader
                  title="Quick Management"
                  description="Direct jumps to high-frequency administrative consoles"
                />

                <div className="divide-y divide-[#EFEFE9] mt-1">
                  <button
                    type="button"
                    onClick={() => onNavigate('admin-interns')}
                    className="w-full py-3 flex items-center justify-between gap-3 text-left group cursor-pointer hover:bg-[#FAF9F6] -mx-2 px-2 rounded-lg transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#17233B] group-hover:text-[#3157C8] transition-colors">
                        Intern Directory &amp; Profiles
                      </p>
                      <p className="font-support text-xs text-[#68738A] mt-0.5">
                        Manage cohort assignments, mentors, and statuses
                      </p>
                    </div>
                    <ArrowRight className="w-4 h-4 text-[#68738A] group-hover:text-[#3157C8] shrink-0 transition-colors" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onNavigate('admin-task-builder')}
                    className="w-full py-3 flex items-center justify-between gap-3 text-left group cursor-pointer hover:bg-[#FAF9F6] -mx-2 px-2 rounded-lg transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#17233B] group-hover:text-[#3157C8] transition-colors">
                        Weekly Task Builder
                      </p>
                      <p className="font-support text-xs text-[#68738A] mt-0.5">
                        Publish sprint checklists and mandatory deliverables
                      </p>
                    </div>
                    <ArrowRight className="w-4 h-4 text-[#68738A] group-hover:text-[#3157C8] shrink-0 transition-colors" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onNavigate('admin-documents')}
                    className="w-full py-3 flex items-center justify-between gap-3 text-left group cursor-pointer hover:bg-[#FAF9F6] -mx-2 px-2 rounded-lg transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#17233B] group-hover:text-[#3157C8] transition-colors">
                        Documents &amp; Letters
                      </p>
                      <p className="font-support text-xs text-[#68738A] mt-0.5">
                        Issue offer letters and internship certificates
                      </p>
                    </div>
                    <ArrowRight className="w-4 h-4 text-[#68738A] group-hover:text-[#3157C8] shrink-0 transition-colors" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onNavigate('admin-performance')}
                    className="w-full py-3 flex items-center justify-between gap-3 text-left group cursor-pointer hover:bg-[#FAF9F6] -mx-2 px-2 rounded-lg transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#17233B] group-hover:text-[#3157C8] transition-colors">
                        Performance Analytics
                      </p>
                      <p className="font-support text-xs text-[#68738A] mt-0.5">
                        Inspect competency rubrics and cohort velocity
                      </p>
                    </div>
                    <ArrowRight className="w-4 h-4 text-[#68738A] group-hover:text-[#3157C8] shrink-0 transition-colors" />
                  </button>
                </div>
              </div>
            </SurfaceCard>
          </div>
        </div>
      </div>
    </div>
  );
};
