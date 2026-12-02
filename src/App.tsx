/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { AdminAnnouncementsView } from './components/admin/AdminAnnouncementsView';
import { AdminDashboardView } from './components/admin/AdminDashboardView';
import { AdminResourcesView } from './components/admin/AdminResourcesView';
import { AdminSettingsView } from './components/admin/AdminSettingsView';
import { AttendanceManagementView } from './components/admin/AttendanceManagementView';
import { AuditLogsView } from './components/admin/AuditLogsView';
import { DailyReportReviewsView } from './components/admin/DailyReportReviewsView';
import { DocumentsManagementView } from './components/admin/DocumentsManagementView';
import { InternManagementView } from './components/admin/InternManagementView';
import { PerformanceAnalyticsView } from './components/admin/PerformanceAnalyticsView';
import { TrialManagementView } from './components/admin/TrialManagementView';
import { WeeklySubmissionReviewsView } from './components/admin/WeeklySubmissionReviewsView';
import { WeeklyTaskBuilderView } from './components/admin/WeeklyTaskBuilderView';
import { DashboardView } from './components/dashboard/DashboardView';
import { ADMIN_NAV_ITEMS } from './components/layout/adminNavigationConfig';
import { PORTAL_NAV_ITEMS } from './components/layout/navigationConfig';
import { PortalLayout } from './components/layout/PortalLayout';
import { AttendanceView } from './components/views/AttendanceView';
import { DailyReportsView } from './components/views/DailyReportsView';
import { DocumentsView } from './components/views/DocumentsView';
import { LearningResourcesView } from './components/views/LearningResourcesView';
import { NotificationsView } from './components/views/NotificationsView';
import { PerformanceView } from './components/views/PerformanceView';
import { ProfileView } from './components/views/ProfileView';
import { SettingsView } from './components/views/SettingsView';
import { SubmissionsView } from './components/views/SubmissionsView';
import { WeeklyTasksView } from './components/views/WeeklyTasksView';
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
} from './data/sampleAdminData';
import { SAMPLE_INTERN_PROFILE, SAMPLE_NOTIFICATIONS } from './data/samplePortalData';
import {
  AdminAnnouncementRecord,
  AdminDailyReportReviewItem,
  AdminDocumentRecord,
  AdminInternRecord,
  AdminLearningResourceRecord,
  AdminSectionId,
  AdminTaskPack,
  AdminTrialRecord,
  AdminWeeklySubmissionItem,
  AuditLogEntry,
  WorkspaceMode,
} from './types/admin';
import { InternProfile, PortalNotificationItem, PortalSectionId } from './types/portal';

const VALID_INTERN_IDS = new Set<PortalSectionId>(
  PORTAL_NAV_ITEMS.map((item) => item.id)
);

const VALID_ADMIN_IDS = new Set<AdminSectionId>(
  ADMIN_NAV_ITEMS.map((item) => item.id)
);

const ADMIN_HASH_TO_ID: Record<string, AdminSectionId> = {
  'admin/dashboard': 'admin-dashboard',
  'admin/interns': 'admin-interns',
  'admin/attendance': 'admin-attendance',
  'admin/daily-reports': 'admin-daily-reports',
  'admin/task-builder': 'admin-task-builder',
  'admin/weekly-submissions': 'admin-weekly-submissions',
  'admin/trials': 'admin-trials',
  'admin/documents': 'admin-documents',
  'admin/performance': 'admin-performance',
  'admin/announcements': 'admin-announcements',
  'admin/learning-resources': 'admin-learning-resources',
  'admin/audit-logs': 'admin-audit-logs',
  'admin/settings': 'admin-settings',
};

const ADMIN_ID_TO_HASH: Record<AdminSectionId, string> = Object.entries(
  ADMIN_HASH_TO_ID
).reduce((acc, [hashPath, id]) => {
  acc[id] = hashPath;
  return acc;
}, {} as Record<AdminSectionId, string>);

function parseLocationRoute(): {
  mode: WorkspaceMode;
  internSection: PortalSectionId;
  adminSection: AdminSectionId;
} {
  if (typeof window === 'undefined') {
    return { mode: 'intern', internSection: 'dashboard', adminSection: 'admin-dashboard' };
  }
  const raw = window.location.hash.replace(/^#\/?/, '');
  if (raw.startsWith('admin')) {
    const mapped = ADMIN_HASH_TO_ID[raw];
    return {
      mode: 'admin',
      internSection: 'dashboard',
      adminSection: mapped && VALID_ADMIN_IDS.has(mapped) ? mapped : 'admin-dashboard',
    };
  }
  const internId = raw as PortalSectionId;
  return {
    mode: 'intern',
    internSection: VALID_INTERN_IDS.has(internId) ? internId : 'dashboard',
    adminSection: 'admin-dashboard',
  };
}

export default function App() {
  const initialRoute = parseLocationRoute();

  const [workspaceMode, setWorkspaceMode] = useState<WorkspaceMode>(initialRoute.mode);
  const [activeInternSection, setActiveInternSection] = useState<PortalSectionId>(
    initialRoute.internSection
  );
  const [activeAdminSection, setActiveAdminSection] = useState<AdminSectionId>(
    initialRoute.adminSection
  );

  // Intern Portal Local Demo State (Phase 1 & 2)
  const [internProfile, setInternProfile] = useState<InternProfile>(() => SAMPLE_INTERN_PROFILE);
  const [notifications, setNotifications] = useState<PortalNotificationItem[]>(
    () => SAMPLE_NOTIFICATIONS
  );

  // Admin Portal Local Demo State (Phase 3)
  const [adminInterns, setAdminInterns] = useState<AdminInternRecord[]>(
    () => SAMPLE_ADMIN_INTERNS
  );
  const [adminReports, setAdminReports] = useState<AdminDailyReportReviewItem[]>(
    () => SAMPLE_ADMIN_REPORT_REVIEWS
  );
  const [adminTaskPacks, setAdminTaskPacks] = useState<AdminTaskPack[]>(
    () => SAMPLE_ADMIN_TASK_PACKS
  );
  const [adminWeeklySubmissions, setAdminWeeklySubmissions] = useState<
    AdminWeeklySubmissionItem[]
  >(() => SAMPLE_ADMIN_WEEKLY_SUBMISSIONS);
  const [adminTrials, setAdminTrials] = useState<AdminTrialRecord[]>(
    () => SAMPLE_ADMIN_TRIALS
  );
  const [adminDocuments, setAdminDocuments] = useState<AdminDocumentRecord[]>(
    () => SAMPLE_ADMIN_DOCUMENTS
  );
  const [adminAnnouncements, setAdminAnnouncements] = useState<AdminAnnouncementRecord[]>(
    () => SAMPLE_ADMIN_ANNOUNCEMENTS
  );
  const [adminResources, setAdminResources] = useState<AdminLearningResourceRecord[]>(
    () => SAMPLE_ADMIN_RESOURCES
  );
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(() => SAMPLE_AUDIT_LOGS);

  useEffect(() => {
    const handleHashChange = () => {
      const parsed = parseLocationRoute();
      setWorkspaceMode(parsed.mode);
      if (parsed.mode === 'admin') {
        setActiveAdminSection(parsed.adminSection);
      } else {
        setActiveInternSection(parsed.internSection);
      }
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const appendAudit = useCallback(
    (
      action: string,
      relatedRecord: string,
      description: string,
      previousValue: string,
      updatedValue: string
    ) => {
      const entry: AuditLogEntry = {
        id: `aud-${Date.now()}`,
        action,
        actor: 'Elena Rostova (Admin Demo)',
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

  const handleSwitchWorkspace = useCallback(
    (mode: WorkspaceMode) => {
      setWorkspaceMode(mode);
      if (mode === 'admin') {
        const hashPath = ADMIN_ID_TO_HASH[activeAdminSection] ?? 'admin/dashboard';
        window.location.hash = `#/${hashPath}`;
      } else {
        window.location.hash = `#/${activeInternSection}`;
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [activeAdminSection, activeInternSection]
  );

  const handleSelectInternSection = useCallback((section: PortalSectionId) => {
    setWorkspaceMode('intern');
    setActiveInternSection(section);
    if (window.location.hash !== `#/${section}`) {
      window.location.hash = `#/${section}`;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleSelectAdminSection = useCallback((section: AdminSectionId) => {
    setWorkspaceMode('admin');
    setActiveAdminSection(section);
    const targetHash = `#/${ADMIN_ID_TO_HASH[section] ?? 'admin/dashboard'}`;
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // Intern handlers
  const handleUpdateProfile = useCallback((updated: Partial<InternProfile>) => {
    setInternProfile((prev) => ({ ...prev, ...updated }));
  }, []);

  const handleResetProfile = useCallback(() => {
    setInternProfile(SAMPLE_INTERN_PROFILE);
  }, []);

  const handleMarkNotificationRead = useCallback((id: string) => {
    setNotifications((prev) =>
      prev.map((item) => (item.id === id ? { ...item, read: true } : item))
    );
  }, []);

  const handleMarkAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((item) => ({ ...item, read: true })));
  }, []);

  // Admin handlers
  const handleAddIntern = useCallback(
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

  const handleUpdateIntern = useCallback(
    (updated: AdminInternRecord) => {
      setAdminInterns((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      );
      appendAudit(
        'Intern Record Updated',
        `Intern: ${updated.name}`,
        `Updated assignment/account status in directory.`,
        'Previous Assignment',
        `${updated.department} · ${updated.accountStatus}`
      );
    },
    [appendAudit]
  );

  const handleUpdateReportReview = useCallback(
    (updated: AdminDailyReportReviewItem) => {
      setAdminReports((prev) =>
        prev.map((r) => (r.id === updated.id ? updated : r))
      );
      appendAudit(
        `Daily Report ${updated.status}`,
        `${updated.internName} (${updated.reportDate})`,
        updated.reviewerFeedback || 'Updated daily report review state.',
        'Status: Pending Review',
        `Status: ${updated.status}`
      );
    },
    [appendAudit]
  );

  const handlePublishTaskPack = useCallback(
    (pack: AdminTaskPack) => {
      setAdminTaskPacks((prev) => [pack, ...prev]);
      appendAudit(
        'Task Pack Published',
        `Week ${pack.weekNumber}: ${pack.title}`,
        `Published to ${pack.department} (${pack.batch}).`,
        'Draft',
        pack.publishedLabel
      );
    },
    [appendAudit]
  );

  const handleUpdateWeeklySubmission = useCallback(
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

  const handleDecideTrial = useCallback(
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

  const handleUpdateDocument = useCallback(
    (updated: AdminDocumentRecord) => {
      setAdminDocuments((prev) =>
        prev.map((d) => (d.id === updated.id ? updated : d))
      );
      appendAudit(
        `Document ${updated.status}`,
        `${updated.documentType} · ${updated.internName}`,
        `Ref ${updated.verificationCode} (${updated.verificationStatus}).`,
        'Previous State',
        `Status: ${updated.status}`
      );
    },
    [appendAudit]
  );

  const handleSaveAnnouncement = useCallback(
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

  const handleDeleteAnnouncement = useCallback(
    (id: string) => {
      setAdminAnnouncements((prev) => prev.filter((a) => a.id !== id));
    },
    []
  );

  const handleSaveResource = useCallback((item: AdminLearningResourceRecord) => {
    setAdminResources((prev) => {
      const exists = prev.some((r) => r.id === item.id);
      return exists ? prev.map((r) => (r.id === item.id ? item : r)) : [item, ...prev];
    });
  }, []);

  const handleDeleteResource = useCallback((id: string) => {
    setAdminResources((prev) => prev.filter((r) => r.id !== id));
  }, []);

  const navigateInternDashboard = useCallback(() => {
    handleSelectInternSection('dashboard');
  }, [handleSelectInternSection]);

  const navigateAdminDashboard = useCallback(() => {
    handleSelectAdminSection('admin-dashboard');
  }, [handleSelectAdminSection]);

  const pendingAdminReportsCount = adminReports.filter(
    (r) => r.status === 'Pending Review'
  ).length;

  const renderInternSection = () => {
    switch (activeInternSection) {
      case 'dashboard':
        return (
          <DashboardView
            profile={internProfile}
            onNavigate={handleSelectInternSection}
          />
        );
      case 'profile':
        return (
          <ProfileView
            profile={internProfile}
            onUpdateProfile={handleUpdateProfile}
            onResetProfile={handleResetProfile}
            onNavigateDashboard={navigateInternDashboard}
          />
        );
      case 'attendance':
        return <AttendanceView onNavigateDashboard={navigateInternDashboard} />;
      case 'daily-reports':
        return <DailyReportsView onNavigateDashboard={navigateInternDashboard} />;
      case 'weekly-tasks':
        return <WeeklyTasksView onNavigateDashboard={navigateInternDashboard} />;
      case 'submissions':
        return <SubmissionsView onNavigateDashboard={navigateInternDashboard} />;
      case 'performance':
        return <PerformanceView onNavigateDashboard={navigateInternDashboard} />;
      case 'documents':
        return <DocumentsView onNavigateDashboard={navigateInternDashboard} />;
      case 'notifications':
        return (
          <NotificationsView
            notifications={notifications}
            onMarkRead={handleMarkNotificationRead}
            onMarkAllRead={handleMarkAllNotificationsRead}
            onNavigate={handleSelectInternSection}
          />
        );
      case 'learning-resources':
        return <LearningResourcesView onNavigateDashboard={navigateInternDashboard} />;
      case 'settings':
        return (
          <SettingsView
            profile={internProfile}
            onNavigateDashboard={navigateInternDashboard}
          />
        );
      default:
        return (
          <DashboardView
            profile={internProfile}
            onNavigate={handleSelectInternSection}
          />
        );
    }
  };

  const renderAdminSection = () => {
    switch (activeAdminSection) {
      case 'admin-dashboard':
        return (
          <AdminDashboardView
            interns={adminInterns}
            reportReviews={adminReports}
            weeklySubmissions={adminWeeklySubmissions}
            trials={adminTrials}
            documents={adminDocuments}
            auditLogs={auditLogs}
            onNavigate={handleSelectAdminSection}
          />
        );
      case 'admin-interns':
        return (
          <InternManagementView
            interns={adminInterns}
            onAddIntern={handleAddIntern}
            onUpdateIntern={handleUpdateIntern}
            onNavigateDashboard={navigateAdminDashboard}
          />
        );
      case 'admin-attendance':
        return <AttendanceManagementView onNavigateDashboard={navigateAdminDashboard} />;
      case 'admin-daily-reports':
        return (
          <DailyReportReviewsView
            reports={adminReports}
            onUpdateReport={handleUpdateReportReview}
            onNavigateDashboard={navigateAdminDashboard}
          />
        );
      case 'admin-task-builder':
        return (
          <WeeklyTaskBuilderView
            interns={adminInterns}
            taskPacks={adminTaskPacks}
            onPublishPack={handlePublishTaskPack}
            onNavigateDashboard={navigateAdminDashboard}
          />
        );
      case 'admin-weekly-submissions':
        return (
          <WeeklySubmissionReviewsView
            submissions={adminWeeklySubmissions}
            onUpdateSubmission={handleUpdateWeeklySubmission}
            onNavigateDashboard={navigateAdminDashboard}
          />
        );
      case 'admin-trials':
        return (
          <TrialManagementView
            trials={adminTrials}
            onDecideTrial={handleDecideTrial}
            onNavigateDashboard={navigateAdminDashboard}
          />
        );
      case 'admin-documents':
        return (
          <DocumentsManagementView
            documents={adminDocuments}
            onUpdateDocument={handleUpdateDocument}
            onNavigateDashboard={navigateAdminDashboard}
          />
        );
      case 'admin-performance':
        return <PerformanceAnalyticsView onNavigateDashboard={navigateAdminDashboard} />;
      case 'admin-announcements':
        return (
          <AdminAnnouncementsView
            announcements={adminAnnouncements}
            onSaveAnnouncement={handleSaveAnnouncement}
            onDeleteAnnouncement={handleDeleteAnnouncement}
            onNavigateDashboard={navigateAdminDashboard}
          />
        );
      case 'admin-learning-resources':
        return (
          <AdminResourcesView
            resources={adminResources}
            onSaveResource={handleSaveResource}
            onDeleteResource={handleDeleteResource}
            onNavigateDashboard={navigateAdminDashboard}
          />
        );
      case 'admin-audit-logs':
        return (
          <AuditLogsView
            logs={auditLogs}
            onNavigateDashboard={navigateAdminDashboard}
          />
        );
      case 'admin-settings':
        return <AdminSettingsView onNavigateDashboard={navigateAdminDashboard} />;
      default:
        return (
          <AdminDashboardView
            interns={adminInterns}
            reportReviews={adminReports}
            weeklySubmissions={adminWeeklySubmissions}
            trials={adminTrials}
            documents={adminDocuments}
            auditLogs={auditLogs}
            onNavigate={handleSelectAdminSection}
          />
        );
    }
  };

  return (
    <PortalLayout
      workspaceMode={workspaceMode}
      onSwitchWorkspace={handleSwitchWorkspace}
      activeInternSection={activeInternSection}
      activeAdminSection={activeAdminSection}
      onSelectInternSection={handleSelectInternSection}
      onSelectAdminSection={handleSelectAdminSection}
      internProfile={internProfile}
      notifications={notifications}
      onMarkNotificationRead={handleMarkNotificationRead}
      onMarkAllNotificationsRead={handleMarkAllNotificationsRead}
      pendingAdminCount={pendingAdminReportsCount}
    >
      {workspaceMode === 'admin' ? renderAdminSection() : renderInternSection()}
    </PortalLayout>
  );
}
