import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { ToastBanner, ToastMessage } from '../components/common/ToastBanner';
import {
  SAMPLE_ADMIN_ANNOUNCEMENTS,
  SAMPLE_ADMIN_DOCUMENTS,
  SAMPLE_ADMIN_INTERNS,
  SAMPLE_ADMIN_REPORT_REVIEWS,
  SAMPLE_ADMIN_RESOURCES,
  SAMPLE_ADMIN_TASK_PACKS,
  SAMPLE_ADMIN_TRIALS,
  SAMPLE_ADMIN_WEEKLY_SUBMISSIONS,
  SAMPLE_AUDIT_LOGS,
  SAMPLE_ADMIN_ATTENDANCE_REQUESTS,
} from '../data/sampleAdminData';
import {
  SAMPLE_ANNOUNCEMENTS,
  SAMPLE_DAILY_REPORTS,
  SAMPLE_DOCUMENTS,
  SAMPLE_INTERN_PROFILE,
  SAMPLE_LEARNING_RESOURCES,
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

export interface ConfirmRequestOptions {
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  tone?: 'danger' | 'primary';
  onConfirm: () => void;
}

interface PortalStateContextValue {
  // UI Feedback
  showToast: (type: ToastMessage['type'], message: string) => void;
  requestConfirm: (options: ConfirmRequestOptions) => void;

  // Intern Portal State
  internProfile: InternProfile;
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

  internWeeklyTasks: WeeklyTaskItem[];
  toggleInternTaskComplete: (taskId: string) => void;
  updateInternTaskLinks: (taskId: string, githubUrl: string, liveUrl: string, videoUrl: string) => void;
  fridayDemoPackage: FridayDemoPackageState;
  saveFridayDemoPackage: (pkg: FridayDemoPackageState) => void;

  internSubmissions: SubmissionItem[];
  resubmitInternSubmission: (
    submissionId: string,
    githubUrl: string,
    liveUrl: string,
    notes: string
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

function incrementVersion(version: string): string {
  const match = version.match(/^v(\d+)\.(\d+)$/i);
  if (!match) return 'v1.1';
  return `v${Number(match[1])}.${Number(match[2]) + 1}`;
}

export const PortalStateProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Toasts & Confirmation Modal
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [confirmState, setConfirmState] = useState<ConfirmRequestOptions | null>(null);

  // Intern Portal State
  const [internProfile, setInternProfile] = useState<InternProfile>(() =>
    internsService.getInternProfile()
  );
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
  const [internWeeklyTasks, setInternWeeklyTasks] = useState<WeeklyTaskItem[]>(() =>
    weeklyTasksService.getInternTasks()
  );
  const [fridayDemoPackage, setFridayDemoPackage] = useState<FridayDemoPackageState>(() =>
    weeklyTasksService.getFridayDemoPackage()
  );
  const [internSubmissions, setInternSubmissions] = useState<SubmissionItem[]>(() =>
    submissionsService.getInternSubmissions()
  );
  const [internDocuments, setInternDocuments] = useState<PortalDocumentItem[]>(() =>
    documentsService.getInternDocuments()
  );
  const [internResourcesState, setInternResourcesState] = useState<LearningResourceItem[]>(() =>
    notificationsService.getInternResources()
  );

  // Admin Portal State
  const [adminInterns, setAdminInterns] = useState<AdminInternRecord[]>(() =>
    internsService.getAdminInterns()
  );
  const [adminAttendanceRequests, setAdminAttendanceRequests] = useState<
    AdminAttendanceRequest[]
  >(() => attendanceService.getAdminRequests());
  const [adminReports, setAdminReports] = useState<AdminDailyReportReviewItem[]>(() =>
    dailyReportsService.getAdminReportReviews()
  );
  const [adminTaskPacks, setAdminTaskPacks] = useState<AdminTaskPack[]>(() =>
    weeklyTasksService.getAdminTaskPacks()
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
    notificationsService.saveInternResources(internResourcesState);
  }, [internResourcesState]);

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
        id: `act-${Date.now()}`,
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
        id: `notif-${Date.now()}`,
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

  // Intern Handlers
  const updateInternProfile = useCallback(
    (patch: Partial<InternProfile>) => {
      setInternProfile((prev) => ({ ...prev, ...patch }));
      appendActivity(
        'Personal profile details updated',
        'Updated permitted contact or portfolio links in local demo',
        'Task',
        'profile'
      );
    },
    [appendActivity]
  );

  const resetInternProfile = useCallback(() => {
    setInternProfile(SAMPLE_INTERN_PROFILE);
  }, []);

  const markNotificationRead = useCallback((id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const setAttendanceWorkMode = useCallback((mode: 'On-Site' | 'Remote') => {
    setAttendanceSession((prev) => ({ ...prev, workMode: mode }));
  }, []);

  const clockIn = useCallback(
    (mode: 'On-Site' | 'Remote') => {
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
    [appendActivity]
  );

  const clockOut = useCallback(() => {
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
  }, [appendActivity]);

  const submitLeaveRequest = useCallback(
    (req: Omit<LeaveRequestDemo, 'id' | 'submittedLabel' | 'status'>) => {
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
    [appendActivity, internProfile.batchCode, internProfile.department, internProfile.fullName]
  );

  const submitCorrectionRequest = useCallback(
    (req: Omit<AttendanceCorrectionDemo, 'id' | 'submittedLabel' | 'status'>) => {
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
    [appendActivity, internProfile.batchCode, internProfile.department, internProfile.fullName]
  );

  const saveInternDailyReport = useCallback(
    (report: DailyReportItem, isEdit = false) => {
      setInternDailyReports((prev) => {
        const exists = prev.some((r) => r.id === report.id);
        return exists ? prev.map((r) => (r.id === report.id ? report : r)) : [report, ...prev];
      });

      if (report.reviewStatus === 'Submitted' || report.reviewStatus === 'In Review') {
        setAdminReports((prev) => {
          const mapped: AdminDailyReportReviewItem = {
            id: `rev-${report.id}`,
            internName: internProfile.fullName,
            department: internProfile.department as AdminDepartment,
            batch: internProfile.batchCode,
            reportDate: report.date,
            assignedTask: report.assignedTask,
            workCompleted: report.summary,
            skillsLearned: report.skillsLearned,
            blockers: report.blockers,
            githubUrl: report.githubUrl,
            liveUrl: report.liveUrl,
            evidenceSummary: report.evidenceNote,
            previousVersions: [],
            status: 'Pending Review',
            reviewerFeedback: '',
          };
          const exists = prev.some((r) => r.id === mapped.id);
          return exists ? prev.map((r) => (r.id === mapped.id ? mapped : r)) : [mapped, ...prev];
        });

        appendActivity(
          isEdit ? `Daily Report updated & submitted` : `Daily Report submitted`,
          `${report.assignedTask} (${report.date})`,
          'Report',
          'daily-reports'
        );
      } else {
        appendActivity(
          `Daily Report saved as Draft`,
          `${report.assignedTask} (${report.date})`,
          'Report',
          'daily-reports'
        );
      }
    },
    [appendActivity, internProfile.batchCode, internProfile.department, internProfile.fullName]
  );

  const toggleInternTaskComplete = useCallback((taskId: string) => {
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
  }, []);

  const updateInternTaskLinks = useCallback(
    (taskId: string, githubUrl: string, liveUrl: string, videoUrl: string) => {
      setInternWeeklyTasks((prev) =>
        prev.map((task) =>
          task.id === taskId ? { ...task, githubUrl, liveUrl, videoUrl } : task
        )
      );
    },
    []
  );

  const saveFridayDemoPackage = useCallback(
    (pkg: FridayDemoPackageState) => {
      setFridayDemoPackage(pkg);
      setInternWeeklyTasks((prev) =>
        prev.map((task) =>
          task.id === 'tsk-605'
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
    [appendActivity]
  );

  const resubmitInternSubmission = useCallback(
    (submissionId: string, githubUrl: string, liveUrl: string, notes: string) => {
      let targetTitle = '';
      let targetVersion = '';
      setInternSubmissions((prev) =>
        prev.map((item) => {
          if (item.id !== submissionId) return item;
          const nextVersion = incrementVersion(item.version);
          targetTitle = item.title;
          targetVersion = nextVersion;
          return {
            ...item,
            version: nextVersion,
            submittedAt: 'Dec 01, 2026',
            status: 'Under Review',
            githubUrl: githubUrl || item.githubUrl,
            liveUrl: liveUrl || item.liveUrl,
            feedback: 'Resubmitted in local frontend demo preview. Awaiting reviewer check.',
            history: [
              {
                version: nextVersion,
                submittedAt: 'Dec 01, 2026 · Demo Update',
                notes,
                reviewerStatus: 'Under Review',
                reviewerComment: 'Queued for updated evaluation (Demo Preview).',
              },
              ...item.history,
            ],
          };
        })
      );
      if (targetTitle) {
        appendActivity(
          `Resubmitted ${targetTitle} (${targetVersion})`,
          'Updated deliverable URLs and revision summary notes',
          'Review',
          'submissions'
        );
      }
    },
    [appendActivity]
  );

  const acknowledgeInternDocument = useCallback((docId: string) => {
    setInternDocuments((prev) =>
      prev.map((doc) =>
        doc.id === docId && doc.acknowledgement === 'Action Required'
          ? { ...doc, acknowledgement: 'Acknowledged' }
          : doc
      )
    );
  }, []);

  const toggleResourceProgress = useCallback((resourceId: string) => {
    setInternResourcesState((prev) => {
      const exists = prev.some((r) => r.id === resourceId);
      if (!exists) return prev;
      return prev.map((r) =>
        r.id === resourceId
          ? { ...r, progressPercent: r.progressPercent === 100 ? 0 : 100 }
          : r
      );
    });
  }, []);

  // Derived Intern Announcements & Learning Resources synced with Admin portal
  const internAnnouncements = useMemo<AnnouncementItem[]>(() => {
    const adminMapped: AnnouncementItem[] = adminAnnouncements.map((a) => ({
      id: a.id,
      title: a.title,
      author: a.author,
      authorRole: `${a.audienceType} · ${a.audienceTarget}`,
      publishedAt: a.publishDate,
      priority: a.audienceType === 'All Interns' ? 'Important' : 'Cohort Update',
      excerpt: a.message.slice(0, 140) + (a.message.length > 140 ? '…' : ''),
      fullMessage: a.message,
    }));
    const existingTitles = new Set(adminMapped.map((a) => a.title.toLowerCase()));
    const baseRemaining = SAMPLE_ANNOUNCEMENTS.filter(
      (b) => !existingTitles.has(b.title.toLowerCase())
    );
    return [...adminMapped, ...baseRemaining];
  }, [adminAnnouncements]);

  const internLearningResources = useMemo<LearningResourceItem[]>(() => {
    const existingTitles = new Set(
      internResourcesState.map((r) => r.title.toLowerCase())
    );
    const adminExtras: LearningResourceItem[] = adminResources
      .filter((ar) => !existingTitles.has(ar.title.toLowerCase()))
      .map((ar) => ({
        id: ar.id,
        title: ar.title,
        category: ar.category,
        track:
          ar.department === 'Frontend Engineering'
            ? 'Frontend Architecture'
            : 'Engineering Process',
        format: 'Reference Docs',
        duration: '15 min read',
        progressPercent: 0,
        summary: ar.summary,
        guideHighlights: [
          `Department scope: ${ar.department}`,
          `Reference link: ${ar.url}`,
        ],
        referencePath: ar.url,
      }));
    return [...adminExtras, ...internResourcesState];
  }, [adminResources, internResourcesState]);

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
      let prevStatus = 'Previous Assignment';
      setAdminInterns((prev) =>
        prev.map((item) => {
          if (item.id === updated.id) {
            prevStatus = `${item.department} · ${item.accountStatus}`;
            return updated;
          }
          return item;
        })
      );
      appendAudit(
        'Intern Record Updated',
        `Intern: ${updated.name}`,
        `Updated assignment or account status in directory.`,
        prevStatus,
        `${updated.department} · ${updated.accountStatus}`
      );
    },
    [appendAudit]
  );

  const decideAttendanceRequest = useCallback(
    (requestId: string, decision: 'Approved' | 'Rejected', adminReason: string) => {
      let matched: AdminAttendanceRequest | null = null;
      setAdminAttendanceRequests((prev) =>
        prev.map((req) => {
          if (req.id === requestId) {
            matched = req;
            return { ...req, status: decision, adminReason };
          }
          return req;
        })
      );

      if (matched) {
        const req = matched as AdminAttendanceRequest;
        appendAudit(
          `${req.requestType} Request ${decision}`,
          `${req.requestType} · ${req.internName} (${req.targetDate})`,
          adminReason,
          'Status: Pending',
          `Status: ${decision}`
        );

        if (req.internName === internProfile.fullName) {
          pushInternNotification(
            `${req.requestType} Request ${decision} (${req.targetDate})`,
            adminReason,
            'Announcements',
            'attendance'
          );
        }
      }
    },
    [appendAudit, internProfile.fullName, pushInternNotification]
  );

  const updateAdminReportReview = useCallback(
    (updated: AdminDailyReportReviewItem) => {
      setAdminReports((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));

      // Sync back to Intern Daily Reports if matching
      if (updated.id.startsWith('rev-rep-')) {
        const internReportId = updated.id.replace(/^rev-/, '');
        setInternDailyReports((prev) =>
          prev.map((rep) =>
            rep.id === internReportId
              ? {
                  ...rep,
                  reviewStatus: updated.status === 'Pending Review' ? 'In Review' : updated.status,
                  reviewerFeedback: updated.reviewerFeedback,
                }
              : rep
          )
        );
      }

      if (updated.internName === internProfile.fullName) {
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
        'Status: Pending Review',
        `Status: ${updated.status}`
      );
    },
    [appendAudit, internProfile.fullName, pushInternNotification]
  );

  const publishAdminTaskPack = useCallback(
    (pack: AdminTaskPack) => {
      setAdminTaskPacks((prev) => [pack, ...prev]);
      appendAudit(
        'Task Pack Published',
        `Week ${pack.weekNumber}: ${pack.title}`,
        `Published to ${pack.department} (${pack.batch}).`,
        'Draft',
        pack.publishedLabel
      );
      pushInternNotification(
        `New Task Pack Published: Week ${pack.weekNumber}`,
        pack.title,
        'Task assignments',
        'weekly-tasks'
      );
    },
    [appendAudit, pushInternNotification]
  );

  const updateAdminWeeklySubmission = useCallback(
    (updated: AdminWeeklySubmissionItem) => {
      setAdminWeeklySubmissions((prev) =>
        prev.map((s) => (s.id === updated.id ? updated : s))
      );
      appendAudit(
        `Weekly Submission ${updated.status}`,
        `${updated.internName} · Week ${updated.weekNumber}`,
        updated.feedbackHistory[0]?.comment ?? 'Updated weekly submission status.',
        'Previous Review State',
        `Status: ${updated.status}`
      );
    },
    [appendAudit]
  );

  const decideAdminTrial = useCallback(
    (trialId: string, decision: 'Approved' | 'Not Approved', comment: string) => {
      let targetInternId = '';
      let targetInternName = '';
      setAdminTrials((prev) =>
        prev.map((t) => {
          if (t.id !== trialId) return t;
          targetInternId = t.internId;
          targetInternName = t.internName;
          return {
            ...t,
            evaluationStatus: decision,
            reviewerComments: comment,
          };
        })
      );

      if (targetInternId) {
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
        setAdminDocuments((prev) =>
          prev.map((doc) =>
            doc.internId === targetInternId && doc.documentType === 'Offer Letter'
              ? { ...doc, trialApproved: decision === 'Approved' }
              : doc
          )
        );
        appendAudit(
          `Trial ${decision}`,
          `Intern: ${targetInternName}`,
          comment,
          'Trial: Awaiting Decision',
          `Trial: ${decision}`
        );
      }
    },
    [appendAudit]
  );

  const updateAdminDocument = useCallback(
    (updated: AdminDocumentRecord) => {
      setAdminDocuments((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));

      if (updated.internName === internProfile.fullName) {
        setInternDocuments((prev) =>
          prev.map((doc) => {
            if (updated.documentType === 'Offer Letter' && doc.id === 'doc-offer') {
              return {
                ...doc,
                issuanceStatus: updated.status === 'Issued' ? 'Issued' : 'Not Yet Issued',
                updatedAt: updated.issueDate,
                availabilityNote:
                  updated.status === 'Issued'
                    ? `Issued on ${updated.issueDate} (${updated.verificationCode}).`
                    : `Document ${updated.status.toLowerCase()} by Admin.`,
              };
            }
            return doc;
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
        'Previous State',
        `Status: ${updated.status}`
      );
    },
    [appendAudit, internProfile.fullName, pushInternNotification]
  );

  const saveAdminAnnouncement = useCallback(
    (item: AdminAnnouncementRecord) => {
      setAdminAnnouncements((prev) => {
        const exists = prev.some((a) => a.id === item.id);
        return exists ? prev.map((a) => (a.id === item.id ? item : a)) : [item, ...prev];
      });
      appendAudit(
        'Announcement Saved',
        item.title,
        `Targeted to ${item.audienceType}: ${item.audienceTarget}.`,
        'Announcement Queue',
        `Publish ${item.publishDate}`
      );
    },
    [appendAudit]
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

  const saveAdminResource = useCallback((item: AdminLearningResourceRecord) => {
    setAdminResources((prev) => {
      const exists = prev.some((r) => r.id === item.id);
      return exists ? prev.map((r) => (r.id === item.id ? item : r)) : [item, ...prev];
    });
  }, []);

  const deleteAdminResource = useCallback((id: string) => {
    setAdminResources((prev) => prev.filter((r) => r.id !== id));
  }, []);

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
        status: 'Demo Pending Review',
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
    setInternResourcesState(SAMPLE_LEARNING_RESOURCES);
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
    showToast('info', 'All Phase 4 demo data and local browser storage have been reset to defaults.');
  }, [showToast]);

  const value: PortalStateContextValue = {
    showToast,
    requestConfirm,
    internProfile,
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
    internWeeklyTasks,
    toggleInternTaskComplete,
    updateInternTaskLinks,
    fridayDemoPackage,
    saveFridayDemoPackage,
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
