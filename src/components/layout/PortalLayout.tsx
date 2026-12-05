import React, { useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { usePortalState } from '../../context/PortalStateContext';
import { AdminSectionId, WorkspaceMode } from '../../types/admin';
import type { AuthUser } from '../../types/auth';
import { InternProfile, PortalNotificationItem, PortalSectionId } from '../../types/portal';
import { Sidebar } from './Sidebar';
import { TopNav } from './TopNav';

interface PortalLayoutProps {
  authUser: AuthUser | null;
  onLogout: () => void;
  workspaceMode: WorkspaceMode;
  onSwitchWorkspace: (mode: WorkspaceMode) => void;
  activeInternSection: PortalSectionId;
  activeAdminSection: AdminSectionId;
  onSelectInternSection: (section: PortalSectionId) => void;
  onSelectAdminSection: (section: AdminSectionId) => void;
  internProfile: InternProfile;
  notifications: PortalNotificationItem[];
  onMarkNotificationRead: (id: string) => void;
  onMarkAllNotificationsRead: () => void;
  pendingAdminCount: number;
  pendingWeeklyCount?: number;
  children: React.ReactNode;
}

export const PortalLayout: React.FC<PortalLayoutProps> = ({
  authUser,
  onLogout,
  workspaceMode,
  onSwitchWorkspace,
  activeInternSection,
  activeAdminSection,
  onSelectInternSection,
  onSelectAdminSection,
  internProfile,
  notifications,
  onMarkNotificationRead,
  onMarkAllNotificationsRead,
  pendingAdminCount,
  pendingWeeklyCount = 0,
  children,
}) => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { isAccountDeactivated } = usePortalState();

  const unreadCount = notifications.filter((item) => !item.read).length;

  return (
    <div className="min-h-screen flex bg-[#F5F4F0] text-[#17233B]">
      <Sidebar
        authUser={authUser}
        onLogout={onLogout}
        workspaceMode={workspaceMode}
        onSwitchWorkspace={onSwitchWorkspace}
        activeInternSection={activeInternSection}
        activeAdminSection={activeAdminSection}
        onSelectInternSection={onSelectInternSection}
        onSelectAdminSection={onSelectAdminSection}
        collapsed={sidebarCollapsed}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        unreadNotificationsCount={unreadCount}
        pendingAdminCount={pendingAdminCount}
        pendingWeeklyCount={pendingWeeklyCount}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <TopNav
          authUser={authUser}
          onLogout={onLogout}
          workspaceMode={workspaceMode}
          onSwitchWorkspace={onSwitchWorkspace}
          activeInternSection={activeInternSection}
          activeAdminSection={activeAdminSection}
          onSelectInternSection={onSelectInternSection}
          onSelectAdminSection={onSelectAdminSection}
          sidebarCollapsed={sidebarCollapsed}
          onToggleDesktopSidebar={() => setSidebarCollapsed((prev) => !prev)}
          onOpenMobileSidebar={() => setMobileMenuOpen(true)}
          internProfile={internProfile}
          notifications={notifications}
          onMarkNotificationRead={onMarkNotificationRead}
          onMarkAllNotificationsRead={onMarkAllNotificationsRead}
        />

        <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {workspaceMode === 'intern' && isAccountDeactivated && (
            <div
              role="alert"
              className="mb-6 rounded-xl border border-[#C44F55]/30 bg-white px-4 py-3 text-xs sm:text-sm text-[#9B373D] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 shadow-[0_1px_2px_rgba(16,28,54,0.03)]"
            >
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-[#C44F55] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <span className="font-semibold text-[#17233B]">Account Deactivated:</span>{' '}
                  <span className="font-support">
                    Profile updates, clock-in/out, daily report submission, weekly pack actions, and document acknowledgements are disabled.
                  </span>
                </div>
              </div>
              {authUser?.role === 'admin' && (
                <button
                  type="button"
                  onClick={() => onSwitchWorkspace('admin')}
                  className="self-start sm:self-center shrink-0 px-3.5 py-1.5 rounded-lg bg-[#C44F55] hover:bg-[#AD4147] text-white text-xs font-medium cursor-pointer whitespace-nowrap transition-colors"
                >
                  Open Admin Portal
                </button>
              )}
            </div>
          )}
          {children}
        </main>
      </div>
    </div>
  );
};
