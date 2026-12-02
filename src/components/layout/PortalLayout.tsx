import React, { useState } from 'react';
import { AdminSectionId, WorkspaceMode } from '../../types/admin';
import { InternProfile, PortalNotificationItem, PortalSectionId } from '../../types/portal';
import { Sidebar } from './Sidebar';
import { TopNav } from './TopNav';

interface PortalLayoutProps {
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
  children: React.ReactNode;
}

export const PortalLayout: React.FC<PortalLayoutProps> = ({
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
  children,
}) => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const unreadCount = notifications.filter((item) => !item.read).length;

  return (
    <div className="min-h-screen flex bg-[#F5F7FC] text-[#0B1530]">
      <Sidebar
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
      />

      <div className="flex-1 flex flex-col min-w-0">
        <TopNav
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
          {children}
        </main>
      </div>
    </div>
  );
};
