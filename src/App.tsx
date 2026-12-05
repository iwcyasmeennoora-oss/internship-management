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
import { LoginView } from './components/auth/LoginView';
import { AuthProvider, useAuth } from './context/AuthContext';
import { PortalStateProvider, usePortalState } from './context/PortalStateContext';
import { AdminSectionId, WorkspaceMode } from './types/admin';
import { PortalSectionId } from './types/portal';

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

function parseLocationRoute(userRole?: 'intern' | 'admin'): {
  mode: WorkspaceMode;
  internSection: PortalSectionId;
  adminSection: AdminSectionId;
} {
  if (typeof window === 'undefined') {
    return {
      mode: userRole === 'admin' ? 'admin' : 'intern',
      internSection: 'dashboard',
      adminSection: 'admin-dashboard',
    };
  }
  const raw = window.location.hash.replace(/^#\/?/, '');
  if (userRole === 'intern') {
    const internId = raw as PortalSectionId;
    return {
      mode: 'intern',
      internSection: VALID_INTERN_IDS.has(internId) ? internId : 'dashboard',
      adminSection: 'admin-dashboard',
    };
  }
  if (raw.startsWith('admin') || (userRole === 'admin' && !raw)) {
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

function PortalShell() {
  const { user, logout } = useAuth();
  const userRole = user?.role ?? 'intern';
  const initialRoute = parseLocationRoute(userRole);

  const [workspaceMode, setWorkspaceMode] = useState<WorkspaceMode>(initialRoute.mode);
  const [activeInternSection, setActiveInternSection] = useState<PortalSectionId>(
    initialRoute.internSection
  );
  const [activeAdminSection, setActiveAdminSection] = useState<AdminSectionId>(
    initialRoute.adminSection
  );

  const {
    showToast,
    internProfile,
    updateInternProfile,
    resetInternProfile,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    adminInterns,
    addAdminIntern,
    updateAdminIntern,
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
  } = usePortalState();

  useEffect(() => {
    const parsed = parseLocationRoute(userRole);
    setWorkspaceMode(parsed.mode);
    if (parsed.mode === 'admin') {
      setActiveAdminSection(parsed.adminSection);
      if (!window.location.hash || !window.location.hash.startsWith('#/admin')) {
        window.location.hash = `#/${ADMIN_ID_TO_HASH[parsed.adminSection] ?? 'admin/dashboard'}`;
      }
    } else {
      setActiveInternSection(parsed.internSection);
      if (userRole === 'intern' && window.location.hash.startsWith('#/admin')) {
        window.location.hash = `#/${parsed.internSection}`;
      }
    }
  }, [userRole]);

  useEffect(() => {
    const handleHashChange = () => {
      const parsed = parseLocationRoute(userRole);
      setWorkspaceMode(parsed.mode);
      if (parsed.mode === 'admin') {
        setActiveAdminSection(parsed.adminSection);
      } else {
        setActiveInternSection(parsed.internSection);
      }
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, [userRole]);

  const handleSwitchWorkspace = useCallback(
    (mode: WorkspaceMode) => {
      if (userRole !== 'admin' && mode === 'admin') {
        return;
      }
      setWorkspaceMode(mode);
      if (mode === 'admin') {
        const hashPath = ADMIN_ID_TO_HASH[activeAdminSection] ?? 'admin/dashboard';
        window.location.hash = `#/${hashPath}`;
      } else {
        window.location.hash = `#/${activeInternSection}`;
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [activeAdminSection, activeInternSection, userRole]
  );

  const handleSelectInternSection = useCallback((section: PortalSectionId) => {
    setWorkspaceMode('intern');
    setActiveInternSection(section);
    if (window.location.hash !== `#/${section}`) {
      window.location.hash = `#/${section}`;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleSelectAdminSection = useCallback(
    (section: AdminSectionId) => {
      if (userRole !== 'admin') {
        return;
      }
      setWorkspaceMode('admin');
      setActiveAdminSection(section);
      const targetHash = `#/${ADMIN_ID_TO_HASH[section] ?? 'admin/dashboard'}`;
      if (window.location.hash !== targetHash) {
        window.location.hash = targetHash;
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [userRole]
  );

  const handleMarkAllReadWithToast = useCallback(() => {
    markAllNotificationsRead();
    showToast('info', 'Marked all notifications as read.');
  }, [markAllNotificationsRead, showToast]);

  const navigateInternDashboard = useCallback(() => {
    handleSelectInternSection('dashboard');
  }, [handleSelectInternSection]);

  const navigateAdminDashboard = useCallback(() => {
    handleSelectAdminSection('admin-dashboard');
  }, [handleSelectAdminSection]);

  const pendingAdminReportsCount = adminReports.filter(
    (r) => r.status === 'Pending Review'
  ).length;
  const pendingAdminWeeklyCount = adminWeeklySubmissions.filter(
    (w) => w.status === 'Pending Review'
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
            onUpdateProfile={updateInternProfile}
            onResetProfile={resetInternProfile}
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
            onMarkRead={markNotificationRead}
            onMarkAllRead={handleMarkAllReadWithToast}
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
            onAddIntern={addAdminIntern}
            onUpdateIntern={updateAdminIntern}
            onNavigateDashboard={navigateAdminDashboard}
          />
        );
      case 'admin-attendance':
        return <AttendanceManagementView onNavigateDashboard={navigateAdminDashboard} />;
      case 'admin-daily-reports':
        return (
          <DailyReportReviewsView
            reports={adminReports}
            onUpdateReport={updateAdminReportReview}
            onNavigateDashboard={navigateAdminDashboard}
          />
        );
      case 'admin-task-builder':
        return (
          <WeeklyTaskBuilderView
            interns={adminInterns}
            taskPacks={adminTaskPacks}
            onPublishPack={publishAdminTaskPack}
            onNavigateDashboard={navigateAdminDashboard}
          />
        );
      case 'admin-weekly-submissions':
        return (
          <WeeklySubmissionReviewsView
            submissions={adminWeeklySubmissions}
            onUpdateSubmission={updateAdminWeeklySubmission}
            onNavigateDashboard={navigateAdminDashboard}
          />
        );
      case 'admin-trials':
        return (
          <TrialManagementView
            trials={adminTrials}
            onDecideTrial={decideAdminTrial}
            onNavigateDashboard={navigateAdminDashboard}
          />
        );
      case 'admin-documents':
        return (
          <DocumentsManagementView
            documents={adminDocuments}
            onUpdateDocument={updateAdminDocument}
            onNavigateDashboard={navigateAdminDashboard}
          />
        );
      case 'admin-performance':
        return <PerformanceAnalyticsView onNavigateDashboard={navigateAdminDashboard} />;
      case 'admin-announcements':
        return (
          <AdminAnnouncementsView
            announcements={adminAnnouncements}
            onSaveAnnouncement={saveAdminAnnouncement}
            onDeleteAnnouncement={deleteAdminAnnouncement}
            onNavigateDashboard={navigateAdminDashboard}
          />
        );
      case 'admin-learning-resources':
        return (
          <AdminResourcesView
            resources={adminResources}
            onSaveResource={saveAdminResource}
            onDeleteResource={deleteAdminResource}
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
      authUser={user}
      onLogout={logout}
      workspaceMode={workspaceMode}
      onSwitchWorkspace={handleSwitchWorkspace}
      activeInternSection={activeInternSection}
      activeAdminSection={activeAdminSection}
      onSelectInternSection={handleSelectInternSection}
      onSelectAdminSection={handleSelectAdminSection}
      internProfile={internProfile}
      notifications={notifications}
      onMarkNotificationRead={markNotificationRead}
      onMarkAllNotificationsRead={handleMarkAllReadWithToast}
      pendingAdminCount={pendingAdminReportsCount}
      pendingWeeklyCount={pendingAdminWeeklyCount}
    >
      {workspaceMode === 'admin' && userRole === 'admin'
        ? renderAdminSection()
        : renderInternSection()}
    </PortalLayout>
  );
}

function AuthenticatedAppGate() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#F5F4F0] flex items-center justify-center px-4">
        <div className="text-center space-y-3">
          <div className="w-8 h-8 rounded-full border-2 border-[#101C36] border-t-transparent animate-spin mx-auto" />
          <p className="text-sm font-medium text-[#17233B]">
            Verifying VIRELEO session...
          </p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <LoginView />;
  }

  return (
    <PortalStateProvider>
      <PortalShell />
    </PortalStateProvider>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AuthenticatedAppGate />
    </AuthProvider>
  );
}
