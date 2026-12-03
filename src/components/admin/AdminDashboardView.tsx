import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileCheck,
  FolderCog,
  Layers,
  ShieldAlert,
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
import { StatusText, StatusTone } from '../common/StatusText';
import { EmptyState } from '../common/SurfaceCard';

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

  // Cohort counts
  const totalInterns = interns.length;
  const activeInterns = interns.filter((i) => i.internshipStatus === 'Active').length;
  const trialInterns = interns.filter((i) => i.internshipStatus === 'In Trial').length;
  const completedInterns = interns.filter((i) => i.internshipStatus === 'Completed').length;

  // Report & weekly submission queues
  const pendingReports = reportReviews.filter((r) => r.status === 'Pending Review').length;
  const revisionReports = reportReviews.filter((r) => r.status === 'Needs Revision').length;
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

  // Trial metrics
  const awaitingTrials = trials.filter((t) => t.evaluationStatus === 'Awaiting Decision').length;
  const approvedTrials = trials.filter((t) => t.evaluationStatus === 'Approved').length;
  const notApprovedTrials = trials.filter((t) => t.evaluationStatus === 'Not Approved').length;

  // Document metrics
  const issuedDocuments = documents.filter((d) => d.status === 'Issued').length;
  const pendingDocuments = documents.filter((d) => d.status === 'Pending Issue').length;
  const readyToIssueDocs = documents.filter(
    (d) => d.status === 'Pending Issue' && d.trialApproved
  ).length;
  const blockedDocs = Math.max(0, pendingDocuments - readyToIssueDocs);
  const activeVerifications = documents.filter(
    (d) => d.verificationStatus === 'Active'
  ).length;

  // Attendance requests & live daily status
  const pendingAttendanceRequests = adminAttendanceRequests.filter(
    (r) => r.status === 'Pending'
  ).length;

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

  const internTodayPresence = activeCohort.map((intern) => {
    const onLeave =
      approvedTodayLeaveIds.has(intern.id) || approvedTodayLeaveIds.has(intern.name);
    const rec = SAMPLE_ADMIN_ATTENDANCE.find(
      (a) => a.date === TODAY_DATE && (a.internId === intern.id || a.internName === intern.name)
    );

    let todayLabel: 'Clocked In' | 'Clocked Out' | 'On Leave' | 'Unlogged' = 'Unlogged';
    let todayTone: StatusTone = 'neutral';
    let timeMeta = 'No check-in logged';

    if (intern.id === 'int-101') {
      if (attendanceSession.clockState === 'clocked-in') {
        clockedInToday += 1;
        todayLabel = 'Clocked In';
        todayTone = 'success';
        timeMeta = `${attendanceSession.workMode} · Active`;
        return { intern, todayLabel, todayTone, timeMeta };
      }
      if (attendanceSession.clockState === 'clocked-out') {
        clockedOutToday += 1;
        todayLabel = 'Clocked Out';
        todayTone = 'info';
        timeMeta = `${attendanceSession.workMode} · Completed`;
        return { intern, todayLabel, todayTone, timeMeta };
      }
    }

    if (onLeave || rec?.status === 'Leave') {
      onLeaveOrAbsent += 1;
      todayLabel = 'On Leave';
      todayTone = 'warning';
      timeMeta = 'Approved leave';
    } else if (!rec || rec.status === 'Absent') {
      onLeaveOrAbsent += 1;
      todayLabel = 'Unlogged';
      todayTone = 'danger';
      timeMeta = 'Missing check-in';
    } else if (rec.checkOut === 'Active') {
      clockedInToday += 1;
      todayLabel = 'Clocked In';
      todayTone = rec.status === 'Late' ? 'warning' : 'success';
      timeMeta = `${rec.mode} · In ${rec.checkIn}`;
    } else {
      clockedOutToday += 1;
      todayLabel = 'Clocked Out';
      todayTone = 'info';
      timeMeta = `${rec.mode} · ${rec.hours.toFixed(1)} hrs`;
    }

    return { intern, todayLabel, todayTone, timeMeta };
  });

  const lateOrAbsentRecords = SAMPLE_ADMIN_ATTENDANCE.filter(
    (entry) => entry.status === 'Late' || entry.status === 'Absent'
  ).length;
  const attendanceIssuesCount = pendingAttendanceRequests + lateOrAbsentRecords;

  const selectedWeekPoint =
    WEEKLY_COHORT_CHART.find((w) => w.label === selectedChartWeek) ??
    WEEKLY_COHORT_CHART[WEEKLY_COHORT_CHART.length - 1];

  // Derived percentage breakdowns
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
  const trialApprovalPercent =
    trials.length > 0 ? Math.round((approvedTrials / trials.length) * 100) : 0;
  const docIssuedPercent =
    documents.length > 0 ? Math.round((issuedDocuments / documents.length) * 100) : 0;

  const openReviewQueueTotal = pendingReports + pendingWeekly + awaitingTrials;
  const totalUrgentActions =
    pendingReports + pendingWeekly + awaitingTrials + incompletePacks + pendingAttendanceRequests;

  // Operational alerts derived from live state
  const operationalAlerts: {
    id: string;
    label: string;
    detail: string;
    target: AdminSectionId;
  }[] = [];

  if (incompletePacks > 0) {
    operationalAlerts.push({
      id: 'alert-packs',
      label: `${incompletePacks} incomplete weekly pack${incompletePacks === 1 ? '' : 's'}`,
      detail: incompletePacksList
        .map((w) => `Wk ${w.weekNumber} · ${w.internName}`)
        .join(', '),
      target: 'admin-weekly-submissions',
    });
  }
  if (awaitingTrials > 0) {
    operationalAlerts.push({
      id: 'alert-trials',
      label: `${awaitingTrials} trial evaluation${awaitingTrials === 1 ? '' : 's'} pending`,
      detail: 'Offer letter issuance remains gated until decision',
      target: 'admin-trials',
    });
  }
  if (pendingReports + pendingWeekly > 0) {
    operationalAlerts.push({
      id: 'alert-reviews',
      label: `${pendingReports + pendingWeekly} submission${pendingReports + pendingWeekly === 1 ? '' : 's'} queued`,
      detail: `${pendingReports} daily · ${pendingWeekly} weekly waiting mentor review`,
      target: pendingReports > 0 ? 'admin-daily-reports' : 'admin-weekly-submissions',
    });
  }
  if (pendingAttendanceRequests > 0) {
    operationalAlerts.push({
      id: 'alert-attendance',
      label: `${pendingAttendanceRequests} attendance request${pendingAttendanceRequests === 1 ? '' : 's'}`,
      detail: 'Leave & time-log corrections open',
      target: 'admin-attendance',
    });
  }

  // Priority Action Centre rows
  const priorityActionRows: {
    id: string;
    title: string;
    subtitle: string;
    statusLabel: string;
    tone: StatusTone;
    count: number;
    countLabel: string;
    ctaLabel: string;
    target: AdminSectionId;
    icon: React.ReactNode;
  }[] = [
    {
      id: 'queue-daily',
      title: 'Daily Report Reviews',
      subtitle:
        pendingReports > 0
          ? `${pendingReports} pending review · ${revisionReports} awaiting intern resubmission`
          : revisionReports > 0
            ? `${revisionReports} awaiting intern resubmission`
            : 'All submitted daily reports have been reviewed',
      statusLabel: pendingReports > 0 ? 'Needs Review' : 'Cleared',
      tone: pendingReports > 0 ? 'warning' : 'success',
      count: pendingReports,
      countLabel: 'pending',
      ctaLabel: 'Review Reports',
      target: 'admin-daily-reports',
      icon: <FileCheck className="w-4 h-4 text-[#3157C8]" aria-hidden="true" />,
    },
    {
      id: 'queue-weekly',
      title: 'Weekly Submission Reviews',
      subtitle:
        incompletePacks > 0
          ? `${pendingWeekly} pending evaluation · ${incompletePacks} pack${incompletePacks === 1 ? '' : 's'} missing mandatory items`
          : `${pendingWeekly} weekly deliverable pack${pendingWeekly === 1 ? '' : 's'} ready for evaluation`,
      statusLabel:
        incompletePacks > 0
          ? 'Action Needed'
          : pendingWeekly > 0
            ? 'In Queue'
            : 'Complete',
      tone: incompletePacks > 0 ? 'danger' : pendingWeekly > 0 ? 'info' : 'success',
      count: pendingWeekly + incompletePacks,
      countLabel: 'flagged',
      ctaLabel: 'Open Submissions',
      target: 'admin-weekly-submissions',
      icon: <Layers className="w-4 h-4 text-[#8B78D8]" aria-hidden="true" />,
    },
    {
      id: 'queue-trials',
      title: 'Trial Decisions',
      subtitle:
        awaitingTrials > 0
          ? `${awaitingTrials} awaiting conversion decision · ${notApprovedTrials} flagged for coaching`
          : 'No trial evaluations currently awaiting approval',
      statusLabel: awaitingTrials > 0 ? 'Awaiting Decision' : 'Current',
      tone: awaitingTrials > 0 ? 'warning' : 'success',
      count: awaitingTrials,
      countLabel: 'awaiting',
      ctaLabel: 'Decide Trials',
      target: 'admin-trials',
      icon: <UserCheck className="w-4 h-4 text-[#3157C8]" aria-hidden="true" />,
    },
    {
      id: 'queue-attendance',
      title: 'Attendance Issues & Requests',
      subtitle: `${pendingAttendanceRequests} pending leave/correction request${pendingAttendanceRequests === 1 ? '' : 's'} · ${lateOrAbsentRecords} logged late/absent flags`,
      statusLabel:
        pendingAttendanceRequests > 0
          ? 'Pending Approval'
          : lateOrAbsentRecords > 0
            ? 'Monitor'
            : 'Nominal',
      tone:
        pendingAttendanceRequests > 0
          ? 'info'
          : lateOrAbsentRecords > 0
            ? 'warning'
            : 'success',
      count: attendanceIssuesCount,
      countLabel: 'items',
      ctaLabel: 'Manage Attendance',
      target: 'admin-attendance',
      icon: <CalendarClock className="w-4 h-4 text-[#168568]" aria-hidden="true" />,
    },
    {
      id: 'queue-documents',
      title: 'Document Releases',
      subtitle: `${readyToIssueDocs} ready for release · ${blockedDocs} awaiting trial sign-off · ${issuedDocuments} issued`,
      statusLabel:
        readyToIssueDocs > 0
          ? 'Ready to Issue'
          : blockedDocs > 0
            ? 'Trial Gated'
            : 'Up to Date',
      tone: readyToIssueDocs > 0 ? 'info' : blockedDocs > 0 ? 'neutral' : 'success',
      count: pendingDocuments,
      countLabel: 'pending',
      ctaLabel: 'Open Documents',
      target: 'admin-documents',
      icon: <FolderCog className="w-4 h-4 text-[#8B78D8]" aria-hidden="true" />,
    },
  ];

  // Unified live review queue combining pending/revision daily & weekly items
  const unifiedReviewQueue: {
    id: string;
    internName: string;
    department: string;
    batch: string;
    kind: 'Daily Report' | 'Weekly Pack';
    subject: string;
    timestamp: string;
    status: 'Pending Review' | 'Needs Revision';
    target: AdminSectionId;
  }[] = [
    ...reportReviews
      .filter((r) => r.status === 'Pending Review' || r.status === 'Needs Revision')
      .map((r) => ({
        id: `q-rep-${r.id}`,
        internName: r.internName,
        department: r.department,
        batch: r.batch,
        kind: 'Daily Report' as const,
        subject: r.assignedTask,
        timestamp: r.reportDate,
        status: r.status as 'Pending Review' | 'Needs Revision',
        target: 'admin-daily-reports' as AdminSectionId,
      })),
    ...weeklySubmissions
      .filter((w) => w.status === 'Pending Review' || w.status === 'Needs Revision')
      .map((w) => ({
        id: `q-wk-${w.id}`,
        internName: w.internName,
        department: w.department,
        batch: w.batch,
        kind: 'Weekly Pack' as const,
        subject: `Week ${w.weekNumber} Deliverable Pack (${w.checklist.filter((c) => c.completed).length}/${w.checklist.length} tasks)`,
        timestamp: w.submittedAt,
        status: w.status as 'Pending Review' | 'Needs Revision',
        target: 'admin-weekly-submissions' as AdminSectionId,
      })),
  ].sort((a, b) => {
    if (a.status === b.status) return 0;
    return a.status === 'Pending Review' ? -1 : 1;
  });

  // Trial watchlist prioritized by Awaiting Decision -> Not Approved -> Approved
  const prioritizedTrials = [...trials].sort((a, b) => {
    const rank = (status: AdminTrialRecord['evaluationStatus']) =>
      status === 'Awaiting Decision' ? 0 : status === 'Not Approved' ? 1 : 2;
    return rank(a.evaluationStatus) - rank(b.evaluationStatus);
  });

  return (
    <div className="space-y-8">
      {/* 1. EDITORIAL OPERATIONS HEADER */}
      <header className="pb-5 border-b border-[#E4E4DE] flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
        <div className="min-w-0 max-w-2xl">
          <p className="text-xs font-mono font-semibold tracking-[0.04em] text-[#3157C8]">
            Admin Operations
          </p>
          <h1 className="font-display mt-1.5 text-[24px] sm:text-[28px] leading-[1.15] font-semibold tracking-[-0.02em] text-[#17233B]">
            Operations Command Centre
          </h1>
          <p className="font-support mt-1.5 text-[13.5px] text-[#4D5870] leading-relaxed">
            Live cohort posture, pending mentor evaluations, trial conversion gates, and operational audit oversight.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs shrink-0">
          <div className="text-left lg:text-right">
            <p className="text-[11px] text-[#68738A]">Program Cycle</p>
            <p className="mt-0.5 font-medium text-[#17233B]">Fall 2026 Cohort</p>
          </div>
          <div className="hidden sm:block h-7 w-px bg-[#DEDED8]" aria-hidden="true" />
          <div className="text-left lg:text-right tabular-nums">
            <p className="text-[11px] text-[#68738A]">Active Roster</p>
            <p className="mt-0.5 font-mono font-semibold text-[#17233B]">
              {activeCohort.length} of {totalInterns} Interns
            </p>
          </div>
          <div className="hidden sm:block h-7 w-px bg-[#DEDED8]" aria-hidden="true" />
          <div className="text-left lg:text-right tabular-nums">
            <p className="text-[11px] text-[#68738A]">Cycle Date</p>
            <p className="mt-0.5 font-mono font-semibold text-[#17233B]">{TODAY_DATE}</p>
          </div>
        </div>
      </header>

      <DemoNoticeBanner message="Admin metrics and queues reflect local frontend demonstration records. No real permission enforcement or server sync is active in Phase 3." />

      {/* 2. OPERATIONS HERO — Asymmetric Split Command Surface */}
      <section
        aria-label="Cohort operations summary"
        className="rounded-lg bg-[#101C36] text-white border border-[#1E2E52] overflow-hidden"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          {/* Left 7 Cols: Active Cycle & Operational Alerts */}
          <div className="lg:col-span-7 p-6 sm:p-7 flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#9FB0D1]">
                <span className="font-mono font-medium text-[#8EA9FF]">Fall 2026 Cycle</span>
                <span className="text-white/25" aria-hidden="true">·</span>
                <span>Week 6 Execution</span>
                <span className="text-white/25" aria-hidden="true">·</span>
                <span className="font-mono text-[#C7B8FF] tabular-nums">
                  {openReviewQueueTotal} open review{openReviewQueueTotal === 1 ? '' : 's'}
                </span>
              </div>

              <h2 className="font-display mt-2.5 text-[22px] sm:text-[26px] font-semibold tracking-[-0.02em] leading-[1.18] text-white text-balance">
                Cohort Operations Overview
              </h2>

              <p className="font-support mt-2 text-[13.5px] text-[#C9D3E6] leading-relaxed max-w-xl">
                <strong className="text-white font-semibold font-mono tabular-nums">
                  {clockedInToday}
                </strong>{' '}
                intern{clockedInToday === 1 ? '' : 's'} actively clocked in today with{' '}
                <strong className="text-white font-semibold font-mono tabular-nums">
                  {totalUrgentActions}
                </strong>{' '}
                urgent operational item{totalUrgentActions === 1 ? '' : 's'} across daily logs, weekly deliverables, trial sign-offs, and attendance requests.
              </p>
            </div>

            {/* Live Operational Alerts Strip */}
            <div className="mt-6 pt-4 border-t border-white/10">
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <span className="text-xs font-medium text-[#9FB0D1]">
                  Operational Alerts
                </span>
                <span className="text-[11px] font-mono text-[#9FB0D1] tabular-nums">
                  {operationalAlerts.length} active
                </span>
              </div>

              {operationalAlerts.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {operationalAlerts.slice(0, 4).map((alert) => (
                    <button
                      key={alert.id}
                      type="button"
                      onClick={() => onNavigate(alert.target)}
                      className="text-left px-3 py-2 rounded-md bg-white/[0.04] hover:bg-white/[0.09] border border-white/10 transition-colors cursor-pointer group min-w-0"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-white truncate">
                          {alert.label}
                        </span>
                        <ArrowRight
                          className="w-3.5 h-3.5 text-[#8EA9FF] group-hover:translate-x-0.5 transition-transform shrink-0"
                          aria-hidden="true"
                        />
                      </div>
                      <p className="text-[11px] text-[#9FB0D1] truncate mt-0.5">
                        {alert.detail}
                      </p>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[#9FB0D1]">
                  No blocking operational alerts across active batches.
                </p>
              )}
            </div>
          </div>

          {/* Right 5 Cols: Urgent Action Posture & Primary Command Controls */}
          <div className="lg:col-span-5 bg-[#152342] lg:border-l border-t lg:border-t-0 border-white/10 p-6 sm:p-7 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#9FB0D1]">
                  Urgent Queue Load
                </span>
                <span className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold text-[#F0C27B] tabular-nums">
                  <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{totalUrgentActions} open</span>
                </span>
              </div>

              <div className="mt-4 divide-y divide-white/10 text-xs">
                <div className="py-2 flex items-center justify-between gap-2">
                  <span className="text-[#C9D3E6]">Pending report &amp; weekly reviews</span>
                  <span className="font-mono font-semibold text-white tabular-nums">
                    {pendingReports + pendingWeekly}
                  </span>
                </div>
                <div className="py-2 flex items-center justify-between gap-2">
                  <span className="text-[#C9D3E6]">Trial evaluations awaiting decision</span>
                  <span className="font-mono font-semibold text-[#F0C27B] tabular-nums">
                    {awaitingTrials}
                  </span>
                </div>
                <div className="py-2 flex items-center justify-between gap-2">
                  <span className="text-[#C9D3E6]">Incomplete packs &amp; attendance items</span>
                  <span className="font-mono font-semibold text-white tabular-nums">
                    {incompletePacks + pendingAttendanceRequests}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-6">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onNavigate('admin-daily-reports')}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-[#3157C8] hover:bg-[#2748AD] text-white text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  <span>Open Review Queue</span>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('admin-interns')}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-white/[0.08] hover:bg-white/[0.14] border border-white/15 text-white text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  <span>Manage Interns</span>
                </button>
              </div>

              <div className="mt-4 pt-3.5 border-t border-white/10 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-[#9FB0D1]">
                <button
                  type="button"
                  onClick={() => onNavigate('admin-trials')}
                  className="hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                >
                  Trial Decisions
                </button>
                <span className="text-white/25" aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => onNavigate('admin-weekly-submissions')}
                  className="hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                >
                  Weekly Packs
                </button>
                <span className="text-white/25" aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => onNavigate('admin-documents')}
                  className="hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                >
                  Documents Center
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. COHORT ANALYTICS — Unified Asymmetric Architectural Metric Band */}
      <section
        aria-label="Cohort operational analytics"
        className="bg-white rounded-lg border border-[#E8E8E5] overflow-hidden"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-[#EFEFE9]">
          {/* Cols 1–4: Total & Active Interns Composition */}
          <div className="xl:col-span-4 p-5 sm:p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#68738A]">
                  <Users className="w-3.5 h-3.5 text-[#3157C8]" aria-hidden="true" />
                  <span>Cohort Roster &amp; Active Interns</span>
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate('admin-interns')}
                  className="text-xs font-medium text-[#3157C8] hover:text-[#2646A8] cursor-pointer whitespace-nowrap"
                >
                  Roster
                </button>
              </div>

              <div className="mt-3 flex items-baseline gap-3 tabular-nums">
                <span className="font-display text-[36px] sm:text-[40px] leading-none font-semibold tracking-[-0.03em] text-[#17233B]">
                  {totalInterns}
                </span>
                <div className="text-xs text-[#68738A]">
                  <span className="font-semibold text-[#17233B]">{activeInterns} active</span>
                  <span className="mx-1.5 text-[#D2D4CE]" aria-hidden="true">·</span>
                  <span>{activePercent}% capacity</span>
                </div>
              </div>
            </div>

            <div className="mt-4">
              <div className="w-full h-2 bg-[#F0EFEA] rounded-full overflow-hidden flex">
                <div
                  className="h-full bg-[#3157C8]"
                  style={{ width: `${activePercent}%` }}
                  title={`Active: ${activeInterns}`}
                />
                {trialPercent > 0 && (
                  <div
                    className="h-full bg-[#8B78D8]"
                    style={{ width: `${trialPercent}%` }}
                    title={`In Trial: ${trialInterns}`}
                  />
                )}
                {completedPercent > 0 && (
                  <div
                    className="h-full bg-[#168568]"
                    style={{ width: `${completedPercent}%` }}
                    title={`Completed: ${completedInterns}`}
                  />
                )}
              </div>
              <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-[#68738A] tabular-nums">
                <span>
                  <strong className="font-medium text-[#17233B]">{activeInterns}</strong> Active
                </span>
                <span className="text-[#D2D4CE]" aria-hidden="true">·</span>
                <span>
                  <strong className="font-medium text-[#17233B]">{trialInterns}</strong> In Trial
                </span>
                <span className="text-[#D2D4CE]" aria-hidden="true">·</span>
                <span>
                  <strong className="font-medium text-[#17233B]">{completedInterns}</strong> Completed
                </span>
              </div>
            </div>
          </div>

          {/* Cols 5–7: Today's Attendance Posture */}
          <div className="xl:col-span-3 p-5 sm:p-6 bg-[#FAF9F6]/65 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#68738A]">Today&apos;s Attendance</span>
                <StatusText
                  variant="inline"
                  label={`${attendancePresentPercent}% present`}
                  tone={attendancePresentPercent >= 90 ? 'success' : 'warning'}
                />
              </div>

              <div className="mt-3 flex items-baseline gap-2 tabular-nums">
                <span className="font-display text-[32px] leading-none font-semibold tracking-[-0.025em] text-[#17233B]">
                  {clockedInToday + clockedOutToday}
                </span>
                <span className="text-xs font-mono text-[#68738A]">
                  / {activeCohort.length} active
                </span>
              </div>
            </div>

            <div className="mt-4">
              <div className="relative w-full h-2 bg-[#E9E8E2] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#168568] rounded-full"
                  style={{ width: `${Math.min(100, attendancePresentPercent)}%` }}
                />
                <span
                  className="absolute top-0 bottom-0 w-px bg-[#17233B]/35"
                  style={{ left: '90%' }}
                  title="90% target benchmark"
                  aria-hidden="true"
                />
              </div>
              <div className="mt-2.5 flex items-center justify-between gap-2 text-[11.5px] text-[#68738A] tabular-nums">
                <span>
                  {clockedInToday} active · {clockedOutToday} done · {onLeaveOrAbsent} away
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate('admin-attendance')}
                  className="font-medium text-[#3157C8] hover:text-[#2646A8] cursor-pointer whitespace-nowrap"
                >
                  Log
                </button>
              </div>
            </div>
          </div>

          {/* Cols 8–10: Trial Progress */}
          <div className="xl:col-span-3 p-5 sm:p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#68738A]">Trial Conversion Progress</span>
                <span className="text-xs font-mono font-semibold text-[#8B78D8] tabular-nums">
                  {trialApprovalPercent}% approved
                </span>
              </div>

              <div className="mt-3 flex items-baseline gap-2 tabular-nums">
                <span className="font-display text-[32px] leading-none font-semibold tracking-[-0.025em] text-[#17233B]">
                  {awaitingTrials}
                </span>
                <span className="text-xs font-mono text-[#68738A]">
                  awaiting · {trials.length} tracked
                </span>
              </div>
            </div>

            <div className="mt-4">
              <div className="w-full h-2 bg-[#F0EFEA] rounded-full overflow-hidden flex">
                <div
                  className="h-full bg-[#168568]"
                  style={{ width: `${trialApprovalPercent}%` }}
                  title={`Approved: ${approvedTrials}`}
                />
                {trials.length > 0 && awaitingTrials > 0 && (
                  <div
                    className="h-full bg-[#8B78D8]"
                    style={{ width: `${Math.round((awaitingTrials / trials.length) * 100)}%` }}
                    title={`Awaiting Decision: ${awaitingTrials}`}
                  />
                )}
              </div>
              <div className="mt-2.5 flex items-center justify-between gap-2 text-[11.5px] text-[#68738A] tabular-nums">
                <span>
                  {approvedTrials} approved · {notApprovedTrials} hold
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate('admin-trials')}
                  className="font-medium text-[#3157C8] hover:text-[#2646A8] cursor-pointer whitespace-nowrap"
                >
                  Trials
                </button>
              </div>
            </div>
          </div>

          {/* Cols 11–12: Document Issuance Status */}
          <div className="xl:col-span-2 p-5 sm:p-6 bg-[#FAF9F6]/65 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#68738A]">Documents</span>
                <button
                  type="button"
                  onClick={() => onNavigate('admin-documents')}
                  className="text-xs font-medium text-[#3157C8] hover:text-[#2646A8] cursor-pointer whitespace-nowrap"
                >
                  Center
                </button>
              </div>

              <div className="mt-3 flex items-baseline gap-1.5 tabular-nums">
                <span className="font-display text-[32px] leading-none font-semibold tracking-[-0.025em] text-[#17233B]">
                  {issuedDocuments}
                </span>
                <span className="text-xs font-mono text-[#68738A]">/ {documents.length}</span>
              </div>
            </div>

            <div className="mt-4">
              <div className="w-full h-2 bg-[#E9E8E2] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#3157C8] rounded-full"
                  style={{ width: `${docIssuedPercent}%` }}
                />
              </div>
              <p className="mt-2.5 text-[11.5px] text-[#68738A] tabular-nums">
                {pendingDocuments} pending · {activeVerifications} verified
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 4. PRIORITY ACTION CENTRE — Immediately Visible Triage Matrix */}
      <section
        aria-label="Priority action centre"
        className="bg-white rounded-lg border border-[#E8E8E5] overflow-hidden"
      >
        <div className="px-5 sm:px-6 py-4 border-b border-[#EFEFE9] flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5">
              <h2 className="font-display text-[16px] font-semibold tracking-[-0.01em] text-[#17233B]">
                Priority Action Centre
              </h2>
              <span className="inline-flex items-center gap-1 text-xs font-mono font-semibold text-[#A87224] tabular-nums">
                <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{totalUrgentActions} requiring attention</span>
              </span>
            </div>
            <p className="font-support mt-0.5 text-xs text-[#68738A]">
              Operational bottlenecks across report reviews, weekly deliverable gates, trial approvals, attendance, and document issuance
            </p>
          </div>
        </div>

        <div className="divide-y divide-[#EFEFE9]">
          {priorityActionRows.map((row) => (
            <div
              key={row.id}
              className="px-5 sm:px-6 py-3.5 flex flex-col md:flex-row md:items-center md:justify-between gap-3 hover:bg-[#FAF9F6]/70 transition-colors"
            >
              <div className="flex items-start gap-3 min-w-0">
                <span className="mt-0.5 w-8 h-8 rounded-md bg-[#F5F4F0] border border-[#E8E8E5] flex items-center justify-center shrink-0">
                  {row.icon}
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                    <span className="text-sm font-semibold text-[#17233B]">{row.title}</span>
                    <StatusText variant="inline" label={row.statusLabel} tone={row.tone} />
                  </div>
                  <p className="font-support mt-0.5 text-xs text-[#68738A] leading-relaxed">
                    {row.subtitle}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between md:justify-end gap-5 pl-11 md:pl-0 shrink-0">
                <div className="text-left md:text-right tabular-nums">
                  <span
                    className={`font-mono text-base font-semibold ${
                      row.count > 0 ? 'text-[#17233B]' : 'text-[#168568]'
                    }`}
                  >
                    {row.count}
                  </span>
                  <span className="ml-1.5 text-[11px] font-mono text-[#68738A]">
                    {row.countLabel}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => onNavigate(row.target)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#E2E2DC] bg-white hover:bg-[#F5F4F0] hover:border-[#C9C9C0] text-xs font-medium text-[#17233B] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>{row.ctaLabel}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#3157C8]" aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 5. LOWER DASHBOARD — Asymmetric 8/4 Command Layout */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
        {/* MAIN COLUMN (8 Cols): Attendance Analytics, Live Review Queue, Audit Events */}
        <div className="xl:col-span-8 space-y-8 min-w-0">
          {/* 5A. Cohort Attendance & Deliverable Compliance Analytics */}
          <section
            aria-label="Cohort attendance and submission compliance"
            className="bg-white rounded-lg border border-[#E8E8E5] p-5 sm:p-6 flex flex-col"
          >
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-[#EFEFE9]">
              <div className="min-w-0">
                <h2 className="font-display text-[16px] font-semibold tracking-[-0.01em] text-[#17233B]">
                  Attendance &amp; Deliverable Compliance
                </h2>
                <p className="font-support mt-0.5 text-xs text-[#68738A]">
                  Weekly cohort average attendance % vs weekly submission completion %
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-4 text-xs text-[#68738A] shrink-0">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-[2px] bg-[#3157C8]" aria-hidden="true" />
                  Attendance %
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-[2px] bg-[#8B78D8]" aria-hidden="true" />
                  Submissions %
                </span>
              </div>
            </div>

            {/* Inline Selected Week Readout Strip */}
            <div className="py-2.5 border-b border-[#EFEFE9] bg-[#FAF9F6]/70 -mx-5 sm:-mx-6 px-5 sm:px-6 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs">
                <span className="font-semibold text-[#17233B]">{selectedWeekPoint.label}</span>
                <span className="text-[#D2D4CE]" aria-hidden="true">·</span>
                <span className="text-[#68738A]">Cohort Weekly Benchmark</span>
              </div>
              <div className="flex items-center gap-3.5 text-xs font-mono tabular-nums">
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

            {/* Grouped Bar Chart */}
            <div className="mt-4">
              {(() => {
                const svgW = 560;
                const svgH = 220;
                const padL = 38;
                const padR = 14;
                const padT = 24;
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
                    {yTicks.map((pct) => {
                      const y = baseY - (pct / 100) * plotH;
                      return (
                        <g key={pct}>
                          <line
                            x1={padL}
                            x2={svgW - padR}
                            y1={y}
                            y2={y}
                            stroke="#EFEFE9"
                            strokeDasharray="3 3"
                          />
                          <text
                            x={padL - 8}
                            y={y + 3.5}
                            textAnchor="end"
                            fontSize="10.5"
                            fill="#68738A"
                            className="font-mono tabular-nums"
                          >
                            {pct}%
                          </text>
                        </g>
                      );
                    })}

                    <line
                      x1={padL}
                      x2={svgW - padR}
                      y1={baseY}
                      y2={baseY}
                      stroke="#E8E8E5"
                      strokeWidth="1"
                    />

                    <line
                      x1={padL}
                      x2={svgW - padR}
                      y1={targetY}
                      y2={targetY}
                      stroke="#3157C8"
                      strokeOpacity="0.45"
                      strokeDasharray="4 3"
                    />
                    <rect
                      x={svgW - padR - 68}
                      y={targetY - 14}
                      width={68}
                      height={13}
                      fill="#FFFFFF"
                    />
                    <text
                      x={svgW - padR}
                      y={targetY - 4}
                      textAnchor="end"
                      fontSize="10"
                      fontWeight="600"
                      fill="#3157C8"
                      className="font-mono"
                    >
                      Target 90%
                    </text>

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
                          <rect
                            x={padL + slotWidth * idx}
                            y={padT}
                            width={slotWidth}
                            height={plotH + padB}
                            fill="transparent"
                          />

                          {isSelected && (
                            <rect
                              x={leftBarX - 5}
                              y={padT}
                              width={groupW + 10}
                              height={plotH}
                              rx={4}
                              fill="#F5F4F0"
                              fillOpacity="0.65"
                            />
                          )}

                          <rect
                            x={leftBarX}
                            y={padT}
                            width={singleBarW}
                            height={plotH}
                            rx={3}
                            fill="#F5F4F0"
                          />
                          <rect
                            x={rightBarX}
                            y={padT}
                            width={singleBarW}
                            height={plotH}
                            rx={3}
                            fill="#F5F4F0"
                          />

                          <rect
                            x={leftBarX}
                            y={attY}
                            width={singleBarW}
                            height={attH}
                            rx={3}
                            fill={isSelected ? '#3157C8' : 'rgba(49, 87, 200, 0.78)'}
                          />
                          <rect
                            x={rightBarX}
                            y={subY}
                            width={singleBarW}
                            height={subH}
                            rx={3}
                            fill={isSelected ? '#8B78D8' : 'rgba(139, 120, 216, 0.78)'}
                          />

                          <text
                            x={centerX}
                            y={Math.min(attY, subY) - 6}
                            textAnchor="middle"
                            fontSize="10.5"
                            fontWeight={isSelected ? '600' : '500'}
                            fill={isSelected ? '#17233B' : '#68738A'}
                            className="font-mono tabular-nums"
                          >
                            {wk.attendance}/{wk.submissions}
                          </text>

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

            <div className="mt-4 pt-3.5 border-t border-[#EFEFE9] flex flex-wrap items-center justify-between gap-3 text-xs">
              <span className="font-support text-[#68738A]">
                Select any week pair to inspect cohort attendance and submission compliance
              </span>
              <button
                type="button"
                onClick={() => onNavigate('admin-performance')}
                className="inline-flex items-center gap-1 font-medium text-[#3157C8] hover:text-[#2646A8] cursor-pointer whitespace-nowrap"
              >
                <span>Performance analytics</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </section>

          {/* 5B. Live Review Queue Table */}
          <section
            aria-label="Live review queue"
            className="bg-white rounded-lg border border-[#E8E8E5] overflow-hidden"
          >
            <div className="px-5 sm:px-6 py-4 border-b border-[#EFEFE9] flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="font-display text-[16px] font-semibold tracking-[-0.01em] text-[#17233B]">
                    Review Queue
                  </h2>
                  <span className="text-[11px] font-mono tabular-nums text-[#68738A]">
                    ({unifiedReviewQueue.length} open)
                  </span>
                </div>
                <p className="font-support mt-0.5 text-xs text-[#68738A]">
                  Submitted daily reports and weekly deliverable packs awaiting evaluation or revision verification
                </p>
              </div>

              <div className="flex items-center gap-3 text-xs shrink-0">
                <button
                  type="button"
                  onClick={() => onNavigate('admin-daily-reports')}
                  className="font-medium text-[#3157C8] hover:text-[#2646A8] cursor-pointer whitespace-nowrap"
                >
                  Daily Reports
                </button>
                <span className="text-[#D2D4CE]" aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => onNavigate('admin-weekly-submissions')}
                  className="font-medium text-[#3157C8] hover:text-[#2646A8] cursor-pointer whitespace-nowrap"
                >
                  Weekly Packs
                </button>
              </div>
            </div>

            {unifiedReviewQueue.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#EFEFE9] bg-[#FAF9F6]/70 text-[11.5px] font-medium text-[#68738A]">
                      <th className="py-2.5 pl-5 sm:pl-6 pr-3 font-medium">Intern</th>
                      <th className="py-2.5 px-3 font-medium">Deliverable</th>
                      <th className="py-2.5 px-3 font-medium hidden sm:table-cell">Status</th>
                      <th className="py-2.5 px-3 font-medium hidden md:table-cell text-right">Submitted</th>
                      <th className="py-2.5 pl-3 pr-5 sm:pr-6 font-medium text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFEFE9] text-xs">
                    {unifiedReviewQueue.slice(0, 5).map((item) => (
                      <tr key={item.id} className="hover:bg-[#FAF9F6]/65 transition-colors">
                        <td className="py-3 pl-5 sm:pl-6 pr-3 align-top whitespace-nowrap">
                          <p className="font-semibold text-[#17233B] text-[13px]">
                            {item.internName}
                          </p>
                          <p className="text-[11px] text-[#68738A] mt-0.5">{item.department}</p>
                        </td>
                        <td className="py-3 px-3 align-top min-w-[200px]">
                          <p className="text-[11px] font-mono text-[#3157C8] font-medium">
                            {item.kind} · {item.batch}
                          </p>
                          <p className="text-[13px] text-[#17233B] font-medium mt-0.5 line-clamp-1">
                            {item.subject}
                          </p>
                          <div className="mt-1 sm:hidden">
                            <StatusText
                              variant="inline"
                              label={item.status}
                              tone={item.status === 'Pending Review' ? 'warning' : 'danger'}
                            />
                          </div>
                        </td>
                        <td className="py-3 px-3 align-top hidden sm:table-cell whitespace-nowrap">
                          <StatusText
                            variant="inline"
                            label={item.status}
                            tone={item.status === 'Pending Review' ? 'warning' : 'danger'}
                          />
                        </td>
                        <td className="py-3 px-3 align-top hidden md:table-cell text-right font-mono text-[#68738A] tabular-nums whitespace-nowrap">
                          {item.timestamp}
                        </td>
                        <td className="py-3 pl-3 pr-5 sm:pr-6 align-top text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => onNavigate(item.target)}
                            className="inline-flex items-center gap-1 font-medium text-[#3157C8] hover:text-[#2646A8] cursor-pointer"
                          >
                            <span>Inspect</span>
                            <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-6">
                <EmptyState
                  icon={<CheckCircle2 className="w-5 h-5 text-[#168568]" />}
                  title="Review queue cleared"
                  description="All pending daily reports and weekly deliverable packs have been processed."
                />
              </div>
            )}
          </section>

          {/* 5C. Recent Audit Events — Unboxed Editorial Chronological Stream */}
          <section aria-label="Recent audit events" className="flex flex-col">
            <div className="flex items-end justify-between gap-4 pb-3 border-b border-[#DEDED8]">
              <div className="min-w-0">
                <h2 className="font-display text-[15px] font-semibold tracking-[-0.01em] text-[#17233B]">
                  Recent Audit Events
                </h2>
                <p className="font-support mt-0.5 text-xs text-[#68738A]">
                  Administrative approvals, document issuance, and review state transitions
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('admin-audit-logs')}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#3157C8] hover:text-[#2646A8] cursor-pointer whitespace-nowrap shrink-0"
              >
                <ClipboardCheck className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Full Audit Logs</span>
              </button>
            </div>

            {auditLogs.length > 0 ? (
              <ul className="divide-y divide-[#E4E4DE]">
                {auditLogs.slice(0, 5).map((log, idx) => (
                  <li
                    key={log.id}
                    className="py-3.5 px-3 -mx-3 rounded-md hover:bg-white/75 transition-colors flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2.5"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <span
                        className={`mt-0.5 text-[11px] font-mono tabular-nums font-semibold shrink-0 ${
                          idx === 0 ? 'text-[#3157C8]' : 'text-[#8C95A8]'
                        }`}
                      >
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <span className="text-sm font-medium text-[#17233B]">{log.action}</span>
                          <span className="text-[#CECEC7]" aria-hidden="true">·</span>
                          <span className="text-xs font-medium text-[#3157C8]">
                            {log.relatedRecord}
                          </span>
                        </div>
                        <p className="font-support text-xs text-[#68738A] mt-0.5 leading-relaxed">
                          {log.description}
                        </p>
                      </div>
                    </div>
                    <div className="text-xs text-[#68738A] sm:text-right tabular-nums shrink-0 pl-6 sm:pl-0">
                      <div className="font-medium text-[#17233B]">{log.actor}</div>
                      <div className="font-mono text-[11px] text-[#68738A] mt-0.5">
                        {log.timestamp}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="mt-4">
                <EmptyState
                  icon={<ClipboardCheck className="w-5 h-5 text-[#68738A]" />}
                  title="No audit events logged"
                  description="Administrative approvals, document updates, and review actions will appear here."
                />
              </div>
            )}
          </section>
        </div>

        {/* SECONDARY COLUMN (4 Cols): Trial Watchlist, Intern Activity, Quick Operations */}
        <aside className="xl:col-span-4 space-y-6 min-w-0">
          {/* 5D. Trial Watchlist — Warm Tinted Rail */}
          <section
            aria-label="Trial evaluation watchlist"
            className="bg-[#FAF9F6] rounded-lg border border-[#E8E8E5] p-5"
          >
            <div className="flex items-start justify-between gap-3 pb-3.5 border-b border-[#E8E8E5]">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <UserCheck className="w-4 h-4 text-[#8B78D8] shrink-0" aria-hidden="true" />
                  <h2 className="font-display text-[15px] font-semibold tracking-[-0.01em] text-[#17233B]">
                    Trial Watchlist
                  </h2>
                </div>
                <p className="font-support mt-0.5 text-xs text-[#68738A]">
                  {awaitingTrials} awaiting decision · {notApprovedTrials} coached
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('admin-trials')}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#3157C8] hover:text-[#2646A8] cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>Evaluate</span>
                <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>

            {prioritizedTrials.length > 0 ? (
              <ul className="divide-y divide-[#E8E8E5]">
                {prioritizedTrials.slice(0, 4).map((trial) => {
                  const tone: StatusTone =
                    trial.evaluationStatus === 'Approved'
                      ? 'success'
                      : trial.evaluationStatus === 'Awaiting Decision'
                        ? 'warning'
                        : 'danger';

                  return (
                    <li key={trial.id} className="py-3 first:pt-3.5 last:pb-0.5">
                      <button
                        type="button"
                        onClick={() => onNavigate('admin-trials')}
                        className="w-full text-left group cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[13px] font-semibold text-[#17233B] group-hover:text-[#3157C8] transition-colors truncate">
                            {trial.internName}
                          </span>
                          <StatusText
                            variant="inline"
                            label={trial.evaluationStatus}
                            tone={tone}
                          />
                        </div>
                        <p className="mt-0.5 text-[11.5px] text-[#68738A] truncate">
                          {trial.department} · Lead: {trial.supervisor}
                        </p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] font-mono text-[#68738A] tabular-nums">
                          <span>Ends {trial.trialEndDate}</span>
                          <span className="text-[#D2D4CE]" aria-hidden="true">·</span>
                          <span>{trial.attendanceRate}% att.</span>
                          <span className="text-[#D2D4CE]" aria-hidden="true">·</span>
                          <span>{trial.tasksCompleted}</span>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="py-4 text-xs text-[#68738A]">No active trial evaluations recorded.</p>
            )}
          </section>

          {/* 5E. Intern Activity Snapshot — Crisp White Card */}
          <section
            aria-label="Intern activity snapshot"
            className="bg-white rounded-lg border border-[#E8E8E5] p-5"
          >
            <div className="flex items-start justify-between gap-3 pb-3.5 border-b border-[#EFEFE9]">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#3157C8] shrink-0" aria-hidden="true" />
                  <h2 className="font-display text-[15px] font-semibold tracking-[-0.01em] text-[#17233B]">
                    Intern Activity Today
                  </h2>
                </div>
                <p className="font-support mt-0.5 text-xs text-[#68738A]">
                  Live check-in posture and performance standing
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('admin-interns')}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#3157C8] hover:text-[#2646A8] cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>All</span>
                <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>

            {internTodayPresence.length > 0 ? (
              <ul className="divide-y divide-[#EFEFE9]">
                {internTodayPresence.map(({ intern, todayLabel, todayTone, timeMeta }) => (
                  <li key={intern.id} className="py-3 first:pt-3.5 last:pb-0.5">
                    <button
                      type="button"
                      onClick={() => onNavigate('admin-interns')}
                      className="w-full text-left group cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[13px] font-medium text-[#17233B] group-hover:text-[#3157C8] transition-colors truncate">
                          {intern.name}
                        </span>
                        <StatusText variant="inline" label={todayLabel} tone={todayTone} />
                      </div>
                      <div className="mt-1 flex items-center justify-between gap-2 text-[11px] text-[#68738A] tabular-nums">
                        <span className="truncate">{timeMeta}</span>
                        <span className="font-mono shrink-0">
                          {intern.attendanceRate}% · {intern.overallScore} pts
                        </span>
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="py-4 text-xs text-[#68738A]">No active interns in current cohort.</p>
            )}
          </section>

          {/* 5F. Quick Operations — Unboxed Editorial Console Links */}
          <section aria-label="Quick operations" className="flex flex-col">
            <div className="pb-3 border-b border-[#DEDED8]">
              <h2 className="font-display text-[15px] font-semibold tracking-[-0.01em] text-[#17233B]">
                Quick Operations
              </h2>
              <p className="font-support mt-0.5 text-xs text-[#68738A]">
                Direct jumps to high-frequency administrative consoles
              </p>
            </div>

            <div className="divide-y divide-[#E4E4DE]">
              <button
                type="button"
                onClick={() => onNavigate('admin-interns')}
                className="w-full py-3 px-2.5 -mx-2.5 rounded-md hover:bg-white/80 flex items-center justify-between gap-3 text-left group cursor-pointer transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#17233B] group-hover:text-[#3157C8] transition-colors">
                    Intern Directory &amp; Profiles
                  </p>
                  <p className="font-support text-xs text-[#68738A] mt-0.5">
                    Manage cohort assignments, mentors, and statuses
                  </p>
                </div>
                <ArrowRight className="w-4 h-4 text-[#8C95A8] group-hover:text-[#3157C8] shrink-0 transition-colors" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('admin-task-builder')}
                className="w-full py-3 px-2.5 -mx-2.5 rounded-md hover:bg-white/80 flex items-center justify-between gap-3 text-left group cursor-pointer transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#17233B] group-hover:text-[#3157C8] transition-colors">
                    Weekly Task Builder
                  </p>
                  <p className="font-support text-xs text-[#68738A] mt-0.5">
                    Publish sprint checklists and mandatory deliverables
                  </p>
                </div>
                <ArrowRight className="w-4 h-4 text-[#8C95A8] group-hover:text-[#3157C8] shrink-0 transition-colors" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('admin-documents')}
                className="w-full py-3 px-2.5 -mx-2.5 rounded-md hover:bg-white/80 flex items-center justify-between gap-3 text-left group cursor-pointer transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#17233B] group-hover:text-[#3157C8] transition-colors">
                    Documents &amp; Letters
                  </p>
                  <p className="font-support text-xs text-[#68738A] mt-0.5">
                    Issue offer letters and internship certificates
                  </p>
                </div>
                <ArrowRight className="w-4 h-4 text-[#8C95A8] group-hover:text-[#3157C8] shrink-0 transition-colors" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('admin-performance')}
                className="w-full py-3 px-2.5 -mx-2.5 rounded-md hover:bg-white/80 flex items-center justify-between gap-3 text-left group cursor-pointer transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#17233B] group-hover:text-[#3157C8] transition-colors">
                    Performance Analytics
                  </p>
                  <p className="font-support text-xs text-[#68738A] mt-0.5">
                    Inspect competency rubrics and cohort velocity
                  </p>
                </div>
                <ArrowRight className="w-4 h-4 text-[#8C95A8] group-hover:text-[#3157C8] shrink-0 transition-colors" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('admin-announcements')}
                className="w-full py-3 px-2.5 -mx-2.5 rounded-md hover:bg-white/80 flex items-center justify-between gap-3 text-left group cursor-pointer transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#17233B] group-hover:text-[#3157C8] transition-colors">
                    Cohort Announcements
                  </p>
                  <p className="font-support text-xs text-[#68738A] mt-0.5">
                    Broadcast schedule notices and evaluation deadlines
                  </p>
                </div>
                <ArrowRight className="w-4 h-4 text-[#8C95A8] group-hover:text-[#3157C8] shrink-0 transition-colors" />
              </button>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
};
