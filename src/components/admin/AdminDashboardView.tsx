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

        {/* Section 1: Overview Banner, Primary KPIs & Cohort Lifecycle Strip */}
      <div className="space-y-5">
        <section
          aria-label="Cohort operations summary"
          className="rounded-xl bg-white border border-[#E2E6EE] shadow-[0_1px_3px_rgba(15,23,40,0.03)] overflow-hidden bg-[radial-gradient(ellipse_at_top_left,rgba(109,84,207,0.055),transparent_55%),radial-gradient(ellipse_at_bottom_right,rgba(37,84,199,0.05),transparent_55%)]"
        >
          <div className="p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
            {/* Primary Context Column */}
            <div className="max-w-2xl min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#667085] mb-2.5">
                <span className="font-display font-semibold tracking-[0.06em] text-[#6D54CF]">
                  VIRELEO OPS
                </span>
                <span className="text-[#CBD3E1]" aria-hidden="true">·</span>
                <span>Fall 2026 Program Cycle</span>
                <span className="text-[#CBD3E1] hidden sm:inline" aria-hidden="true">·</span>
                <span className="hidden sm:inline text-[#2554C7] font-medium tabular-nums">
                  {openReviewQueueTotal} open reviews
                </span>
              </div>

              <h2 className="font-display text-[22px] sm:text-[26px] font-semibold tracking-[-0.025em] leading-tight text-[#0F1728]">
                Cohort Operations Summary
              </h2>

              <p className="text-sm text-[#344054] mt-2 leading-relaxed max-w-xl">
                Monitor intern onboarding, daily attendance cadence, trial conversion eligibility, and weekly deliverable compliance.
              </p>

              <div className="mt-5 pt-4 border-t border-[#EEF1F6] flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#667085] tabular-nums">
                <span>
                  <strong className="text-[#0F1728] font-mono">{clockedInToday}</strong> clocked in now
                </span>
                <span className="text-[#CBD3E1]" aria-hidden="true">|</span>
                <span>
                  <strong className="text-[#0F1728] font-mono">{pendingReports}</strong> daily reports queued
                </span>
                <span className="text-[#CBD3E1]" aria-hidden="true">|</span>
                <span>
                  <strong className="text-[#0F1728] font-mono">{awaitingTrials}</strong> trial decisions pending
                </span>
              </div>
            </div>

            {/* Right Action Rail */}
            <div className="lg:pl-7 lg:border-l lg:border-[#E2E6EE] flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end justify-between gap-3 shrink-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onNavigate('admin-interns')}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#0F1B38] hover:bg-[#1A2B52] text-xs sm:text-sm font-medium text-white transition-colors duration-150 cursor-pointer whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2554C7]"
                >
                  <span>Manage Interns</span>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('admin-trials')}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-white hover:bg-[#F7F8FA] border border-[#E2E6EE] text-xs sm:text-sm font-medium text-[#0F1728] transition-colors duration-150 cursor-pointer whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2554C7]"
                >
                  <span>Review Trial Decisions</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-4 text-xs text-[#667085] pt-1">
                <button
                  type="button"
                  onClick={() => onNavigate('admin-daily-reports')}
                  className="inline-flex items-center gap-1.5 hover:text-[#0F1728] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <FileCheck className="w-3.5 h-3.5 text-[#B46914]" aria-hidden="true" />
                  <span>Daily Report Reviews</span>
                </button>
                <span className="text-[#CBD3E1]" aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => onNavigate('admin-weekly-submissions')}
                  className="inline-flex items-center gap-1.5 hover:text-[#0F1728] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Layers className="w-3.5 h-3.5 text-[#6D54CF]" aria-hidden="true" />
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
            icon={<Users className="w-4 h-4 text-[#2554C7]" />}
            iconWrapperClass="bg-[#2554C7]/[0.08] border border-[#2554C7]/20"
            status={
              <span className="text-xs font-mono font-semibold text-[#2554C7] tabular-nums">
                {activePercent}% active
              </span>
            }
            indicator={
              <div className="w-full h-2 bg-[#F1F4F9] rounded-full overflow-hidden flex">
                <div
                  className="h-full bg-[#2554C7] transition-all duration-200"
                  style={{ width: `${activePercent}%` }}
                  title={`Active: ${activeInterns}`}
                />
                {trialPercent > 0 && (
                  <div
                    className="h-full bg-[#6D54CF] transition-all duration-200"
                    style={{ width: `${trialPercent}%` }}
                    title={`In Trial: ${trialInterns}`}
                  />
                )}
                {completedPercent > 0 && (
                  <div
                    className="h-full bg-[#127A5A] transition-all duration-200"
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
            icon={<CalendarClock className="w-4 h-4 text-[#127A5A]" />}
            iconWrapperClass="bg-[#127A5A]/[0.08] border border-[#127A5A]/20"
            status={
              <StatusText
                variant="inline"
                label={`${clockedOutToday} clocked out`}
                tone="success"
              />
            }
            indicator={
              <div className="relative w-full h-2 bg-[#F1F4F9] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#127A5A] rounded-full transition-all duration-200"
                  style={{ width: `${Math.min(100, attendancePresentPercent)}%` }}
                />
                <span
                  className="absolute top-0 bottom-0 w-px bg-[#0F1728]/25"
                  style={{ left: '90%' }}
                  title="90% attendance benchmark"
                  aria-hidden="true"
                />
              </div>
            }
            footer={`${attendancePresentPercent}% present · ${onLeaveOrAbsent} on leave / unlogged`}
            onClick={() => onNavigate('admin-attendance')}
          />

          {/* 3. Pending Report Reviews — operational urgency gauge */}
          <KpiCard
            label="Pending Report Reviews"
            value={pendingReports}
            subValue="queued"
            icon={<FileCheck className="w-4 h-4 text-[#B46914]" />}
            iconWrapperClass="bg-[#B46914]/[0.10] border border-[#B46914]/25"
            status={
              <StatusText
                variant="inline"
                label={pendingReports > 0 ? 'Queue Open' : 'All Clear'}
                tone={pendingReports > 0 ? 'warning' : 'success'}
              />
            }
            indicator={
              <div className="w-full h-2 bg-[#F1F4F9] rounded-full overflow-hidden flex">
                <div
                  className="h-full bg-[#2554C7] transition-all duration-200"
                  style={{ width: `${reportClearPercent}%` }}
                  title={`${reportClearPercent}% reviewed`}
                />
                {pendingReports > 0 && (
                  <div
                    className="h-full bg-[#B46914] transition-all duration-200"
                    style={{ width: `${Math.max(0, 100 - reportClearPercent)}%` }}
                    title={`${pendingReports} awaiting review`}
                  />
                )}
              </div>
            }
            footer={`${pendingWeekly} weekly · ${incompletePacks} incomplete packs`}
            onClick={() => onNavigate('admin-daily-reports')}
          />

          {/* 4. Trial & Documents — approval and issuance readiness */}
          <KpiCard
            label="Trial & Documents"
            value={awaitingTrials}
            subValue="awaiting"
            icon={<UserCheck className="w-4 h-4 text-[#6D54CF]" />}
            iconWrapperClass="bg-[#6D54CF]/[0.10] border border-[#6D54CF]/25"
            status={
              <StatusText
                variant="inline"
                label={`${issuedDocuments} docs issued`}
                tone="info"
              />
            }
            indicator={
              <div className="relative w-full h-2 bg-[#F1F4F9] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#6D54CF] rounded-full transition-all duration-200"
                  style={{ width: `${Math.min(100, docIssuedPercent)}%` }}
                />
              </div>
            }
            footer="Trial decisions & document issuance"
            onClick={() => onNavigate('admin-trials')}
          />
        </section>

        {/* Unified Cohort Lifecycle & Pack Readiness Bar */}
        <SurfaceCard padding="none" className="overflow-hidden">
          <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#EEF1F6]">
            <div className="p-4 sm:px-5 sm:py-4 border-r lg:border-r-0 border-[#EEF1F6]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11.5px] font-medium uppercase tracking-[0.04em] text-[#667085]">
                  Active Interns
                </span>
                <span className="w-2 h-2 rounded-xs bg-[#2554C7]" aria-hidden="true" />
              </div>
              <div className="mt-1.5 flex items-baseline justify-between gap-2 tabular-nums">
                <span className="text-xl font-semibold font-mono text-[#0F1728]">
                  {activeInterns}
                </span>
                <span className="text-xs font-mono text-[#667085]">{activePercent}%</span>
              </div>
              <div className="mt-2 w-full h-1 bg-[#F1F4F9] rounded-full overflow-hidden">
                <div className="h-full bg-[#2554C7] rounded-full" style={{ width: `${activePercent}%` }} />
              </div>
            </div>

            <div className="p-4 sm:px-5 sm:py-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11.5px] font-medium uppercase tracking-[0.04em] text-[#667085]">
                  Interns In Trial
                </span>
                <span className="w-2 h-2 rounded-xs bg-[#6D54CF]" aria-hidden="true" />
              </div>
              <div className="mt-1.5 flex items-baseline justify-between gap-2 tabular-nums">
                <span className="text-xl font-semibold font-mono text-[#5A42B8]">
                  {trialInterns}
                </span>
                <span className="text-xs font-mono text-[#667085]">{trialPercent}%</span>
              </div>
              <div className="mt-2 w-full h-1 bg-[#F1F4F9] rounded-full overflow-hidden">
                <div className="h-full bg-[#6D54CF] rounded-full" style={{ width: `${trialPercent}%` }} />
              </div>
            </div>

            <div className="p-4 sm:px-5 sm:py-4 border-r lg:border-r-0 border-[#EEF1F6]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11.5px] font-medium uppercase tracking-[0.04em] text-[#667085]">
                  Completed
                </span>
                <span className="w-2 h-2 rounded-xs bg-[#127A5A]" aria-hidden="true" />
              </div>
              <div className="mt-1.5 flex items-baseline justify-between gap-2 tabular-nums">
                <span className="text-xl font-semibold font-mono text-[#127A5A]">
                  {completedInterns}
                </span>
                <span className="text-xs font-mono text-[#667085]">
                  {totalInterns > 0 ? Math.round((completedInterns / totalInterns) * 100) : 0}%
                </span>
              </div>
              <div className="mt-2 w-full h-1 bg-[#F1F4F9] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#127A5A] rounded-full"
                  style={{
                    width: `${totalInterns > 0 ? Math.round((completedInterns / totalInterns) * 100) : 0}%`,
                  }}
                />
              </div>
            </div>

            <div className="p-4 sm:px-5 sm:py-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11.5px] font-medium uppercase tracking-[0.04em] text-[#667085]">
                  Incomplete Packs
                </span>
                <span className="w-2 h-2 rounded-xs bg-[#B46914]" aria-hidden="true" />
              </div>
              <div className="mt-1.5 flex items-baseline justify-between gap-2 tabular-nums">
                <span className="text-xl font-semibold font-mono text-[#9C5B11]">
                  {incompletePacks}
                </span>
                <span className="text-xs font-mono text-[#667085]">{incompletePackPercent}%</span>
              </div>
              <div className="mt-2 w-full h-1 bg-[#F1F4F9] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#B46914] rounded-full"
                  style={{ width: `${incompletePackPercent}%` }}
                />
              </div>
            </div>
          </div>
        </SurfaceCard>
      </div>

      {/* Section 2: Urgent Operations & Cohort Analytics */}
      <div className="pt-6 border-t border-[#E2E6EE]">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h2 className="font-display text-xs font-semibold uppercase tracking-[0.08em] text-[#667085]">
            Urgent Operations &amp; Cohort Analytics
          </h2>
          <span className="text-xs font-mono font-medium text-[#0F1728] tabular-nums">
            {totalUrgentActions} action item{totalUrgentActions === 1 ? '' : 's'} requiring review
          </span>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          {/* Pending Reviews & Urgent Operational Queues (Left for immediate first-read focus) */}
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
                          ? 'bg-[#B46914]/[0.08] border-[#B46914]/25 text-[#9C5B11]'
                          : 'bg-[#127A5A]/[0.07] border-[#127A5A]/22 text-[#127A5A]'
                      }`}
                    >
                      <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{totalUrgentActions} open</span>
                    </span>
                  }
                />

                <ul className="divide-y divide-[#EEF1F6] mt-1">
                  {/* Daily Report Reviews Queue */}
                  <li className="py-2.5">
                    <button
                      type="button"
                      onClick={() => onNavigate('admin-daily-reports')}
                      className="w-full text-left flex items-start justify-between gap-3 group cursor-pointer hover:bg-[#F7F8FA] -mx-2 px-2 py-2 rounded-lg transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="text-sm font-semibold text-[#0F1728] group-hover:text-[#2554C7] transition-colors">
                            Daily Report Reviews
                          </span>
                          <StatusText
                            variant="inline"
                            label={pendingReports > 0 ? 'Needs Review' : 'Cleared'}
                            tone={pendingReports > 0 ? 'warning' : 'success'}
                          />
                        </div>
                        <p className="text-xs text-[#667085] mt-1 leading-relaxed">
                          {pendingReports > 0
                            ? `${pendingReports} daily log${pendingReports === 1 ? '' : 's'} submitted by interns awaiting feedback.`
                            : 'All submitted daily reports have been reviewed.'}
                        </p>
                      </div>
                      <div className="flex items-center gap-2.5 shrink-0 pt-0.5">
                        <span
                          className={`text-sm font-mono font-semibold tabular-nums ${
                            pendingReports > 0 ? 'text-[#9C5B11]' : 'text-[#127A5A]'
                          }`}
                        >
                          {pendingReports}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-[#2554C7] group-hover:translate-x-0.5 transition-transform">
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
                      className="w-full text-left flex items-start justify-between gap-3 group cursor-pointer hover:bg-[#F7F8FA] -mx-2 px-2 py-2 rounded-lg transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="text-sm font-semibold text-[#0F1728] group-hover:text-[#2554C7] transition-colors">
                            Trial Evaluation Decisions
                          </span>
                          <StatusText
                            variant="inline"
                            label={awaitingTrials > 0 ? 'Awaiting Approval' : 'Cleared'}
                            tone={awaitingTrials > 0 ? 'warning' : 'success'}
                          />
                        </div>
                        <p className="text-xs text-[#667085] mt-1 leading-relaxed">
                          Offer letters remain locked until Admin confirms trial completion.
                        </p>
                      </div>
                      <div className="flex items-center gap-2.5 shrink-0 pt-0.5">
                        <span
                          className={`text-sm font-mono font-semibold tabular-nums ${
                            awaitingTrials > 0 ? 'text-[#9C5B11]' : 'text-[#127A5A]'
                          }`}
                        >
                          {awaitingTrials}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-[#2554C7] group-hover:translate-x-0.5 transition-transform">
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
                      className="w-full text-left flex items-start justify-between gap-3 group cursor-pointer hover:bg-[#F7F8FA] -mx-2 px-2 py-2 rounded-lg transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="text-sm font-semibold text-[#0F1728] group-hover:text-[#2554C7] transition-colors">
                            Incomplete Weekly Packs
                          </span>
                          <StatusText
                            variant="inline"
                            label={incompletePacks > 0 ? 'Action Needed' : 'Complete'}
                            tone={incompletePacks > 0 ? 'danger' : 'success'}
                          />
                        </div>
                        <p className="text-xs text-[#667085] mt-1 leading-relaxed">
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
                            incompletePacks > 0 ? 'text-[#B43232]' : 'text-[#127A5A]'
                          }`}
                        >
                          {incompletePacks}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-[#2554C7] group-hover:translate-x-0.5 transition-transform">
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
                      className="w-full text-left flex items-start justify-between gap-3 group cursor-pointer hover:bg-[#F7F8FA] -mx-2 px-2 py-2 rounded-lg transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="text-sm font-semibold text-[#0F1728] group-hover:text-[#2554C7] transition-colors">
                            Attendance &amp; Leave Requests
                          </span>
                          <StatusText
                            variant="inline"
                            label={pendingAttendanceRequests > 0 ? 'Pending Review' : 'Up to Date'}
                            tone={pendingAttendanceRequests > 0 ? 'info' : 'success'}
                          />
                        </div>
                        <p className="text-xs text-[#667085] mt-1 leading-relaxed">
                          Review leave applications and time-log correction requests.
                        </p>
                      </div>
                      <div className="flex items-center gap-2.5 shrink-0 pt-0.5">
                        <span
                          className={`text-sm font-mono font-semibold tabular-nums ${
                            pendingAttendanceRequests > 0 ? 'text-[#2554C7]' : 'text-[#127A5A]'
                          }`}
                        >
                          {pendingAttendanceRequests}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-[#2554C7] group-hover:translate-x-0.5 transition-transform">
                          <span>Review</span>
                          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </span>
                      </div>
                    </button>
                  </li>
                </ul>
              </div>

              <div className="mt-3 pt-3.5 border-t border-[#EEF1F6] flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-[#667085] inline-flex items-center gap-1.5 tabular-nums">
                  <FolderCog className="w-3.5 h-3.5 text-[#2554C7]" aria-hidden="true" />
                  <span>{issuedDocuments} official documents issued</span>
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate('admin-documents')}
                  className="inline-flex items-center gap-1 font-medium text-[#2554C7] hover:text-[#1D44A6] cursor-pointer"
                >
                  <span>Documents Center</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </SurfaceCard>
          </div>

          {/* Cohort Attendance & Submission Compliance Chart */}
          <div className="xl:col-span-7 flex flex-col">
            <ChartContainer
              title="Cohort Attendance & Deliverable Compliance"
              subtitle="Weekly average attendance % vs weekly submission completion %"
              className="flex-1"
              headerAction={
                <div className="flex flex-wrap items-center gap-4 text-xs text-[#667085]">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-xs bg-[#2554C7]" aria-hidden="true" />
                    Attendance %
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-xs bg-[#6D54CF]" aria-hidden="true" />
                    Submissions %
                  </span>
                </div>
              }
              footer={
                <>
                  <span className="text-[#667085]">
                    Hover or select a week pair to inspect cohort compliance rates
                  </span>
                  <button
                    type="button"
                    onClick={() => onNavigate('admin-performance')}
                    className="inline-flex items-center gap-1 font-medium text-[#2554C7] hover:text-[#1D44A6] cursor-pointer whitespace-nowrap"
                  >
                    <span>Performance analytics</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </>
              }
            >
              {/* Clean Inline Week Readout Strip */}
              <div className="py-3 border-b border-[#EEF1F6] flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 text-xs">
                  <span className="font-semibold text-[#0F1728]">{selectedWeekPoint.label}</span>
                  <span className="text-[#CBD3E1]" aria-hidden="true">·</span>
                  <span className="text-[#667085]">Cohort Weekly Benchmark</span>
                </div>
                <div className="flex items-center gap-4 text-xs font-mono tabular-nums">
                  <span className="text-[#2554C7] font-semibold">
                    {selectedWeekPoint.attendance}%{' '}
                    <span className="text-[#667085] font-normal">attendance</span>
                  </span>
                  <span className="text-[#CBD3E1]" aria-hidden="true">|</span>
                  <span className="text-[#5A42B8] font-semibold">
                    {selectedWeekPoint.submissions}%{' '}
                    <span className="text-[#667085] font-normal">submissions</span>
                  </span>
                </div>
              </div>

              <div className="mt-4 flex-1 flex flex-col justify-end">
                <div className="relative h-56 flex items-end justify-between gap-2 sm:gap-4 pt-7 pb-2 pl-7 sm:pl-9 pr-1 border-b border-[#E2E6EE]">
                  {/* Horizontal reference grid lines */}
                  <div className="absolute inset-x-0 top-7 bottom-2 pointer-events-none flex flex-col justify-between">
                    {[100, 75, 50, 25].map((pct) => (
                      <div key={pct} className="w-full border-t border-dashed border-[#E2E6EE] relative">
                        <span className="-top-2 left-0 absolute text-[10px] font-mono tabular-nums text-[#8A94A6] bg-white pr-1.5">
                          {pct}%
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* 90% Target benchmark line */}
                  <div
                    className="absolute left-7 sm:left-9 right-0 border-t border-[#2554C7]/35 pointer-events-none z-0"
                    style={{ bottom: `calc(8px + ${(90 / 100) * 148}px)` }}
                  >
                    <span className="hidden sm:inline-block -top-4 right-0 absolute text-[10px] font-mono text-[#2554C7] bg-white px-1">
                      Target 90%
                    </span>
                  </div>

                  {WEEKLY_COHORT_CHART.map((wk) => {
                    const isSelected = wk.label === selectedWeekPoint.label;
                    return (
                      <button
                        key={wk.label}
                        type="button"
                        onMouseEnter={() => setSelectedChartWeek(wk.label)}
                        onFocus={() => setSelectedChartWeek(wk.label)}
                        onClick={() => setSelectedChartWeek(wk.label)}
                        className="relative z-10 flex-1 h-full flex flex-col items-center justify-end group cursor-pointer focus:outline-none"
                        aria-label={`${wk.label}: ${wk.attendance}% attendance, ${wk.submissions}% submissions`}
                      >
                        <div
                          className={`text-[10px] font-mono tabular-nums mb-1.5 transition-opacity ${
                            isSelected ? 'opacity-100 font-semibold text-[#0F1728]' : 'opacity-0 group-hover:opacity-100 text-[#667085]'
                          }`}
                        >
                          {wk.attendance}/{wk.submissions}
                        </div>
                        <div className="w-full flex items-end justify-center gap-1.5 h-[148px]">
                          <div className="w-3.5 sm:w-4.5 h-full rounded-t-[4px] bg-[#F3F5F9] flex items-end overflow-hidden">
                            <div
                              className={`w-full rounded-t-[4px] transition-all duration-150 ${
                                isSelected
                                  ? 'bg-[#2554C7]'
                                  : 'bg-[#2554C7]/75 group-hover:bg-[#2554C7]'
                              }`}
                              style={{ height: `${wk.attendance}%` }}
                              title={`${wk.label} Attendance: ${wk.attendance}%`}
                            />
                          </div>
                          <div className="w-3.5 sm:w-4.5 h-full rounded-t-[4px] bg-[#F3F5F9] flex items-end overflow-hidden">
                            <div
                              className={`w-full rounded-t-[4px] transition-all duration-150 ${
                                isSelected
                                  ? 'bg-[#6D54CF]'
                                  : 'bg-[#6D54CF]/75 group-hover:bg-[#6D54CF]'
                              }`}
                              style={{ height: `${wk.submissions}%` }}
                              title={`${wk.label} Submissions: ${wk.submissions}%`}
                            />
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between gap-2 sm:gap-4 pl-7 sm:pl-9 pr-1 pt-2.5">
                  {WEEKLY_COHORT_CHART.map((wk) => {
                    const isSelected = wk.label === selectedWeekPoint.label;
                    return (
                      <div
                        key={wk.label}
                        className={`flex-1 text-center text-xs tabular-nums ${
                          isSelected ? 'font-semibold text-[#0F1728]' : 'text-[#667085]'
                        }`}
                      >
                        {wk.label}
                      </div>
                    );
                  })}
                </div>
              </div>
            </ChartContainer>
          </div>
        </div>
      </div>

      {/* Section 3: Recent Audit Trail & Quick Management Actions */}
      <div className="pt-6 border-t border-[#E2E6EE]">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-xs font-semibold uppercase tracking-[0.08em] text-[#667085]">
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
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2554C7] hover:text-[#1D44A6] cursor-pointer"
                  >
                    <ClipboardCheck className="w-3.5 h-3.5" />
                    <span>Full Audit Logs</span>
                  </button>
                }
              />

              {auditLogs.length > 0 ? (
                <div className="divide-y divide-[#EEF1F6]">
                  {auditLogs.slice(0, 4).map((log) => (
                    <div
                      key={log.id}
                      className="py-3.5 first:pt-4 last:pb-1 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-medium text-[#0F1728]">{log.action}</span>
                          <span className="text-[#CBD3E1]" aria-hidden="true">·</span>
                          <span className="text-xs font-medium text-[#2554C7]">
                            {log.relatedRecord}
                          </span>
                        </div>
                        <p className="text-xs text-[#667085] mt-1 leading-relaxed">
                          {log.description}
                        </p>
                      </div>
                      <div className="text-xs text-[#667085] sm:text-right tabular-nums shrink-0">
                        <div className="font-medium text-[#0F1728]">{log.actor}</div>
                        <div className="font-mono text-[11px] text-[#8A94A6] mt-0.5">{log.timestamp}</div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="mt-4">
                  <EmptyState
                    icon={<ClipboardCheck className="w-5 h-5 text-[#667085]" />}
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

                <div className="divide-y divide-[#EEF1F6] mt-1">
                  <button
                    type="button"
                    onClick={() => onNavigate('admin-interns')}
                    className="w-full py-3 flex items-center justify-between gap-3 text-left group cursor-pointer hover:bg-[#F7F8FA] -mx-2 px-2 rounded-lg transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#0F1728] group-hover:text-[#2554C7] transition-colors">
                        Intern Directory &amp; Profiles
                      </p>
                      <p className="text-xs text-[#667085] mt-0.5">
                        Manage cohort assignments, mentors, and statuses
                      </p>
                    </div>
                    <ArrowRight className="w-4 h-4 text-[#8A94A6] group-hover:text-[#2554C7] shrink-0 transition-colors" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onNavigate('admin-task-builder')}
                    className="w-full py-3 flex items-center justify-between gap-3 text-left group cursor-pointer hover:bg-[#F7F8FA] -mx-2 px-2 rounded-lg transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#0F1728] group-hover:text-[#2554C7] transition-colors">
                        Weekly Task Builder
                      </p>
                      <p className="text-xs text-[#667085] mt-0.5">
                        Publish sprint checklists and mandatory deliverables
                      </p>
                    </div>
                    <ArrowRight className="w-4 h-4 text-[#8A94A6] group-hover:text-[#2554C7] shrink-0 transition-colors" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onNavigate('admin-documents')}
                    className="w-full py-3 flex items-center justify-between gap-3 text-left group cursor-pointer hover:bg-[#F7F8FA] -mx-2 px-2 rounded-lg transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#0F1728] group-hover:text-[#2554C7] transition-colors">
                        Documents &amp; Letters
                      </p>
                      <p className="text-xs text-[#667085] mt-0.5">
                        Issue offer letters and internship certificates
                      </p>
                    </div>
                    <ArrowRight className="w-4 h-4 text-[#8A94A6] group-hover:text-[#2554C7] shrink-0 transition-colors" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onNavigate('admin-performance')}
                    className="w-full py-3 flex items-center justify-between gap-3 text-left group cursor-pointer hover:bg-[#F7F8FA] -mx-2 px-2 rounded-lg transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#0F1728] group-hover:text-[#2554C7] transition-colors">
                        Performance Analytics
                      </p>
                      <p className="text-xs text-[#667085] mt-0.5">
                        Inspect competency rubrics and cohort velocity
                      </p>
                    </div>
                    <ArrowRight className="w-4 h-4 text-[#8A94A6] group-hover:text-[#2554C7] shrink-0 transition-colors" />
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
