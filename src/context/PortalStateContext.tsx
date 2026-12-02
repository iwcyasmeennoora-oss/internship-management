import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { ToastBanner, ToastMessage } from '../components/common/ToastBanner';
import {
  SAMPLE_ADMIN_ANNOUNCEMENTS,
  SAMPLE_ADMIN_ATTENDANCE_REQUESTS,
  SAMPLE_ADMIN_DOCUMENTS,
  SAMPLE_ADMIN_INTERNS,
  SAMPLE_ADMIN_REPORT_REVIEWS,
  SAMPLE_ADMIN_RESOURCES,
  SAMPLE_ADMIN_TASK_PACKS,
  SAMPLE_ADMIN_TRIALS,
  SAMPLE_ADMIN_WEEKLY_SUBMISSIONS,
  SAMPLE_AUDIT_LOGS,
} from '../data/sampleAdminData';
import {
  SAMPLE_DAILY_REPORTS,
  SAMPLE_DOCUMENTS,
  SAMPLE_INTERN_PROFILE,
  SAMPLE_NOTIFICATIONS,
  SAMPLE_RECENT_ACTIVITIES,
  SAMPLE_SUBMISSIONS,
  SAMPLE_WEEKLY_TASKS,
} from '../data/samplePortalData';
import {
  attendanceService,
  AttendanceSessionDemo,
} from '../services/attendanceService';
import { dailyReportsService } from '../services/dailyReportsService';
import { resetAllDemoStorage } from '../services/demoStorage';
import { documentsService } from '../services/documentsService';
import { internsService } from '../services/internsService';
import {
  AdminSettingsState,
  DEFAULT_ADMIN_SETTINGS,
  DEFAULT_RESOURCE_PROGRESS,
  notificationsService,
} from '../services/notificationsService';
import { reviewsService } from '../services/reviewsService';
import { submissionsService } from '../services/submissionsService';
import {
  FridayDemoPackageState,
  weeklyTasksService,
} from '../services/weeklyTasksService';
import {
  AdminAnnouncementRecord,
  AdminAttendanceRequest,
  AdminDailyReportReviewItem,
  AdminDepartment,
  AdminDocumentRecord,
  AdminInternRecord,
  AdminLearningResourceRecord,
  AdminTaskPack,
  AdminTrialRecord,
  AdminWeeklySubmissionItem,
  AuditLogEntry,
} from '../types/admin';
import {
  ActivityEvent,
  AnnouncementItem,
  AttendanceCorrectionDemo,
  DailyReportItem,
  InternProfile,
  LearningResourceItem,
  LeaveRequestDemo,
  PortalDocumentItem,
  PortalNotificationItem,
  PortalSectionId,
  SubmissionItem,
  WeeklyTaskItem,
} from '../types/portal';
import {
  addDaysIso,
  formatDisplayDate,
  incrementVersion,
  toIsoDateString,
} from '../utils/validation';

export interface ConfirmRequestOptions {
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  tone?: 'danger' | 'primary';
  onConfirm: () => void;
}

export interface SubmitWeeklyPackPayload {
  packId: string;
  weekNumber: number;
  githubUrl: string;
  liveUrl: string;
  fridayVideoUrl?: string;
  linkedInProofUrl?: string;
  notes?: string;
}

interface PortalStateContextValue {
  // UI Feedback
  showToast: (type: ToastMessage['type'], message: string) => void;
  requestConfirm: (options: ConfirmRequestOptions) => void;

  // Intern Portal State
  internProfile: InternProfile;
  isAccountDeactivated: boolean;
  updateInternProfile: (patch: Partial<InternProfile>) => void;
  resetInternProfile: () => void;

  notifications: PortalNotificationItem[];
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;

  activities: ActivityEvent[];
  attendanceSession: AttendanceSessionDemo;
  clockIn: (mode: 'On-Site' | 'Remote') => void;
  clockOut: () => void;
  setAttendanceWorkMode: (mode: 'On-Site' | 'Remote') => void;

  leaveRequests: LeaveRequestDemo[];
  submitLeaveRequest: (req: Omit<LeaveRequestDemo, 'id' | 'submittedLabel' | 'status'>) => void;
  correctionRequests: AttendanceCorrectionDemo[];
  submitCorrectionRequest: (
    req: Omit<AttendanceCorrectionDemo, 'id' | 'submittedLabel' | 'status'>
  ) => void;

  internDailyReports: DailyReportItem[];
  saveInternDailyReport: (report: DailyReportItem, isEdit?: boolean) => void;

  internAssignedTaskPacks: AdminTaskPack[];
  internWeeklyTasks: WeeklyTaskItem[];
  toggleInternTaskComplete: (taskId: string) => void;
  updateInternTaskLinks: (taskId: string, githubUrl: string, liveUrl: string, videoUrl: string) => void;
  fridayDemoPackage: FridayDemoPackageState;
  saveFridayDemoPackage: (pkg: FridayDemoPackageState) => void;
  submitWeeklyPack: (payload: SubmitWeeklyPackPayload) => { ok: boolean; error?: string };

  internSubmissions: SubmissionItem[];
  resubmitInternSubmission: (
    submissionId: string,
    githubUrl: string,
    liveUrl: string,
    notes: string,
    extraLinks?: { fridayVideoUrl?: string; linkedInProofUrl?: string }
  ) => void;

  internDocuments: PortalDocumentItem[];
  acknowledgeInternDocument: (docId: string) => void;

  internAnnouncements: AnnouncementItem[];
  internLearningResources: LearningResourceItem[];
  toggleResourceProgress: (resourceId: string) => void;

  // Admin Portal State
  adminInterns: AdminInternRecord[];
  addAdminIntern: (intern: AdminInternRecord) => void;
  updateAdminIntern: (intern: AdminInternRecord) => void;

  adminAttendanceRequests: AdminAttendanceRequest[];
  decideAttendanceRequest: (
    requestId: string,
    decision: 'Approved' | 'Rejected',
    adminReason: string
  ) => void;

  adminReports: AdminDailyReportReviewItem[];
  updateAdminReportReview: (updated: AdminDailyReportReviewItem) => void;

  adminTaskPacks: AdminTaskPack[];
  publishAdminTaskPack: (pack: AdminTaskPack) => void;

  adminWeeklySubmissions: AdminWeeklySubmissionItem[];
  updateAdminWeeklySubmission: (updated: AdminWeeklySubmissionItem) => void;

  adminTrials: AdminTrialRecord[];
  decideAdminTrial: (
    trialId: string,
    decision: 'Approved' | 'Not Approved',
    comment: string
  ) => void;

  adminDocuments: AdminDocumentRecord[];
  updateAdminDocument: (updated: AdminDocumentRecord) => void;

  adminAnnouncements: AdminAnnouncementRecord[];
  saveAdminAnnouncement: (item: AdminAnnouncementRecord) => void;
  deleteAdminAnnouncement: (id: string) => void;

  adminResources: AdminLearningResourceRecord[];
  saveAdminResource: (item: AdminLearningResourceRecord) => void;
  deleteAdminResource: (id: string) => void;

  auditLogs: AuditLogEntry[];
  adminSettings: AdminSettingsState;
  updateAdminSettings: (patch: Partial<AdminSettingsState>) => void;

  resetAllDemoWorkspace: () => void;
}

const PortalStateContext = createContext<PortalStateContextValue | null>(null);

function isPackAssignedToIntern(pack: AdminTaskPack, profile: InternProfile): boolean {
  if (pack.published === false) return false;
  const internId = profile.internId ?? 'int-101';
  if (pack.selectedInternIds && pack.selectedInternIds.length > 0) {
    return pack.selectedInternIds.includes(internId);
  }
  if (pack.selectedInterns && pack.selectedInterns.length > 0) {
    return pack.selectedInterns.includes(profile.fullName);
  }
  const deptMatch =
    pack.department === 'All Departments' || pack.department === profile.department;
  const batchMatch = !pack.batch || pack.batch === profile.batchCode;
  return deptMatch && batchMatch;
}

function buildTasksFromPack(pack: AdminTaskPack): WeeklyTaskItem[] {
  return pack.dailyInstructions.map((row, idx) => ({
    id: `tsk-${pack.id}-${row.day.toLowerCase()}`,
    packId: pack.id,
    dayOfWeek: row.day,
    title: row.instruction,
    track: pack.department === 'All Departments' ? 'Cohort Sprint' : pack.department,
    weekNumber: pack.weekNumber,
    dueDate: formatDisplayDate(addDaysIso(pack.startDate, idx)),
    deadlineTime: row.deadline,
    requirementLevel: row.mandatory ? 'Mandatory' : 'Optional',
    priority: row.mandatory ? 'High' : 'Low',
    status: 'Scheduled',
    internMarkedComplete: false,
    reviewerStatus: 'Not Submitted',
    estimatedHours: row.mandatory ? 7 : 2,
    description: `${pack.title} — ${row.instruction}`,
    githubUrl: '',
    liveUrl: '',
    videoRequired: row.day === 'Friday' && pack.requireFridayDemo,
    videoUrl: '',
    linkedInRequired: pack.requireLinkedIn,
    linkedInProofUrl: '',
  }));
}

function mapAdminReportStatusToIntern(
  status: AdminDailyReportReviewItem['status']
): DailyReportItem['reviewStatus'] {
  if (status === 'Pending Review') return 'In Review';
  return status;
}

function mapAdminStatusToSubmissionStatus(
  status: AdminDailyReportReviewItem['status'] | AdminWeeklySubmissionItem['status']
): SubmissionItem['status'] {
  if (status === 'Pending Review') return 'Under Review';
  return status;
}

function mapAdminDocStatusToIntern(
  doc: AdminDocumentRecord
): PortalDocumentItem['issuanceStatus'] {
  if (doc.status === 'Issued') return 'Issued';
  if (doc.status === 'Revoked') return 'Revoked';
  if (doc.documentType === 'Offer Letter' && !doc.trialApproved) return 'Not Yet Issued';
  return 'Pending Issue';
}

export const PortalStateProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [confirmState, setConfirmState] = useState<ConfirmRequestOptions | null>(null);

  // Admin Interns loaded early so Intern profile metadata stays synchronized by internId
  const [adminInterns, setAdminInterns] = useState<AdminInternRecord[]>(() =>
    internsService.getAdminInterns()
  );

  const [internProfile, setInternProfile] = useState<InternProfile>(() => {
    const base = internsService.getInternProfile();
    const internId = base.internId ?? 'int-101';
    const directoryMatch = internsService.getAdminInterns().find((i) => i.id === internId);
    if (!directoryMatch) return { ...base, internId };
    return {
      ...base,
      internId,
      fullName: directoryMatch.name,
      email: directoryMatch.email,
      department: directoryMatch.department,
      batchCode: directoryMatch.batch,
      mentorName: directoryMatch.supervisor,
      startDate: formatDisplayDate(directoryMatch.startDate),
      endDate: formatDisplayDate(directoryMatch.endDate),
      accountStatus:
        directoryMatch.accountStatus === 'Deactivated'
          ? 'Deactivated'
          : directoryMatch.internshipStatus === 'Completed'
            ? 'Completed'
            : 'Active Cohort Member',
    };
  });

  const [notifications, setNotifications] = useState<PortalNotificationItem[]>(() =>
    notificationsService.getNotifications()
  );
  const [activities, setActivities] = useState<ActivityEvent[]>(() =>
    notificationsService.getActivities()
  );
  const [attendanceSession, setAttendanceSession] = useState<AttendanceSessionDemo>(() =>
    attendanceService.getSession()
  );
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequestDemo[]>(() =>
    attendanceService.getLeaveRequests()
  );
  const [correctionRequests, setCorrectionRequests] = useState<AttendanceCorrectionDemo[]>(() =>
    attendanceService.getCorrectionRequests()
  );
  const [internDailyReports, setInternDailyReports] = useState<DailyReportItem[]>(() =>
    dailyReportsService.getInternReports()
  );

  const [adminTaskPacks, setAdminTaskPacks] = useState<AdminTaskPack[]>(() =>
    weeklyTasksService.getAdminTaskPacks()
  );

  const [internWeeklyTasks, setInternWeeklyTasks] = useState<WeeklyTaskItem[]>(() => {
    const existingTasks = weeklyTasksService.getInternTasks();
    const packs = weeklyTasksService.getAdminTaskPacks();
    const assignedPacks = packs.filter((p) => isPackAssignedToIntern(p, internProfile));
    const missingTasks: WeeklyTaskItem[] = [];
    assignedPacks.forEach((pack) => {
      const hasPackTasks = existingTasks.some(
        (t) => t.packId === pack.id || (pack.id === 'pack-w6' && !t.packId && t.weekNumber === 6)
      );
      if (!hasPackTasks) {
        missingTasks.push(...buildTasksFromPack(pack));
      }
    });
    return missingTasks.length > 0 ? [...existingTasks, ...missingTasks] : existingTasks;
  });

  const [fridayDemoPackage, setFridayDemoPackage] = useState<FridayDemoPackageState>(() =>
    weeklyTasksService.getFridayDemoPackage()
  );
  const [internSubmissions, setInternSubmissions] = useState<SubmissionItem[]>(() =>
    submissionsService.getInternSubmissions()
  );
  const [internDocuments, setInternDocuments] = useState<PortalDocumentItem[]>(() =>
    documentsService.getInternDocuments()
  );
  const [resourceProgressById, setResourceProgressById] = useState<Record<string, number>>(() =>
    notificationsService.getResourceProgress()
  );

  // Remaining Admin Portal State
  const [adminAttendanceRequests, setAdminAttendanceRequests] = useState<
    AdminAttendanceRequest[]
  >(() => attendanceService.getAdminRequests());
  const [adminReports, setAdminReports] = useState<AdminDailyReportReviewItem[]>(() =>
    dailyReportsService.getAdminReportReviews()
  );
  const [adminWeeklySubmissions, setAdminWeeklySubmissions] = useState<
    AdminWeeklySubmissionItem[]
  >(() => submissionsService.getAdminWeeklySubmissions());
  const [adminTrials, setAdminTrials] = useState<AdminTrialRecord[]>(() =>
    reviewsService.getTrials()
  );
  const [adminDocuments, setAdminDocuments] = useState<AdminDocumentRecord[]>(() =>
    documentsService.getAdminDocuments()
  );
  const [adminAnnouncements, setAdminAnnouncements] = useState<AdminAnnouncementRecord[]>(() =>
    notificationsService.getAdminAnnouncements()
  );
  const [adminResources, setAdminResources] = useState<AdminLearningResourceRecord[]>(() =>
    notificationsService.getAdminResources()
  );
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(() => reviewsService.getAuditLogs());
  const [adminSettings, setAdminSettings] = useState<AdminSettingsState>(() =>
    notificationsService.getAdminSettings()
  );

  const currentInternId = internProfile.internId ?? 'int-101';
  const matchedAdminIntern = useMemo(
    () => adminInterns.find((i) => i.id === currentInternId),
    [adminInterns, currentInternId]
  );
  const isAccountDeactivated =
    internProfile.accountStatus === 'Deactivated' ||
    matchedAdminIntern?.accountStatus === 'Deactivated';

  // Persist slices cleanly whenever updated
  useEffect(() => {
    internsService.saveInternProfile(internProfile);
  }, [internProfile]);

  useEffect(() => {
    notificationsService.saveNotifications(notifications);
  }, [notifications]);

  useEffect(() => {
    notificationsService.saveActivities(activities);
  }, [activities]);

  useEffect(() => {
    attendanceService.saveSession(attendanceSession);
  }, [attendanceSession]);

  useEffect(() => {
    attendanceService.saveLeaveRequests(leaveRequests);
  }, [leaveRequests]);

  useEffect(() => {
    attendanceService.saveCorrectionRequests(correctionRequests);
  }, [correctionRequests]);

  useEffect(() => {
    dailyReportsService.saveInternReports(internDailyReports);
  }, [internDailyReports]);

  useEffect(() => {
    weeklyTasksService.saveInternTasks(internWeeklyTasks);
  }, [internWeeklyTasks]);

  useEffect(() => {
    weeklyTasksService.saveFridayDemoPackage(fridayDemoPackage);
  }, [fridayDemoPackage]);

  useEffect(() => {
    submissionsService.saveInternSubmissions(internSubmissions);
  }, [internSubmissions]);

  useEffect(() => {
    documentsService.saveInternDocuments(internDocuments);
  }, [internDocuments]);

  useEffect(() => {
    notificationsService.saveResourceProgress(resourceProgressById);
  }, [resourceProgressById]);

  useEffect(() => {
    internsService.saveAdminInterns(adminInterns);
  }, [adminInterns]);

  useEffect(() => {
    attendanceService.saveAdminRequests(adminAttendanceRequests);
  }, [adminAttendanceRequests]);

  useEffect(() => {
    dailyReportsService.saveAdminReportReviews(adminReports);
  }, [adminReports]);

  useEffect(() => {
    weeklyTasksService.saveAdminTaskPacks(adminTaskPacks);
  }, [adminTaskPacks]);

  useEffect(() => {
    submissionsService.saveAdminWeeklySubmissions(adminWeeklySubmissions);
  }, [adminWeeklySubmissions]);

  useEffect(() => {
    reviewsService.saveTrials(adminTrials);
  }, [adminTrials]);

  useEffect(() => {
    documentsService.saveAdminDocuments(adminDocuments);
  }, [adminDocuments]);

  useEffect(() => {
    notificationsService.saveAdminAnnouncements(adminAnnouncements);
  }, [adminAnnouncements]);

  useEffect(() => {
    notificationsService.saveAdminResources(adminResources);
  }, [adminResources]);

  useEffect(() => {
    reviewsService.saveAuditLogs(auditLogs);
  }, [auditLogs]);

  useEffect(() => {
    notificationsService.saveAdminSettings(adminSettings);
  }, [adminSettings]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback((type: ToastMessage['type'], message: string) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, type, message }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const requestConfirm = useCallback((options: ConfirmRequestOptions) => {
    setConfirmState(options);
  }, []);

  const appendAudit = useCallback(
    (
      action: string,
      relatedRecord: string,
      description: string,
      previousValue: string,
      updatedValue: string,
      actor = 'Elena Rostova (Admin Demo)'
    ) => {
      const entry: AuditLogEntry = {
        id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        action,
        actor,
        relatedRecord,
        timestamp: '2026-12-01 · Just now',
        description,
        previousValue,
        updatedValue,
      };
      setAuditLogs((prev) => [entry, ...prev]);
    },
    []
  );

  const appendActivity = useCallback(
    (
      title: string,
      detail: string,
      category: ActivityEvent['category'],
      targetSection: PortalSectionId
    ) => {
      const item: ActivityEvent = {
        id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 4)}`,
        timestamp: 'Today · Just now',
        title,
        detail,
        category,
        targetSection,
      };
      setActivities((prev) => [item, ...prev.slice(0, 9)]);
    },
    []
  );

  const pushInternNotification = useCallback(
    (
      title: string,
      message: string,
      category: PortalNotificationItem['category'],
      targetSection: PortalSectionId
    ) => {
      const item: PortalNotificationItem = {
        id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 4)}`,
        title,
        message,
        timeAgo: 'Just now',
        category,
        read: false,
        targetSection,
      };
      setNotifications((prev) => [item, ...prev]);
    },
    []
  );

  const guardActiveAccount = useCallback((): boolean => {
    if (isAccountDeactivated) {
      showToast(
        'error',
        'Demo account is Deactivated by Admin. Reactivate in Admin Intern Management to perform actions.'
      );
      return false;
    }
    return true;
  }, [isAccountDeactivated, showToast]);

  // Intern Handlers
  const updateInternProfile = useCallback(
    (patch: Partial<InternProfile>) => {
      if (!guardActiveAccount()) return;
      setInternProfile((prev) => ({
        ...prev,
        phone: patch.phone ?? prev.phone,
        university: patch.university ?? prev.university,
        location: patch.location ?? prev.location,
        githubUrl: patch.githubUrl ?? prev.githubUrl,
        linkedinUrl: patch.linkedinUrl ?? prev.linkedinUrl,
      }));
      appendActivity(
        'Personal profile details updated',
        'Updated permitted contact or portfolio links in local demo',
        'Task',
        'profile'
      );
    },
    [appendActivity, guardActiveAccount]
  );

  const resetInternProfile = useCallback(() => {
    if (!guardActiveAccount()) return;
    setInternProfile((prev) => ({
      ...prev,
      phone: SAMPLE_INTERN_PROFILE.phone,
      university: SAMPLE_INTERN_PROFILE.university,
      location: SAMPLE_INTERN_PROFILE.location,
      githubUrl: SAMPLE_INTERN_PROFILE.githubUrl,
      linkedinUrl: SAMPLE_INTERN_PROFILE.linkedinUrl,
    }));
  }, [guardActiveAccount]);

  const markNotificationRead = useCallback((id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const setAttendanceWorkMode = useCallback(
    (mode: 'On-Site' | 'Remote') => {
      if (!guardActiveAccount()) return;
      setAttendanceSession((prev) => ({ ...prev, workMode: mode }));
    },
    [guardActiveAccount]
  );

  const clockIn = useCallback(
    (mode: 'On-Site' | 'Remote') => {
      if (!guardActiveAccount()) return;
      const nowLabel = new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      });
      setAttendanceSession({
        clockState: 'clocked-in',
        workMode: mode,
        clockInEpochMs: Date.now(),
        clockInLabel: nowLabel,
        clockOutLabel: null,
        lastDurationSeconds: 0,
      });
      appendActivity(
        `Clocked in (${mode}) — Demo Session`,
        `Session timer started at ${nowLabel}`,
        'Attendance',
        'attendance'
      );
    },
    [appendActivity, guardActiveAccount]
  );

  const clockOut = useCallback(() => {
    if (!guardActiveAccount()) return;
    const nowMs = Date.now();
    const nowLabel = new Date(nowMs).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
    setAttendanceSession((prev) => {
      const elapsed = prev.clockInEpochMs
        ? Math.max(0, Math.floor((nowMs - prev.clockInEpochMs) / 1000))
        : prev.lastDurationSeconds;
      return {
        ...prev,
        clockState: 'clocked-out',
        clockOutLabel: nowLabel,
        clockInEpochMs: null,
        lastDurationSeconds: elapsed,
      };
    });
    appendActivity(
      'Clocked out — Demo Session Complete',
      `Session closed at ${nowLabel} in local demo state`,
      'Attendance',
      'attendance'
    );
  }, [appendActivity, guardActiveAccount]);

  const submitLeaveRequest = useCallback(
    (req: Omit<LeaveRequestDemo, 'id' | 'submittedLabel' | 'status'>) => {
      if (!guardActiveAccount()) return;
      const id = `lv-${Date.now()}`;
      const newLeave: LeaveRequestDemo = {
        ...req,
        id,
        submittedLabel: 'Queued in Demo UI (Synced with Admin Demo)',
        status: 'Demo Pending Review',
      };
      setLeaveRequests((prev) => [newLeave, ...prev]);

      const adminReq: AdminAttendanceRequest = {
        id: `req-${id}`,
        internId: currentInternId,
        requestType: 'Leave',
        internName: internProfile.fullName,
        department: internProfile.department as AdminDepartment,
        batch: internProfile.batchCode,
        targetDate:
          req.startDate === req.endDate ? req.startDate : `${req.startDate} → ${req.endDate}`,
        detail: `${req.leaveType} (${req.startDate} to ${req.endDate})`,
        reason: req.reason,
        status: 'Pending',
      };
      setAdminAttendanceRequests((prev) => [adminReq, ...prev]);
      appendActivity(
        `Leave request queued (${req.leaveType})`,
        `${req.startDate} – ${req.endDate} · Pending Admin review`,
        'Attendance',
        'attendance'
      );
    },
    [
      appendActivity,
      currentInternId,
      guardActiveAccount,
      internProfile.batchCode,
      internProfile.department,
      internProfile.fullName,
    ]
  );

  const submitCorrectionRequest = useCallback(
    (req: Omit<AttendanceCorrectionDemo, 'id' | 'submittedLabel' | 'status'>) => {
      if (!guardActiveAccount()) return;
      const id = `cor-${Date.now()}`;
      const newCorr: AttendanceCorrectionDemo = {
        ...req,
        id,
        submittedLabel: 'Queued in Demo UI (Synced with Admin Demo)',
        status: 'Demo Pending Review',
      };
      setCorrectionRequests((prev) => [newCorr, ...prev]);

      const adminReq: AdminAttendanceRequest = {
        id: `req-${id}`,
        internId: currentInternId,
        requestType: 'Correction',
        internName: internProfile.fullName,
        department: internProfile.department as AdminDepartment,
        batch: internProfile.batchCode,
        targetDate: req.targetDate,
        detail: `Check-In ${req.requestedCheckIn} → Check-Out ${req.requestedCheckOut}`,
        reason: req.reason,
        status: 'Pending',
      };
      setAdminAttendanceRequests((prev) => [adminReq, ...prev]);
      appendActivity(
        `Attendance correction requested (${req.targetDate})`,
        `Requested ${req.requestedCheckIn}–${req.requestedCheckOut}`,
        'Attendance',
        'attendance'
      );
    },
    [
      appendActivity,
      currentInternId,
      guardActiveAccount,
      internProfile.batchCode,
      internProfile.department,
      internProfile.fullName,
    ]
  );

  const saveInternDailyReport = useCallback(
    (report: DailyReportItem, isEdit = false) => {
      if (!guardActiveAccount()) return;
      const isoDate = toIsoDateString(report.isoDate ?? report.date);
      const displayDate = formatDisplayDate(isoDate);

      const existing = internDailyReports.find((r) => r.id === report.id);
      const isResubmission =
        Boolean(existing) &&
        report.reviewStatus === 'Submitted' &&
        (existing?.reviewStatus === 'Needs Revision' ||
          existing?.reviewStatus === 'Rejected' ||
          existing?.reviewStatus === 'Submitted' ||
          existing?.reviewStatus === 'In Review');

      const existingPrevVersions = existing?.previousVersions ?? report.previousVersions ?? [];
      const nextPreviousVersions =
        isResubmission && existing
          ? [
              {
                version: existing.version ?? 'v1.0',
                date: existing.date,
                summary: existing.summary,
                reviewStatus: existing.reviewStatus,
                reviewerFeedback: existing.reviewerFeedback,
              },
              ...existingPrevVersions,
            ]
          : existingPrevVersions;

      const nextVersion = isResubmission
        ? incrementVersion(existing?.version ?? 'v1.0')
        : existing?.version ?? report.version ?? 'v1.0';

      const preservedFeedback = report.reviewerFeedback ?? existing?.reviewerFeedback ?? '';

      const normalizedReport: DailyReportItem = {
        ...report,
        internId: currentInternId,
        date: displayDate,
        isoDate,
        version: nextVersion,
        previousVersions: nextPreviousVersions,
        reviewerFeedback: preservedFeedback || undefined,
      };

      setInternDailyReports((prev) => {
        const exists = prev.some((r) => r.id === normalizedReport.id);
        return exists
          ? prev.map((r) => (r.id === normalizedReport.id ? normalizedReport : r))
          : [normalizedReport, ...prev];
      });

      if (normalizedReport.reviewStatus === 'Submitted' || normalizedReport.reviewStatus === 'In Review') {
        setAdminReports((prev) => {
          const existingAdmin = prev.find(
            (r) => r.reportId === normalizedReport.id || r.id === `rev-${normalizedReport.id}`
          );
          const mapped: AdminDailyReportReviewItem = {
            id: existingAdmin?.id ?? `rev-${normalizedReport.id}`,
            reportId: normalizedReport.id,
            internId: currentInternId,
            internName: internProfile.fullName,
            department: internProfile.department as AdminDepartment,
            batch: internProfile.batchCode,
            reportDate: isoDate,
            assignedTask: normalizedReport.assignedTask,
            workCompleted: normalizedReport.summary,
            skillsLearned: normalizedReport.skillsLearned,
            blockers: normalizedReport.blockers,
            githubUrl: normalizedReport.githubUrl,
            liveUrl: normalizedReport.liveUrl,
            evidenceSummary: normalizedReport.evidenceNote,
            version: nextVersion,
            previousVersions: nextPreviousVersions.map((pv) => ({
              version: pv.version,
              date: toIsoDateString(pv.date),
              note: pv.summary,
              status: pv.reviewStatus,
              reviewerFeedback: pv.reviewerFeedback,
            })),
            status: 'Pending Review',
            reviewerFeedback: preservedFeedback,
          };
          return existingAdmin
            ? prev.map((r) => (r.id === existingAdmin.id ? mapped : r))
            : [mapped, ...prev];
        });

        // Sync or create corresponding SubmissionItem so My Submissions stays aligned
        setInternSubmissions((prev) => {
          const existingSub = prev.find((s) => s.sourceReportId === normalizedReport.id);
          const historyEntry = {
            version: nextVersion,
            submittedAt: `${displayDate} · ${isResubmission ? 'Resubmitted' : 'Submitted'}`,
            notes: normalizedReport.summary,
            reviewerStatus: 'Under Review' as const,
            reviewerComment: preservedFeedback || 'Queued for Admin daily report review.',
          };
          if (existingSub) {
            return prev.map((s) =>
              s.id === existingSub.id
                ? {
                    ...s,
                    title: normalizedReport.title,
                    version: nextVersion,
                    submittedAt: displayDate,
                    status: 'Under Review',
                    githubUrl: normalizedReport.githubUrl,
                    liveUrl: normalizedReport.liveUrl,
                    feedback:
                      preservedFeedback ||
                      'Resubmitted daily report in demo state. Awaiting reviewer inspection.',
                    history: [historyEntry, ...s.history],
                  }
                : s
            );
          }
          const createdSub: SubmissionItem = {
            id: `sub-${normalizedReport.id}`,
            internId: currentInternId,
            sourceReportId: normalizedReport.id,
            title: normalizedReport.title,
            submissionType: 'Daily Report',
            category: 'Daily Engineering Report',
            submittedAt: displayDate,
            weekNumber: normalizedReport.weekNumber,
            version: nextVersion,
            status: 'Under Review',
            score: null,
            reviewer: internProfile.mentorName,
            feedback:
              preservedFeedback || 'Submitted in demo state. Awaiting Admin review.',
            githubUrl: normalizedReport.githubUrl,
            liveUrl: normalizedReport.liveUrl,
            history: [historyEntry],
          };
          return [createdSub, ...prev];
        });

        appendActivity(
          isEdit ? `Daily Report updated & submitted (${nextVersion})` : `Daily Report submitted (${nextVersion})`,
          `${normalizedReport.assignedTask} (${displayDate})`,
          'Report',
          'daily-reports'
        );
      } else {
        appendActivity(
          `Daily Report saved as Draft`,
          `${normalizedReport.assignedTask} (${displayDate})`,
          'Report',
          'daily-reports'
        );
      }
    },
    [
      appendActivity,
      currentInternId,
      guardActiveAccount,
      internDailyReports,
      internProfile.batchCode,
      internProfile.department,
      internProfile.fullName,
      internProfile.mentorName,
    ]
  );

  const toggleInternTaskComplete = useCallback(
    (taskId: string) => {
      if (!guardActiveAccount()) return;
      setInternWeeklyTasks((prev) =>
        prev.map((task) => {
          if (task.id !== taskId) return task;
          const nextComplete = !task.internMarkedComplete;
          return {
            ...task,
            internMarkedComplete: nextComplete,
            status: nextComplete
              ? task.reviewerStatus === 'Accepted'
                ? 'Completed'
                : 'In Review'
              : 'In Progress',
            reviewerStatus:
              task.reviewerStatus === 'Accepted'
                ? 'Accepted'
                : nextComplete
                  ? 'Pending Review'
                  : 'Not Submitted',
          };
        })
      );
    },
    [guardActiveAccount]
  );

  const updateInternTaskLinks = useCallback(
    (taskId: string, githubUrl: string, liveUrl: string, videoUrl: string) => {
      if (!guardActiveAccount()) return;
      setInternWeeklyTasks((prev) =>
        prev.map((task) =>
          task.id === taskId ? { ...task, githubUrl, liveUrl, videoUrl } : task
        )
      );
    },
    [guardActiveAccount]
  );

  const saveFridayDemoPackage = useCallback(
    (pkg: FridayDemoPackageState) => {
      if (!guardActiveAccount()) return;
      setFridayDemoPackage(pkg);
      setInternWeeklyTasks((prev) =>
        prev.map((task) =>
          task.id === 'tsk-605' || (task.weekNumber === 6 && task.videoRequired)
            ? {
                ...task,
                githubUrl: pkg.githubUrl,
                liveUrl: pkg.liveUrl,
                videoUrl: pkg.videoUrl,
              }
            : task
        )
      );
      appendActivity(
        'Friday Demonstration links staged',
        'Updated GitHub, Live preview, and Demo video links',
        'Task',
        'weekly-tasks'
      );
    },
    [appendActivity, guardActiveAccount]
  );

  const submitWeeklyPack = useCallback(
    (payload: SubmitWeeklyPackPayload): { ok: boolean; error?: string } => {
      if (!guardActiveAccount()) {
        return { ok: false, error: 'Account is deactivated.' };
      }

      const pack = adminTaskPacks.find((p) => p.id === payload.packId);
      const packTasks = internWeeklyTasks.filter(
        (t) =>
          t.packId === payload.packId ||
          (!t.packId && payload.packId === 'pack-w6' && t.weekNumber === payload.weekNumber)
      );

      const incompleteMandatory = packTasks.filter(
        (t) => t.requirementLevel === 'Mandatory' && !t.internMarkedComplete
      );
      if (incompleteMandatory.length > 0) {
        return {
          ok: false,
          error: `Complete all mandatory tasks first (${incompleteMandatory
            .map((t) => t.dayOfWeek)
            .join(', ')}).`,
        };
      }

      const existingAdminSub = adminWeeklySubmissions.find(
        (s) =>
          (s.internId ? s.internId === currentInternId : s.internName === internProfile.fullName) &&
          (s.packId === payload.packId || (!s.packId && s.weekNumber === payload.weekNumber))
      );

      if (
        existingAdminSub &&
        (existingAdminSub.status === 'Pending Review' || existingAdminSub.status === 'Accepted')
      ) {
        return {
          ok: false,
          error: `Week ${payload.weekNumber} pack is already "${existingAdminSub.status}".`,
        };
      }

      const isResubmit = Boolean(existingAdminSub);
      const nextVersion = isResubmit
        ? incrementVersion(existingAdminSub?.version ?? 'v1.0')
        : 'v1.0';

      const daysOrder: WeeklyTaskItem['dayOfWeek'][] = [
        'Monday',
        'Tuesday',
        'Wednesday',
        'Thursday',
        'Friday',
      ];
      const checklist: AdminWeeklySubmissionItem['checklist'] = daysOrder
        .map((day) => {
          const dayTasks = packTasks.filter((t) => t.dayOfWeek === day);
          if (dayTasks.length === 0) return null;
          const primary =
            dayTasks.find((t) => t.requirementLevel === 'Mandatory') ?? dayTasks[0];
          const existingRow = existingAdminSub?.checklist.find((c) => c.day === day);
          return {
            day,
            taskTitle: primary.title,
            mandatory: dayTasks.some((t) => t.requirementLevel === 'Mandatory'),
            completed: dayTasks
              .filter((t) => t.requirementLevel === 'Mandatory')
              .every((t) => t.internMarkedComplete),
            approved:
              primary.reviewerStatus === 'Accepted' || Boolean(existingRow?.approved),
          };
        })
        .filter((row): row is AdminWeeklySubmissionItem['checklist'][number] => row !== null);

      const adminSubId = existingAdminSub?.id ?? `wsub-${currentInternId}-${payload.packId}`;
      const submissionTitle = pack?.title ?? `Week ${payload.weekNumber} Deliverable Package`;

      const nextAdminSub: AdminWeeklySubmissionItem = {
        id: adminSubId,
        internId: currentInternId,
        packId: payload.packId,
        version: nextVersion,
        internName: internProfile.fullName,
        department: internProfile.department as AdminDepartment,
        batch: internProfile.batchCode,
        weekNumber: payload.weekNumber,
        submittedAt: '2026-12-01 · Just now',
        checklist,
        githubRequired: pack?.requireGithub ?? true,
        liveRequired: pack?.requireLiveUrl ?? true,
        fridayDemoRequired: pack?.requireFridayDemo ?? true,
        githubUrl: payload.githubUrl.trim(),
        liveUrl: payload.liveUrl.trim(),
        fridayVideoUrl: (payload.fridayVideoUrl ?? '').trim(),
        linkedInRequired: pack?.requireLinkedIn ?? false,
        linkedInProofUrl: (payload.linkedInProofUrl ?? '').trim(),
        status: 'Pending Review',
        feedbackHistory: [
          {
            date: '2026-12-01',
            reviewer: internProfile.fullName,
            status: isResubmit ? `Resubmitted (${nextVersion})` : 'Submitted for Review',
            version: nextVersion,
            comment: payload.notes?.trim() || `Submitted Week ${payload.weekNumber} deliverable package.`,
          },
          ...(existingAdminSub?.feedbackHistory ?? []),
        ],
      };

      setAdminWeeklySubmissions((prev) => {
        const exists = prev.some((s) => s.id === adminSubId);
        return exists
          ? prev.map((s) => (s.id === adminSubId ? nextAdminSub : s))
          : [nextAdminSub, ...prev];
      });

      setInternWeeklyTasks((prev) =>
        prev.map((t) => {
          const matchesPack =
            t.packId === payload.packId ||
            (!t.packId && payload.packId === 'pack-w6' && t.weekNumber === payload.weekNumber);
          if (!matchesPack) return t;
          return {
            ...t,
            status: t.reviewerStatus === 'Accepted' ? 'Completed' : 'In Review',
            reviewerStatus: t.reviewerStatus === 'Accepted' ? 'Accepted' : 'Pending Review',
            githubUrl: t.githubUrl || payload.githubUrl.trim(),
            liveUrl: t.liveUrl || payload.liveUrl.trim(),
            videoUrl:
              t.videoRequired && payload.fridayVideoUrl
                ? payload.fridayVideoUrl.trim()
                : t.videoUrl,
            linkedInProofUrl: payload.linkedInProofUrl?.trim() ?? t.linkedInProofUrl,
          };
        })
      );

      setInternSubmissions((prev) => {
        const existingSub = prev.find(
          (s) =>
            s.sourceAdminSubmissionId === adminSubId ||
            (s.sourceWeeklyPackId && s.sourceWeeklyPackId === payload.packId)
        );
        const histEntry = {
          version: nextVersion,
          submittedAt: 'Dec 01, 2026 · Just now',
          notes: payload.notes?.trim() || `Submitted Week ${payload.weekNumber} weekly pack.`,
          reviewerStatus: 'Under Review' as const,
          reviewerComment: 'Queued for Admin Weekly Submission Review.',
        };
        if (existingSub) {
          return prev.map((s) =>
            s.id === existingSub.id
              ? {
                  ...s,
                  version: nextVersion,
                  submittedAt: 'Dec 01, 2026',
                  status: 'Under Review',
                  githubUrl: payload.githubUrl.trim(),
                  liveUrl: payload.liveUrl.trim(),
                  fridayVideoUrl: payload.fridayVideoUrl?.trim(),
                  linkedInProofUrl: payload.linkedInProofUrl?.trim(),
                  feedback: `Submitted ${nextVersion} for Admin weekly review.`,
                  history: [histEntry, ...s.history],
                }
              : s
          );
        }
        const created: SubmissionItem = {
          id: `sub-pack-${payload.packId}`,
          internId: currentInternId,
          sourceWeeklyPackId: payload.packId,
          sourceAdminSubmissionId: adminSubId,
          title: submissionTitle,
          submissionType: 'Weekly Deliverable',
          category: 'Weekly Task Pack',
          submittedAt: 'Dec 01, 2026',
          weekNumber: payload.weekNumber,
          version: nextVersion,
          status: 'Under Review',
          score: null,
          reviewer: internProfile.mentorName,
          feedback: `Submitted ${nextVersion} for Admin weekly review.`,
          githubUrl: payload.githubUrl.trim(),
          liveUrl: payload.liveUrl.trim(),
          fridayVideoUrl: payload.fridayVideoUrl?.trim(),
          linkedInProofUrl: payload.linkedInProofUrl?.trim(),
          history: [histEntry],
        };
        return [created, ...prev];
      });

      appendActivity(
        `Week ${payload.weekNumber} pack submitted (${nextVersion})`,
        `${submissionTitle} queued for Admin Weekly Submission Review`,
        'Task',
        'submissions'
      );
      appendAudit(
        'Weekly Submission Submitted',
        `${internProfile.fullName} · Week ${payload.weekNumber} (${nextVersion})`,
        `Submitted weekly task pack deliverables from Intern Weekly Tasks.`,
        existingAdminSub ? `Status: ${existingAdminSub.status}` : 'Not Submitted',
        'Status: Pending Review',
        `${internProfile.fullName} (Intern Demo)`
      );

      return { ok: true };
    },
    [
      adminTaskPacks,
      adminWeeklySubmissions,
      appendActivity,
      appendAudit,
      currentInternId,
      guardActiveAccount,
      internProfile.batchCode,
      internProfile.department,
      internProfile.fullName,
      internProfile.mentorName,
      internWeeklyTasks,
    ]
  );

  const resubmitInternSubmission = useCallback(
    (
      submissionId: string,
      githubUrl: string,
      liveUrl: string,
      notes: string,
      extraLinks?: { fridayVideoUrl?: string; linkedInProofUrl?: string }
    ) => {
      if (!guardActiveAccount()) return;
      const existingSub = internSubmissions.find((s) => s.id === submissionId);
      if (!existingSub) return;

      const nextVersion = incrementVersion(existingSub.version);
      const nextGithub = githubUrl || existingSub.githubUrl;
      const nextLive = liveUrl || existingSub.liveUrl;
      const nextVideo = extraLinks?.fridayVideoUrl ?? existingSub.fridayVideoUrl;
      const nextLinkedIn = extraLinks?.linkedInProofUrl ?? existingSub.linkedInProofUrl;

      setInternSubmissions((prev) =>
        prev.map((item) => {
          if (item.id !== submissionId) return item;
          return {
            ...item,
            version: nextVersion,
            submittedAt: 'Dec 01, 2026',
            status: 'Under Review',
            githubUrl: nextGithub,
            liveUrl: nextLive,
            fridayVideoUrl: nextVideo,
            linkedInProofUrl: nextLinkedIn,
            feedback: `Resubmitted (${nextVersion}) in local demo. Awaiting Admin review.`,
            history: [
              {
                version: nextVersion,
                submittedAt: 'Dec 01, 2026 · Resubmitted',
                notes,
                reviewerStatus: 'Under Review',
                reviewerComment: 'Queued for updated Admin evaluation.',
              },
              ...item.history,
            ],
          };
        })
      );

      // Sync back to Daily Report & Admin Daily Report Reviews if linked to a daily report
      if (existingSub.sourceReportId) {
        const repId = existingSub.sourceReportId;
        const existingRep = internDailyReports.find((r) => r.id === repId);
        const snapshot = existingRep
          ? {
              version: existingRep.version ?? existingSub.version,
              date: existingRep.date,
              summary: existingRep.summary,
              reviewStatus: existingRep.reviewStatus,
              reviewerFeedback: existingRep.reviewerFeedback,
            }
          : null;

        setInternDailyReports((prev) =>
          prev.map((rep) => {
            if (rep.id !== repId) return rep;
            const prevList = snapshot ? [snapshot, ...(rep.previousVersions ?? [])] : rep.previousVersions ?? [];
            return {
              ...rep,
              version: nextVersion,
              reviewStatus: 'Submitted',
              githubUrl: nextGithub,
              liveUrl: nextLive,
              evidenceNote: notes || rep.evidenceNote,
              previousVersions: prevList,
            };
          })
        );

        setAdminReports((prev) => {
          const existingAdmin = prev.find(
            (r) => r.reportId === repId || r.id === `rev-${repId}`
          );
          const updatedPrev = snapshot
            ? [
                {
                  version: snapshot.version,
                  date: toIsoDateString(snapshot.date),
                  note: snapshot.summary,
                  status: snapshot.reviewStatus,
                  reviewerFeedback: snapshot.reviewerFeedback,
                },
                ...(existingAdmin?.previousVersions ?? []),
              ]
            : existingAdmin?.previousVersions ?? [];

          if (existingAdmin) {
            return prev.map((r) =>
              r.id === existingAdmin.id
                ? {
                    ...r,
                    version: nextVersion,
                    status: 'Pending Review',
                    githubUrl: nextGithub,
                    liveUrl: nextLive,
                    evidenceSummary: notes || r.evidenceSummary,
                    previousVersions: updatedPrev,
                  }
                : r
            );
          }

          const createdAdmin: AdminDailyReportReviewItem = {
            id: `rev-${repId}`,
            reportId: repId,
            internId: currentInternId,
            internName: internProfile.fullName,
            department: internProfile.department as AdminDepartment,
            batch: internProfile.batchCode,
            reportDate: toIsoDateString(existingRep?.isoDate ?? existingRep?.date ?? existingSub.submittedAt),
            assignedTask: existingRep?.assignedTask ?? existingSub.title,
            workCompleted: existingRep?.summary ?? notes,
            skillsLearned: existingRep?.skillsLearned ?? [],
            blockers: existingRep?.blockers ?? 'None reported',
            githubUrl: nextGithub,
            liveUrl: nextLive,
            evidenceSummary: notes || existingRep?.evidenceNote || 'Resubmitted via My Submissions.',
            version: nextVersion,
            previousVersions: updatedPrev,
            status: 'Pending Review',
            reviewerFeedback: existingRep?.reviewerFeedback ?? existingSub.feedback,
          };
          return [createdAdmin, ...prev];
        });
      }

      // Sync back to Admin Weekly Submissions if linked to a weekly deliverable
      if (existingSub.sourceAdminSubmissionId || existingSub.sourceWeeklyPackId) {
        setAdminWeeklySubmissions((prev) =>
          prev.map((ws) => {
            const matches =
              ws.id === existingSub.sourceAdminSubmissionId ||
              (existingSub.sourceWeeklyPackId &&
                ws.packId === existingSub.sourceWeeklyPackId &&
                (ws.internId ? ws.internId === currentInternId : ws.internName === internProfile.fullName));
            if (!matches) return ws;
            return {
              ...ws,
              version: nextVersion,
              submittedAt: '2026-12-01 · Resubmitted',
              githubUrl: nextGithub,
              liveUrl: nextLive,
              fridayVideoUrl: nextVideo ?? ws.fridayVideoUrl,
              linkedInProofUrl: nextLinkedIn ?? ws.linkedInProofUrl,
              status: 'Pending Review',
              feedbackHistory: [
                {
                  date: '2026-12-01',
                  reviewer: internProfile.fullName,
                  status: `Resubmitted (${nextVersion})`,
                  version: nextVersion,
                  comment: notes,
                },
                ...ws.feedbackHistory,
              ],
            };
          })
        );
      }

      appendActivity(
        `Resubmitted ${existingSub.title} (${nextVersion})`,
        'Updated deliverable URLs and synced to Admin review queue',
        'Review',
        'submissions'
      );
    },
    [
      appendActivity,
      currentInternId,
      guardActiveAccount,
      internDailyReports,
      internProfile.batchCode,
      internProfile.department,
      internProfile.fullName,
      internSubmissions,
    ]
  );

  const acknowledgeInternDocument = useCallback(
    (docId: string) => {
      if (!guardActiveAccount()) return;
      setInternDocuments((prev) =>
        prev.map((doc) =>
          doc.id === docId && doc.acknowledgement === 'Action Required'
            ? { ...doc, acknowledgement: 'Acknowledged' }
            : doc
        )
      );
    },
    [guardActiveAccount]
  );

  const toggleResourceProgress = useCallback(
    (resourceId: string) => {
      if (!guardActiveAccount()) return;
      setResourceProgressById((prev) => ({
        ...prev,
        [resourceId]: prev[resourceId] === 100 ? 0 : 100,
      }));
    },
    [guardActiveAccount]
  );

  // Derived Intern Task Packs, Announcements & Learning Resources (Single Source of Truth)
  const internAssignedTaskPacks = useMemo(
    () => adminTaskPacks.filter((pack) => isPackAssignedToIntern(pack, internProfile)),
    [adminTaskPacks, internProfile]
  );

  const internAnnouncements = useMemo<AnnouncementItem[]>(() => {
    return adminAnnouncements
      .filter((a) => {
        if (a.audienceType === 'All Interns') return true;
        if (a.audienceType === 'Department') return a.audienceTarget === internProfile.department;
        if (a.audienceType === 'Batch') return a.audienceTarget === internProfile.batchCode;
        return a.audienceTarget.toLowerCase().includes(internProfile.fullName.toLowerCase());
      })
      .map((a) => ({
        id: a.id,
        title: a.title,
        author: a.author,
        authorRole: a.authorRole ?? `${a.audienceType} · ${a.audienceTarget}`,
        publishedAt: formatDisplayDate(a.publishDate),
        priority: a.priority ?? (a.audienceType === 'All Interns' ? 'Important' : 'Cohort Update'),
        excerpt: a.message.slice(0, 140) + (a.message.length > 140 ? '…' : ''),
        fullMessage: a.message,
      }));
  }, [adminAnnouncements, internProfile.batchCode, internProfile.department, internProfile.fullName]);

  const internLearningResources = useMemo<LearningResourceItem[]>(() => {
    return adminResources
      .filter(
        (ar) =>
          ar.department === 'All Departments' || ar.department === internProfile.department
      )
      .map((ar) => ({
        id: ar.id,
        title: ar.title,
        category: ar.category,
        track:
          ar.track ??
          (ar.department === 'Frontend Engineering'
            ? 'Frontend Architecture'
            : 'Engineering Process'),
        format: ar.format ?? 'Reference Docs',
        duration: ar.duration ?? '15 min read',
        progressPercent: resourceProgressById[ar.id] ?? 0,
        summary: ar.summary,
        guideHighlights:
          ar.guideHighlights && ar.guideHighlights.length > 0
            ? ar.guideHighlights
            : [`Department scope: ${ar.department}`, `Reference link: ${ar.url}`],
        referencePath: ar.url,
      }));
  }, [adminResources, internProfile.department, resourceProgressById]);

  // Admin Handlers
  const addAdminIntern = useCallback(
    (intern: AdminInternRecord) => {
      setAdminInterns((prev) => [intern, ...prev]);
      appendAudit(
        'Intern Added',
        `Intern: ${intern.name}`,
        `Assigned to ${intern.department} (${intern.batch}) under ${intern.supervisor}.`,
        'None',
        `Status: ${intern.internshipStatus}`
      );
    },
    [appendAudit]
  );

  const updateAdminIntern = useCallback(
    (updated: AdminInternRecord) => {
      const existing = adminInterns.find((item) => item.id === updated.id);
      const prevStatus = existing
        ? `${existing.department} · ${existing.accountStatus}`
        : 'Previous Assignment';

      setAdminInterns((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      );

      // Keep Trials & Documents directory details aligned by internId
      setAdminTrials((prev) =>
        prev.map((t) =>
          t.internId === updated.id
            ? {
                ...t,
                internName: updated.name,
                department: updated.department,
                batch: updated.batch,
                supervisor: updated.supervisor,
              }
            : t
        )
      );
      setAdminDocuments((prev) =>
        prev.map((d) =>
          d.internId === updated.id
            ? {
                ...d,
                internName: updated.name,
                department: updated.department,
                batch: updated.batch,
              }
            : d
        )
      );

      // Sync Admin-controlled metadata directly to the active Intern Profile by stable internId
      if (updated.id === currentInternId) {
        setInternProfile((prev) => ({
          ...prev,
          fullName: updated.name,
          email: updated.email,
          department: updated.department,
          batchCode: updated.batch,
          mentorName: updated.supervisor,
          startDate: formatDisplayDate(updated.startDate),
          endDate: formatDisplayDate(updated.endDate),
          accountStatus:
            updated.accountStatus === 'Deactivated'
              ? 'Deactivated'
              : updated.internshipStatus === 'Completed'
                ? 'Completed'
                : 'Active Cohort Member',
        }));
      }

      const actionLabel =
        existing && existing.accountStatus !== updated.accountStatus
          ? updated.accountStatus === 'Deactivated'
            ? 'Account Deactivated'
            : 'Account Reactivated'
          : 'Intern Record Updated';

      appendAudit(
        actionLabel,
        `Intern: ${updated.name} (${updated.id})`,
        `Updated assignment or account status in directory.`,
        prevStatus,
        `${updated.department} · ${updated.accountStatus}`
      );
    },
    [adminInterns, appendAudit, currentInternId]
  );

  const decideAttendanceRequest = useCallback(
    (requestId: string, decision: 'Approved' | 'Rejected', adminReason: string) => {
      const matched = adminAttendanceRequests.find((req) => req.id === requestId);
      if (!matched) return;

      const previousStatus = matched.status;

      setAdminAttendanceRequests((prev) =>
        prev.map((req) =>
          req.id === requestId ? { ...req, status: decision, adminReason } : req
        )
      );

      // Sync back to Intern leave/correction queues
      const isTargetIntern =
        matched.internId === currentInternId ||
        (!matched.internId && matched.internName === internProfile.fullName);

      if (isTargetIntern) {
        if (matched.requestType === 'Leave') {
          const leaveId = matched.id.replace(/^req-/, '');
          setLeaveRequests((prev) =>
            prev.map((lv) =>
              lv.id === leaveId || lv.startDate === matched.targetDate
                ? {
                    ...lv,
                    status: decision,
                    submittedLabel: `Admin Decision: ${decision} (${adminReason})`,
                  }
                : lv
            )
          );
        } else {
          const corrId = matched.id.replace(/^req-/, '');
          setCorrectionRequests((prev) =>
            prev.map((cor) =>
              cor.id === corrId || cor.targetDate === matched.targetDate
                ? {
                    ...cor,
                    status: decision,
                    submittedLabel: `Admin Decision: ${decision} (${adminReason})`,
                  }
                : cor
            )
          );
        }

        pushInternNotification(
          `${matched.requestType} Request ${decision} (${matched.targetDate})`,
          adminReason,
          'Announcements',
          'attendance'
        );
      }

      appendAudit(
        `${matched.requestType} Request ${decision}`,
        `${matched.requestType} · ${matched.internName} (${matched.targetDate})`,
        adminReason,
        `Status: ${previousStatus}`,
        `Status: ${decision}`
      );
    },
    [
      adminAttendanceRequests,
      appendAudit,
      currentInternId,
      internProfile.fullName,
      pushInternNotification,
    ]
  );

  const updateAdminReportReview = useCallback(
    (updated: AdminDailyReportReviewItem) => {
      const existing = adminReports.find((r) => r.id === updated.id);
      const previousStatus = existing?.status ?? 'Pending Review';

      setAdminReports((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));

      const matchedReportId =
        updated.reportId ?? (updated.id.startsWith('rev-rep-') ? updated.id.replace(/^rev-/, '') : undefined);

      if (matchedReportId) {
        const nextInternStatus = mapAdminReportStatusToIntern(updated.status);
        setInternDailyReports((prev) =>
          prev.map((rep) =>
            rep.id === matchedReportId
              ? {
                  ...rep,
                  reviewStatus: nextInternStatus,
                  reviewerFeedback: updated.reviewerFeedback,
                }
              : rep
          )
        );

        const nextSubStatus = mapAdminStatusToSubmissionStatus(updated.status);
        setInternSubmissions((prev) =>
          prev.map((sub) => {
            if (sub.sourceReportId !== matchedReportId) return sub;
            const versionLabel = updated.version ?? sub.version;
            return {
              ...sub,
              status: nextSubStatus,
              feedback:
                updated.reviewerFeedback ||
                `Daily report review updated to ${updated.status}.`,
              history: [
                {
                  version: versionLabel,
                  submittedAt: 'Dec 01, 2026 · Reviewer Decision',
                  notes: updated.workCompleted,
                  reviewerStatus: nextSubStatus,
                  reviewerComment:
                    updated.reviewerFeedback || `Marked ${updated.status} by Admin reviewer.`,
                },
                ...sub.history,
              ],
            };
          })
        );
      }

      if (
        updated.internId === currentInternId ||
        (!updated.internId && updated.internName === internProfile.fullName)
      ) {
        pushInternNotification(
          `Daily Report ${updated.status}: ${updated.assignedTask}`,
          updated.reviewerFeedback || `Your ${updated.reportDate} report is now ${updated.status}.`,
          updated.status === 'Needs Revision' ? 'Revision requests' : 'Review feedback',
          'daily-reports'
        );
      }

      appendAudit(
        `Daily Report ${updated.status}`,
        `${updated.internName} (${updated.reportDate})`,
        updated.reviewerFeedback || 'Updated daily report review state.',
        `Status: ${previousStatus}`,
        `Status: ${updated.status}`
      );
    },
    [adminReports, appendAudit, currentInternId, internProfile.fullName, pushInternNotification]
  );

  const publishAdminTaskPack = useCallback(
    (pack: AdminTaskPack) => {
      setAdminTaskPacks((prev) => {
        const exists = prev.some((p) => p.id === pack.id);
        return exists ? prev.map((p) => (p.id === pack.id ? pack : p)) : [pack, ...prev];
      });

      const isPublished = pack.published !== false;
      if (isPublished && isPackAssignedToIntern(pack, internProfile)) {
        setInternWeeklyTasks((prev) => {
          const alreadyHasPack = prev.some((t) => t.packId === pack.id);
          if (alreadyHasPack) return prev;
          return [...buildTasksFromPack(pack), ...prev];
        });

        pushInternNotification(
          `New Task Pack Published: Week ${pack.weekNumber}`,
          pack.title,
          'Task assignments',
          'weekly-tasks'
        );
      }

      appendAudit(
        isPublished ? 'Weekly Task Pack Published' : 'Weekly Task Pack Saved as Draft',
        `Week ${pack.weekNumber}: ${pack.title}`,
        `${isPublished ? 'Published' : 'Saved unpublished draft'} for ${pack.department} (${pack.batch}).`,
        'Draft',
        pack.publishedLabel
      );
    },
    [appendAudit, internProfile, pushInternNotification]
  );

  const updateAdminWeeklySubmission = useCallback(
    (updated: AdminWeeklySubmissionItem) => {
      const existing = adminWeeklySubmissions.find((s) => s.id === updated.id);
      const previousStatus = existing?.status ?? 'Pending Review';

      setAdminWeeklySubmissions((prev) =>
        prev.map((s) => (s.id === updated.id ? updated : s))
      );

      const isTargetIntern =
        updated.internId === currentInternId ||
        (!updated.internId && updated.internName === internProfile.fullName);

      if (isTargetIntern) {
        setInternWeeklyTasks((prev) =>
          prev.map((task) => {
            const matchesPack = updated.packId
              ? task.packId === updated.packId || (!task.packId && task.weekNumber === updated.weekNumber)
              : task.weekNumber === updated.weekNumber;
            if (!matchesPack) return task;

            const row = updated.checklist.find((c) => c.day === task.dayOfWeek);
            if (updated.status === 'Accepted') {
              return {
                ...task,
                internMarkedComplete: true,
                status: 'Completed',
                reviewerStatus: 'Accepted',
              };
            }
            if (updated.status === 'Needs Revision') {
              const isRowApproved = row?.approved ?? false;
              return {
                ...task,
                status: isRowApproved ? 'Completed' : 'In Progress',
                reviewerStatus: isRowApproved ? 'Accepted' : 'Needs Revision',
              };
            }
            if (updated.status === 'Rejected') {
              return {
                ...task,
                status: 'In Progress',
                reviewerStatus: 'Rejected',
              };
            }
            return task;
          })
        );

        const nextSubStatus = mapAdminStatusToSubmissionStatus(updated.status);
        const latestComment =
          updated.feedbackHistory[0]?.comment ??
          `Weekly submission marked ${updated.status}.`;

        setInternSubmissions((prev) => {
          const match = prev.find(
            (s) =>
              s.sourceAdminSubmissionId === updated.id ||
              (updated.packId && s.sourceWeeklyPackId === updated.packId)
          );
          const histEntry = {
            version: updated.version ?? match?.version ?? 'v1.0',
            submittedAt: 'Dec 01, 2026 · Reviewer Decision',
            notes: `Week ${updated.weekNumber} checklist review`,
            reviewerStatus: nextSubStatus,
            reviewerComment: latestComment,
          };
          if (match) {
            return prev.map((s) =>
              s.id === match.id
                ? {
                    ...s,
                    status: nextSubStatus,
                    feedback: latestComment,
                    history:
                      previousStatus !== updated.status
                        ? [histEntry, ...s.history]
                        : s.history,
                  }
                : s
            );
          }
          const created: SubmissionItem = {
            id: `sub-from-${updated.id}`,
            internId: currentInternId,
            sourceWeeklyPackId: updated.packId,
            sourceAdminSubmissionId: updated.id,
            title: `Week ${updated.weekNumber} Weekly Deliverable Package`,
            submissionType: 'Weekly Deliverable',
            category: 'Weekly Task Pack',
            submittedAt: 'Dec 01, 2026',
            weekNumber: updated.weekNumber,
            version: updated.version ?? 'v1.0',
            status: nextSubStatus,
            score: updated.status === 'Accepted' ? 95 : null,
            reviewer: updated.feedbackHistory[0]?.reviewer ?? 'Elena Rostova (Admin)',
            feedback: latestComment,
            githubUrl: updated.githubUrl,
            liveUrl: updated.liveUrl,
            fridayVideoUrl: updated.fridayVideoUrl,
            linkedInProofUrl: updated.linkedInProofUrl,
            history: [histEntry],
          };
          return [created, ...prev];
        });

        pushInternNotification(
          `Week ${updated.weekNumber} Submission ${updated.status}`,
          latestComment,
          updated.status === 'Accepted'
            ? 'Weekly approvals'
            : updated.status === 'Needs Revision'
              ? 'Revision requests'
              : 'Review feedback',
          'submissions'
        );
      }

      appendAudit(
        `Weekly Submission ${updated.status}`,
        `${updated.internName} · Week ${updated.weekNumber}`,
        updated.feedbackHistory[0]?.comment ?? 'Updated weekly submission status.',
        `Status: ${previousStatus}`,
        `Status: ${updated.status}`
      );
    },
    [
      adminWeeklySubmissions,
      appendAudit,
      currentInternId,
      internProfile.fullName,
      pushInternNotification,
    ]
  );

  const decideAdminTrial = useCallback(
    (trialId: string, decision: 'Approved' | 'Not Approved', comment: string) => {
      const targetTrial = adminTrials.find((t) => t.id === trialId);
      if (!targetTrial) return;

      const previousEvaluationStatus = targetTrial.evaluationStatus;
      const targetInternId = targetTrial.internId;
      const targetInternName = targetTrial.internName;

      setAdminTrials((prev) =>
        prev.map((t) =>
          t.id === trialId
            ? { ...t, evaluationStatus: decision, reviewerComments: comment }
            : t
        )
      );

      setAdminInterns((prev) =>
        prev.map((int) =>
          int.id === targetInternId
            ? {
                ...int,
                trialStatus: decision,
                internshipStatus: decision === 'Approved' ? 'Active' : 'In Trial',
              }
            : int
        )
      );

      const internRecord = adminInterns.find((i) => i.id === targetInternId);

      setAdminDocuments((prev) => {
        const hasOffer = prev.some(
          (doc) => doc.internId === targetInternId && doc.documentType === 'Offer Letter'
        );
        if (hasOffer) {
          return prev.map((doc) =>
            doc.internId === targetInternId && doc.documentType === 'Offer Letter'
              ? {
                  ...doc,
                  trialApproved: decision === 'Approved',
                  verificationCode:
                    decision === 'Approved' && doc.verificationCode === 'Pending Trial Approval'
                      ? `VRL-OFR-2026-${targetInternId.slice(-3)}`
                      : decision === 'Not Approved' && doc.status !== 'Issued'
                        ? 'Pending Trial Approval'
                        : doc.verificationCode,
                }
              : doc
          );
        }
        if (decision === 'Approved') {
          const newOfferDoc: AdminDocumentRecord = {
            id: `adoc-offer-${targetInternId}`,
            internId: targetInternId,
            internName: targetInternName,
            department: internRecord?.department ?? targetTrial.department,
            batch: internRecord?.batch ?? targetTrial.batch,
            documentType: 'Offer Letter',
            issueDate: '—',
            status: 'Pending Issue',
            trialApproved: true,
            verificationCode: `VRL-OFR-2026-${targetInternId.slice(-3)}`,
            verificationStatus: 'Not Applicable',
            history: [
              {
                timestamp: '2026-12-01',
                actor: 'Elena Rostova (Admin)',
                status: 'Pending Issue',
                note: 'Offer letter unlocked upon Trial approval.',
              },
            ],
          };
          return [newOfferDoc, ...prev];
        }
        return prev;
      });

      if (targetInternId === currentInternId) {
        setInternDocuments((prev) =>
          prev.map((doc) => {
            if (doc.id !== 'doc-offer') return doc;
            if (doc.issuanceStatus === 'Issued') return doc;
            return {
              ...doc,
              issuanceStatus: decision === 'Approved' ? 'Pending Issue' : 'Not Yet Issued',
              availabilityNote:
                decision === 'Approved'
                  ? 'Trial approved! Offer letter is unlocked and pending Admin issuance.'
                  : 'Offer letter locked until Trial evaluation is approved.',
            };
          })
        );
      }

      appendAudit(
        `Trial ${decision}`,
        `Intern: ${targetInternName} (${targetInternId})`,
        comment,
        `Trial: ${previousEvaluationStatus}`,
        `Trial: ${decision}`
      );
    },
    [adminInterns, adminTrials, appendAudit, currentInternId]
  );

  const updateAdminDocument = useCallback(
    (updated: AdminDocumentRecord) => {
      const existing = adminDocuments.find((d) => d.id === updated.id);
      const previousStatus = existing?.status ?? 'Pending Issue';

      const historyEntry = {
        timestamp: updated.issueDate !== '—' ? updated.issueDate : '2026-12-01',
        actor: 'Elena Rostova (Admin)',
        status: updated.status,
        note:
          updated.status === 'Issued'
            ? `Document issued (${updated.verificationCode}).`
            : updated.status === 'Revoked'
              ? `Document revoked; verification ${updated.verificationStatus}.`
              : `Verification state: ${updated.verificationStatus}.`,
      };

      const updatedWithHistory: AdminDocumentRecord = {
        ...updated,
        history: [historyEntry, ...(existing?.history ?? updated.history ?? [])],
      };

      setAdminDocuments((prev) =>
        prev.map((d) => (d.id === updated.id ? updatedWithHistory : d))
      );

      if (updated.internId === currentInternId) {
        const nextIssuance = mapAdminDocStatusToIntern(updatedWithHistory);
        const formattedDate =
          updated.issueDate !== '—'
            ? formatDisplayDate(updated.issueDate)
            : updated.documentType === 'Internship Certificate'
              ? 'Pending completion'
              : 'Pending issuance';

        setInternDocuments((prev) =>
          prev.map((doc) => {
            const matchesOffer =
              updated.documentType === 'Offer Letter' &&
              (doc.id === 'doc-offer' || doc.adminDocumentId === updated.id);
            const matchesCert =
              updated.documentType === 'Internship Certificate' &&
              (doc.id === 'doc-cert' || doc.adminDocumentId === updated.id);

            if (!matchesOffer && !matchesCert) return doc;

            return {
              ...doc,
              adminDocumentId: updated.id,
              issuanceStatus: nextIssuance,
              updatedAt: formattedDate,
              fileSize:
                nextIssuance === 'Issued'
                  ? doc.id === 'doc-cert'
                    ? '920 KB'
                    : '610 KB'
                  : '—',
              acknowledgement:
                nextIssuance === 'Issued'
                  ? doc.acknowledgement === 'Pending Completion'
                    ? 'Action Required'
                    : doc.acknowledgement
                  : doc.id === 'doc-cert'
                    ? 'Pending Completion'
                    : doc.acknowledgement,
              verificationCode: updated.verificationCode,
              verificationStatus: updated.verificationStatus,
              availabilityNote:
                nextIssuance === 'Issued'
                  ? `Issued on ${formattedDate} (${updated.verificationCode}).`
                  : nextIssuance === 'Revoked'
                    ? `Document revoked by Admin on 2026-12-01 (Verification: ${updated.verificationStatus}).`
                    : updated.documentType === 'Offer Letter' && !updated.trialApproved
                      ? 'Offer letter locked until Trial evaluation is approved.'
                      : `Document status: ${updated.status} (pending Admin issuance).`,
              history: updatedWithHistory.history,
            };
          })
        );

        pushInternNotification(
          `Document ${updated.status}: ${updated.documentType}`,
          `Reference ${updated.verificationCode} updated in Documents center.`,
          'Document availability',
          'documents'
        );
      }

      appendAudit(
        `Document ${updated.status}`,
        `${updated.documentType} · ${updated.internName}`,
        `Ref ${updated.verificationCode} (${updated.verificationStatus}).`,
        `Status: ${previousStatus}`,
        `Status: ${updated.status}`
      );
    },
    [adminDocuments, appendAudit, currentInternId, pushInternNotification]
  );

  const saveAdminAnnouncement = useCallback(
    (item: AdminAnnouncementRecord) => {
      const exists = adminAnnouncements.some((a) => a.id === item.id);
      setAdminAnnouncements((prev) =>
        exists ? prev.map((a) => (a.id === item.id ? item : a)) : [item, ...prev]
      );
      appendAudit(
        exists ? 'Announcement Updated' : 'Announcement Published',
        item.title,
        `Targeted to ${item.audienceType}: ${item.audienceTarget}.`,
        exists ? 'Published' : 'Draft',
        `Publish ${item.publishDate}`
      );
    },
    [adminAnnouncements, appendAudit]
  );

  const deleteAdminAnnouncement = useCallback(
    (id: string) => {
      const removed = adminAnnouncements.find((a) => a.id === id);
      setAdminAnnouncements((prev) => prev.filter((a) => a.id !== id));
      if (removed) {
        appendAudit(
          'Announcement Removed',
          removed.title,
          `Removed announcement from cohort feed.`,
          'Published',
          'Removed'
        );
      }
    },
    [adminAnnouncements, appendAudit]
  );

  const saveAdminResource = useCallback(
    (item: AdminLearningResourceRecord) => {
      const exists = adminResources.some((r) => r.id === item.id);
      setAdminResources((prev) =>
        exists ? prev.map((r) => (r.id === item.id ? item : r)) : [item, ...prev]
      );
      appendAudit(
        exists ? 'Learning Resource Updated' : 'Learning Resource Created',
        item.title,
        `Scoped to ${item.department} (${item.category}).`,
        exists ? 'Catalog Item' : 'None',
        `Updated ${item.updatedAt}`
      );
    },
    [adminResources, appendAudit]
  );

  const deleteAdminResource = useCallback(
    (id: string) => {
      const removed = adminResources.find((r) => r.id === id);
      setAdminResources((prev) => prev.filter((r) => r.id !== id));
      if (removed) {
        appendAudit(
          'Learning Resource Removed',
          removed.title,
          `Removed learning resource from Admin and Intern catalogs.`,
          'Published',
          'Removed'
        );
      }
    },
    [adminResources, appendAudit]
  );

  const updateAdminSettings = useCallback(
    (patch: Partial<AdminSettingsState>) => {
      setAdminSettings((prev) => ({ ...prev, ...patch }));
      appendAudit(
        'Admin Settings Updated',
        'Portal Configuration',
        `Updated configuration fields in local demo state.`,
        'Previous Config',
        'Updated Config'
      );
    },
    [appendAudit]
  );

  const resetAllDemoWorkspace = useCallback(() => {
    resetAllDemoStorage();
    setInternProfile(SAMPLE_INTERN_PROFILE);
    setNotifications(SAMPLE_NOTIFICATIONS);
    setActivities(SAMPLE_RECENT_ACTIVITIES);
    setAttendanceSession({
      clockState: 'idle',
      workMode: 'On-Site',
      clockInEpochMs: null,
      clockInLabel: null,
      clockOutLabel: null,
      lastDurationSeconds: 0,
    });
    setLeaveRequests([
      {
        id: 'lv-1',
        startDate: '2026-11-20',
        endDate: '2026-11-20',
        leaveType: 'Academic Exam',
        reason: 'University Systems Architecture midterm examination.',
        submittedLabel: 'Sample Record · Approved',
        status: 'Approved',
      },
    ]);
    setCorrectionRequests([]);
    setInternDailyReports(SAMPLE_DAILY_REPORTS);
    setInternWeeklyTasks(SAMPLE_WEEKLY_TASKS);
    setFridayDemoPackage({
      githubUrl: 'https://github.com/example-intern/vireleo-sample',
      liveUrl: 'https://preview-sample.vireleo.example/week6-demo',
      videoUrl: '',
      prepared: false,
    });
    setInternSubmissions(SAMPLE_SUBMISSIONS);
    setInternDocuments(SAMPLE_DOCUMENTS);
    setResourceProgressById(DEFAULT_RESOURCE_PROGRESS);
    setAdminInterns(SAMPLE_ADMIN_INTERNS);
    setAdminAttendanceRequests(SAMPLE_ADMIN_ATTENDANCE_REQUESTS);
    setAdminReports(SAMPLE_ADMIN_REPORT_REVIEWS);
    setAdminTaskPacks(SAMPLE_ADMIN_TASK_PACKS);
    setAdminWeeklySubmissions(SAMPLE_ADMIN_WEEKLY_SUBMISSIONS);
    setAdminTrials(SAMPLE_ADMIN_TRIALS);
    setAdminDocuments(SAMPLE_ADMIN_DOCUMENTS);
    setAdminAnnouncements(SAMPLE_ADMIN_ANNOUNCEMENTS);
    setAdminResources(SAMPLE_ADMIN_RESOURCES);
    setAuditLogs(SAMPLE_AUDIT_LOGS);
    setAdminSettings(DEFAULT_ADMIN_SETTINGS);
    showToast('info', 'All demo data and local browser storage have been reset to defaults.');
  }, [showToast]);

  const value: PortalStateContextValue = {
    showToast,
    requestConfirm,
    internProfile,
    isAccountDeactivated,
    updateInternProfile,
    resetInternProfile,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    activities,
    attendanceSession,
    clockIn,
    clockOut,
    setAttendanceWorkMode,
    leaveRequests,
    submitLeaveRequest,
    correctionRequests,
    submitCorrectionRequest,
    internDailyReports,
    saveInternDailyReport,
    internAssignedTaskPacks,
    internWeeklyTasks,
    toggleInternTaskComplete,
    updateInternTaskLinks,
    fridayDemoPackage,
    saveFridayDemoPackage,
    submitWeeklyPack,
    internSubmissions,
    resubmitInternSubmission,
    internDocuments,
    acknowledgeInternDocument,
    internAnnouncements,
    internLearningResources,
    toggleResourceProgress,
    adminInterns,
    addAdminIntern,
    updateAdminIntern,
    adminAttendanceRequests,
    decideAttendanceRequest,
    adminReports,
    updateAdminReportReview,
    adminTaskPacks,
    publishAdminTaskPack,
    adminWeeklySubmissions,
    updateAdminWeeklySubmission,
    adminTrials,
    decideAdminTrial,
    adminDocuments,
    updateAdminDocument,
    adminAnnouncements,
    saveAdminAnnouncement,
    deleteAdminAnnouncement,
    adminResources,
    saveAdminResource,
    deleteAdminResource,
    auditLogs,
    adminSettings,
    updateAdminSettings,
    resetAllDemoWorkspace,
  };

  return (
    <PortalStateContext.Provider value={value}>
      {children}
      <ToastBanner toasts={toasts} onDismiss={dismissToast} />
      <ConfirmDialog
        open={confirmState !== null}
        title={confirmState?.title ?? ''}
        description={confirmState?.description ?? ''}
        confirmLabel={confirmState?.confirmLabel ?? 'Confirm'}
        cancelLabel={confirmState?.cancelLabel}
        tone={confirmState?.tone ?? 'danger'}
        onCancel={() => setConfirmState(null)}
        onConfirm={() => {
          const action = confirmState?.onConfirm;
          setConfirmState(null);
          if (action) action();
        }}
      />
    </PortalStateContext.Provider>
  );
};

export function usePortalState(): PortalStateContextValue {
  const ctx = useContext(PortalStateContext);
  if (!ctx) {
    throw new Error('usePortalState must be used inside PortalStateProvider');
  }
  return ctx;
}
