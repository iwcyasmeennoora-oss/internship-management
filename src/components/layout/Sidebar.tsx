import React, { useEffect } from 'react';
import { LogOut, Shield, User, X } from 'lucide-react';
import { AdminSectionId, WorkspaceMode } from '../../types/admin';
import type { AuthUser } from '../../types/auth';
import { PortalSectionId } from '../../types/portal';
import { BrandMark } from '../common/BrandMark';
import { ADMIN_NAV_ITEMS } from './adminNavigationConfig';
import { PORTAL_NAV_ITEMS } from './navigationConfig';

interface SidebarProps {
  authUser: AuthUser | null;
  onLogout: () => void;
  workspaceMode: WorkspaceMode;
  onSwitchWorkspace: (mode: WorkspaceMode) => void;
  activeInternSection: PortalSectionId;
  activeAdminSection: AdminSectionId;
  onSelectInternSection: (section: PortalSectionId) => void;
  onSelectAdminSection: (section: AdminSectionId) => void;
  collapsed: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  unreadNotificationsCount: number;
  pendingAdminCount: number;
  pendingWeeklyCount?: number;
}

export const Sidebar: React.FC<SidebarProps> = ({
  authUser,
  onLogout,
  workspaceMode,
  onSwitchWorkspace,
  activeInternSection,
  activeAdminSection,
  onSelectInternSection,
  onSelectAdminSection,
  collapsed,
  mobileOpen,
  onCloseMobile,
  unreadNotificationsCount,
  pendingAdminCount,
  pendingWeeklyCount = 0,
}) => {
  const isAdminUser = authUser?.role === 'admin';
  useEffect(() => {
    if (!mobileOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onCloseMobile();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [mobileOpen, onCloseMobile]);

  const handleLogoClick = () => {
    if (workspaceMode === 'admin') {
      onSelectAdminSection('admin-dashboard');
    } else {
      onSelectInternSection('dashboard');
    }
    onCloseMobile();
  };

  const renderWorkspaceSwitcher = (isCollapsed: boolean) => {
    if (!isAdminUser) {
      if (isCollapsed) return null;
      return (
        <div className="px-3.5 pt-3 pb-2.5 border-b border-white/[0.08]">
          <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-[#0A1326] border border-white/[0.08] text-xs font-medium text-[#D6DEEC]">
            <User className="w-3.5 h-3.5 text-[#7EA2FF] shrink-0" aria-hidden="true" />
            <span className="truncate">Intern Workspace</span>
          </div>
        </div>
      );
    }

    if (isCollapsed) {
      return (
        <div className="px-2.5 pt-3 pb-2.5 border-b border-white/[0.08]">
          <button
            type="button"
            onClick={() => onSwitchWorkspace(workspaceMode === 'intern' ? 'admin' : 'intern')}
            title={
              workspaceMode === 'intern'
                ? 'Switch to Admin Operations Console'
                : 'Preview Intern Workspace'
            }
            className="w-full py-2 flex items-center justify-center rounded-lg bg-white/[0.07] border border-white/[0.12] text-white hover:bg-white/[0.12] transition-colors cursor-pointer"
          >
            {workspaceMode === 'admin' ? (
              <Shield className="w-4 h-4 text-[#8B78D8]" aria-hidden="true" />
            ) : (
              <User className="w-4 h-4 text-[#7EA2FF]" aria-hidden="true" />
            )}
          </button>
        </div>
      );
    }

    return (
      <div className="px-3.5 pt-3.5 pb-3 border-b border-white/[0.08]">
        <div
          role="tablist"
          aria-label="Admin workspace view switcher"
          className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#0A1326] border border-white/[0.08]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={workspaceMode === 'intern'}
            onClick={() => {
              onSwitchWorkspace('intern');
              onCloseMobile();
            }}
            className={`py-1.5 px-2 text-xs font-medium rounded-md transition-all flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
              workspaceMode === 'intern'
                ? 'bg-white text-[#101C36] shadow-[0_1px_3px_rgba(0,0,0,0.22)] font-semibold'
                : 'text-[#A0ACBF] hover:text-white'
            }`}
          >
            <User
              className={`w-3.5 h-3.5 shrink-0 ${
                workspaceMode === 'intern' ? 'text-[#3157C8]' : 'text-[#8C99B0]'
              }`}
              aria-hidden="true"
            />
            <span>Intern</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={workspaceMode === 'admin'}
            onClick={() => {
              onSwitchWorkspace('admin');
              onCloseMobile();
            }}
            className={`py-1.5 px-2 text-xs font-medium rounded-md transition-all flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
              workspaceMode === 'admin'
                ? 'bg-white text-[#101C36] shadow-[0_1px_3px_rgba(0,0,0,0.22)] font-semibold'
                : 'text-[#A0ACBF] hover:text-white'
            }`}
          >
            <Shield
              className={`w-3.5 h-3.5 shrink-0 ${
                workspaceMode === 'admin' ? 'text-[#8B78D8]' : 'text-[#8C99B0]'
              }`}
              aria-hidden="true"
            />
            <span>Admin</span>
          </button>
        </div>
        <p className="mt-2 text-[10.5px] tracking-wide text-[#8C99B0] text-center">
          Admin Role · View Switcher
        </p>
      </div>
    );
  };

  const renderNavList = (isCollapsed: boolean) => {
    if (workspaceMode === 'admin') {
      return (
        <nav aria-label="Admin portal navigation" className="flex-1 px-2.5 py-3.5 space-y-0.5 overflow-y-auto">
          {!isCollapsed && (
            <p className="px-3 pb-2 text-[11px] font-semibold tracking-[0.04em] text-[#8C99B0]">
              Operations Console
            </p>
          )}
          {ADMIN_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeAdminSection === item.id;
            const queueCount =
              item.id === 'admin-daily-reports'
                ? pendingAdminCount
                : item.id === 'admin-weekly-submissions'
                  ? pendingWeeklyCount
                  : 0;
            const showQueueCount = queueCount > 0;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectAdminSection(item.id);
                  onCloseMobile();
                }}
                title={isCollapsed ? item.label : undefined}
                aria-current={isActive ? 'page' : undefined}
                className={`relative w-full flex items-center gap-2.5 rounded-lg transition-all duration-150 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8B78D8] ${
                  isCollapsed ? 'justify-center px-2 py-2.5' : 'px-3 py-2'
                } ${
                  isActive
                    ? 'bg-white/[0.12] text-white font-semibold'
                    : 'text-[#B4BED1] hover:bg-white/[0.06] hover:text-white'
                }`}
              >
                <Icon
                  className={`w-[17px] h-[17px] shrink-0 transition-colors ${
                    isActive ? 'text-[#A897EA]' : 'text-[#8491A8]'
                  }`}
                  aria-hidden="true"
                />
                {!isCollapsed && (
                  <>
                    <span className={`text-[13px] tracking-[-0.01em] truncate flex-1 text-left ${isActive ? 'font-semibold text-white' : 'font-medium'}`}>
                      {item.label}
                    </span>
                    {showQueueCount && (
                      <span className="text-[11px] font-mono tabular-nums font-semibold text-white bg-[#8B78D8]/35 rounded px-1.5 py-0.5 leading-none">
                        {queueCount}
                      </span>
                    )}
                  </>
                )}
              </button>
            );
          })}
        </nav>
      );
    }

    return (
      <nav aria-label="Intern portal navigation" className="flex-1 px-2.5 py-3.5 space-y-0.5 overflow-y-auto">
        {!isCollapsed && (
          <p className="px-3 pb-2 text-[11px] font-semibold tracking-[0.04em] text-[#8C99B0]">
            Intern Workspace
          </p>
        )}
        {PORTAL_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeInternSection === item.id;
          const showUnreadCount = item.id === 'notifications' && unreadNotificationsCount > 0;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectInternSection(item.id);
                onCloseMobile();
              }}
              title={isCollapsed ? item.label : undefined}
              aria-current={isActive ? 'page' : undefined}
              className={`relative w-full flex items-center gap-2.5 rounded-lg transition-all duration-150 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3157C8] ${
                isCollapsed ? 'justify-center px-2 py-2.5' : 'px-3 py-2'
              } ${
                isActive
                  ? 'bg-white/[0.12] text-white font-semibold'
                  : 'text-[#B4BED1] hover:bg-white/[0.06] hover:text-white'
              }`}
            >
              <Icon
                className={`w-[17px] h-[17px] shrink-0 transition-colors ${
                  isActive ? 'text-[#7CA0FF]' : 'text-[#8491A8]'
                }`}
                aria-hidden="true"
              />
              {!isCollapsed && (
                <>
                  <span className={`text-[13px] tracking-[-0.01em] truncate flex-1 text-left ${isActive ? 'font-semibold text-white' : 'font-medium'}`}>
                    {item.label}
                  </span>
                  {showUnreadCount && (
                    <span className="text-[11px] font-mono tabular-nums font-semibold text-white bg-[#3157C8] rounded px-1.5 py-0.5 leading-none">
                      {unreadNotificationsCount}
                    </span>
                  )}
                </>
              )}
            </button>
          );
        })}
      </nav>
    );
  };

  const renderFooterCard = () => (
    <div className="p-3.5 border-t border-white/[0.08] space-y-2.5">
      <div className="rounded-xl bg-white/[0.05] px-3.5 py-2.5 border border-white/[0.08]">
        <p className="text-xs font-semibold text-white truncate">
          {authUser?.fullName ??
            (workspaceMode === 'admin' ? 'Admin Workspace' : 'Intern Workspace')}
        </p>
        <p className="text-[11px] text-[#9AA6BE] mt-0.5 truncate">
          {workspaceMode === 'admin'
            ? authUser?.adminProfile?.title ?? 'Program Operations'
            : authUser?.internProfile?.roleTitle ?? 'VIRELEO Cohort'}
        </p>
      </div>
      <button
        type="button"
        onClick={() => {
          onCloseMobile();
          onLogout();
        }}
        className="w-full py-2 px-3 rounded-lg border border-white/[0.12] bg-white/[0.04] hover:bg-white/[0.10] text-xs font-medium text-[#D6DEEC] hover:text-white inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
      >
        <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
        <span>Sign Out</span>
      </button>
    </div>
  );

  return (
    <>
      {/* Desktop Collapsible Deep Navy Rail */}
      <aside
        className={`hidden lg:flex lg:flex-col lg:shrink-0 bg-[#101C36] border-r border-white/[0.08] text-white transition-[width] duration-200 ease-out ${
          collapsed ? 'w-[72px]' : 'w-[258px]'
        }`}
      >
        <div
          className={`h-16 flex items-center border-b border-white/[0.08] shrink-0 ${
            collapsed ? 'justify-center px-2' : 'px-4'
          }`}
        >
          <BrandMark collapsed={collapsed} tone="dark" onClick={handleLogoClick} />
        </div>

        {renderWorkspaceSwitcher(collapsed)}
        {renderNavList(collapsed)}
        {!collapsed && renderFooterCard()}
      </aside>

      {/* Mobile & Tablet Slide-Over Deep Navy Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex" role="dialog" aria-modal="true" aria-label="Portal Navigation">
          <div
            className="fixed inset-0 bg-[#101C36]/45 backdrop-blur-[2px] transition-opacity"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[272px] max-w-[85vw] bg-[#101C36] text-white border-r border-white/[0.08] flex flex-col h-full shadow-2xl">
            <div className="h-16 px-4 flex items-center justify-between border-b border-white/[0.08]">
              <BrandMark tone="dark" onClick={handleLogoClick} />
              <button
                type="button"
                onClick={onCloseMobile}
                className="w-9 h-9 flex items-center justify-center rounded-lg text-[#9AA6BE] hover:text-white hover:bg-white/[0.08] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3157C8] cursor-pointer"
                aria-label="Close navigation menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {renderWorkspaceSwitcher(false)}
            {renderNavList(false)}
            {renderFooterCard()}
          </aside>
        </div>
      )}
    </>
  );
};
