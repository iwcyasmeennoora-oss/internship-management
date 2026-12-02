import React, { useEffect } from 'react';
import { Shield, User, X } from 'lucide-react';
import { AdminSectionId, WorkspaceMode } from '../../types/admin';
import { PortalSectionId } from '../../types/portal';
import { BrandMark } from '../common/BrandMark';
import { ADMIN_NAV_ITEMS } from './adminNavigationConfig';
import { PORTAL_NAV_ITEMS } from './navigationConfig';

interface SidebarProps {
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
    if (isCollapsed) {
      return (
        <div className="px-2.5 pt-3 pb-2.5 border-b border-[#E2E6EE]">
          <button
            type="button"
            onClick={() => onSwitchWorkspace(workspaceMode === 'intern' ? 'admin' : 'intern')}
            title={
              workspaceMode === 'intern'
                ? 'Demo Preview: Switch to Admin Portal (No Auth)'
                : 'Demo Preview: Switch to Intern Portal'
            }
            className="w-full py-2 flex items-center justify-center rounded-lg bg-white border border-[#E2E6EE] shadow-[0_1px_2px_rgba(15,23,40,0.04)] text-[#0F1728] hover:border-[#2554C7]/50 transition-colors cursor-pointer"
          >
            {workspaceMode === 'admin' ? (
              <Shield className="w-4 h-4 text-[#6D54CF]" aria-hidden="true" />
            ) : (
              <User className="w-4 h-4 text-[#2554C7]" aria-hidden="true" />
            )}
          </button>
        </div>
      );
    }

    return (
      <div className="px-3.5 pt-3.5 pb-3 border-b border-[#E2E6EE]">
        <div
          role="tablist"
          aria-label="Demo workspace switcher (no authentication or RBAC)"
          className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#E6EAF2]/80 border border-[#DCE1EC]"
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
                ? 'bg-white text-[#0F1728] shadow-[0_1px_2px_rgba(15,23,40,0.07)]'
                : 'text-[#667085] hover:text-[#0F1728]'
            }`}
          >
            <User
              className={`w-3.5 h-3.5 shrink-0 ${
                workspaceMode === 'intern' ? 'text-[#2554C7]' : 'text-[#667085]'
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
                ? 'bg-white text-[#0F1728] shadow-[0_1px_2px_rgba(15,23,40,0.07)]'
                : 'text-[#667085] hover:text-[#0F1728]'
            }`}
          >
            <Shield
              className={`w-3.5 h-3.5 shrink-0 ${
                workspaceMode === 'admin' ? 'text-[#6D54CF]' : 'text-[#667085]'
              }`}
              aria-hidden="true"
            />
            <span>Admin</span>
          </button>
        </div>
        <p className="mt-2 text-[10.5px] tracking-wide text-[#667085] text-center">
          Demo Switcher · Client Preview
        </p>
      </div>
    );
  };

  const renderNavList = (isCollapsed: boolean) => {
    if (workspaceMode === 'admin') {
      return (
        <nav aria-label="Admin portal navigation" className="flex-1 px-2.5 py-3.5 space-y-0.5 overflow-y-auto">
          {!isCollapsed && (
            <p className="px-2.5 pb-2 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#667085]">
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
                className={`relative w-full flex items-center gap-2.5 rounded-lg transition-all duration-150 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#6D54CF] ${
                  isCollapsed ? 'justify-center px-2 py-2.5' : 'px-3 py-2'
                } ${
                  isActive
                    ? 'bg-white text-[#0F1728] border border-[#E2E6EE] shadow-[0_1px_2px_rgba(15,23,40,0.04)]'
                    : 'text-[#475467] border border-transparent hover:bg-white/75 hover:text-[#0F1728]'
                }`}
              >
                <Icon
                  className={`w-[17px] h-[17px] shrink-0 transition-colors ${
                    isActive ? 'text-[#6D54CF]' : 'text-[#667085]'
                  }`}
                  aria-hidden="true"
                />
                {!isCollapsed && (
                  <>
                    <span className={`text-[13px] truncate flex-1 text-left ${isActive ? 'font-semibold text-[#0F1728]' : 'font-medium'}`}>
                      {item.label}
                    </span>
                    {showQueueCount && (
                      <span className="text-[11px] font-mono tabular-nums font-semibold text-[#5A42B8] bg-[#6D54CF]/[0.11] rounded-md px-1.5 py-0.5 leading-none">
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
          <p className="px-2.5 pb-2 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#667085]">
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
              className={`relative w-full flex items-center gap-2.5 rounded-lg transition-all duration-150 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2554C7] ${
                isCollapsed ? 'justify-center px-2 py-2.5' : 'px-3 py-2'
              } ${
                isActive
                  ? 'bg-white text-[#0F1728] border border-[#E2E6EE] shadow-[0_1px_2px_rgba(15,23,40,0.04)]'
                  : 'text-[#475467] border border-transparent hover:bg-white/75 hover:text-[#0F1728]'
              }`}
            >
              <Icon
                className={`w-[17px] h-[17px] shrink-0 transition-colors ${
                  isActive ? 'text-[#2554C7]' : 'text-[#667085]'
                }`}
                aria-hidden="true"
              />
              {!isCollapsed && (
                <>
                  <span className={`text-[13px] truncate flex-1 text-left ${isActive ? 'font-semibold text-[#0F1728]' : 'font-medium'}`}>
                    {item.label}
                  </span>
                  {showUnreadCount && (
                    <span className="text-[11px] font-mono tabular-nums font-semibold text-[#2554C7] bg-[#2554C7]/[0.10] rounded-md px-1.5 py-0.5 leading-none">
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

  return (
    <>
      {/* Desktop Collapsible Rail */}
      <aside
        className={`hidden lg:flex lg:flex-col lg:shrink-0 bg-[#F3F5F9] border-r border-[#E2E6EE] text-[#0F1728] transition-[width] duration-200 ease-out ${
          collapsed ? 'w-[72px]' : 'w-[256px]'
        }`}
      >
        <div
          className={`h-16 flex items-center border-b border-[#E2E6EE] shrink-0 ${
            collapsed ? 'justify-center px-2' : 'px-4'
          }`}
        >
          <BrandMark collapsed={collapsed} onClick={handleLogoClick} />
        </div>

        {renderWorkspaceSwitcher(collapsed)}
        {renderNavList(collapsed)}

        {!collapsed && (
          <div className="p-3.5 border-t border-[#E2E6EE]">
            <div className="rounded-lg bg-white px-3 py-2.5 border border-[#E2E6EE] shadow-[0_1px_2px_rgba(15,23,40,0.03)]">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[#0F1728] truncate">
                  {workspaceMode === 'admin' ? 'Admin Workspace' : 'Fall 2026 Cohort'}
                </p>
                <span
                  className={`text-[10px] font-mono font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded ${
                    workspaceMode === 'admin'
                      ? 'bg-[#6D54CF]/[0.10] text-[#5A42B8]'
                      : 'bg-[#2554C7]/[0.10] text-[#2554C7]'
                  }`}
                >
                  Demo
                </span>
              </div>
              <p className="text-[11px] text-[#667085] mt-1 tabular-nums">
                {workspaceMode === 'admin'
                  ? 'Program Operations'
                  : 'Week 06 of 12 · Sample View'}
              </p>
            </div>
          </div>
        )}
      </aside>

      {/* Mobile & Tablet Slide-Over Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex" role="dialog" aria-modal="true" aria-label="Portal Navigation">
          <div
            className="fixed inset-0 bg-[#0F1728]/35 backdrop-blur-[2px] transition-opacity"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[272px] max-w-[85vw] bg-[#F3F5F9] text-[#0F1728] border-r border-[#E2E6EE] flex flex-col h-full shadow-2xl">
            <div className="h-16 px-4 flex items-center justify-between border-b border-[#E2E6EE]">
              <BrandMark onClick={handleLogoClick} />
              <button
                type="button"
                onClick={onCloseMobile}
                className="w-9 h-9 flex items-center justify-center rounded-lg text-[#667085] hover:text-[#0F1728] hover:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2554C7] cursor-pointer"
                aria-label="Close navigation menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {renderWorkspaceSwitcher(false)}
            {renderNavList(false)}

            <div className="p-3.5 border-t border-[#E2E6EE]">
              <div className="rounded-lg bg-white px-3 py-2.5 border border-[#E2E6EE]">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-[#0F1728] truncate">
                    {workspaceMode === 'admin' ? 'Admin Workspace' : 'Fall 2026 Cohort'}
                  </p>
                  <span
                    className={`text-[10px] font-mono font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded ${
                      workspaceMode === 'admin'
                        ? 'bg-[#6D54CF]/[0.10] text-[#5A42B8]'
                        : 'bg-[#2554C7]/[0.10] text-[#2554C7]'
                    }`}
                  >
                    Demo
                  </span>
                </div>
                <p className="text-[11px] text-[#667085] mt-1 tabular-nums">
                  {workspaceMode === 'admin'
                    ? 'Program Operations'
                    : 'Week 06 of 12 · Sample View'}
                </p>
              </div>
            </div>
          </aside>
        </div>
      )}
    </>
  );
};
