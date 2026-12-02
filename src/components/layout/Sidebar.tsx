import React from 'react';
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
}) => {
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
        <div className="px-2 pt-3 pb-1 border-b border-white/[0.07]">
          <button
            type="button"
            onClick={() => onSwitchWorkspace(workspaceMode === 'intern' ? 'admin' : 'intern')}
            title={
              workspaceMode === 'intern'
                ? 'Switch to Admin Portal'
                : 'Switch to Intern Portal'
            }
            className="w-full py-2 flex items-center justify-center rounded-lg bg-[#111C36] border border-white/10 text-slate-200 hover:text-white hover:border-[#2563EB]/60 transition-colors cursor-pointer"
          >
            {workspaceMode === 'admin' ? (
              <Shield className="w-4 h-4 text-[#6D43E8]" aria-hidden="true" />
            ) : (
              <User className="w-4 h-4 text-[#2563EB]" aria-hidden="true" />
            )}
          </button>
        </div>
      );
    }

    return (
      <div className="px-3 pt-3 pb-3 border-b border-white/[0.07]">
        <div
          role="tablist"
          aria-label="Workspace switcher"
          className="grid grid-cols-2 p-1 rounded-lg bg-[#111C36] border border-white/[0.08]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={workspaceMode === 'intern'}
            onClick={() => {
              onSwitchWorkspace('intern');
              onCloseMobile();
            }}
            className={`py-1.5 px-2 text-xs font-medium rounded-md transition-colors flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
              workspaceMode === 'intern'
                ? 'bg-[#2563EB] text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <User className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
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
            className={`py-1.5 px-2 text-xs font-medium rounded-md transition-colors flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
              workspaceMode === 'admin'
                ? 'bg-[#6D43E8] text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Shield className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Admin</span>
          </button>
        </div>
      </div>
    );
  };

  const renderNavList = (isCollapsed: boolean) => {
    if (workspaceMode === 'admin') {
      return (
        <nav aria-label="Admin portal navigation" className="flex-1 px-3 py-3 space-y-1 overflow-y-auto">
          {ADMIN_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeAdminSection === item.id;
            const showQueueCount = item.id === 'admin-daily-reports' && pendingAdminCount > 0;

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
                className={`w-full flex items-center gap-3 rounded-lg transition-colors duration-150 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#6D43E8] ${
                  isCollapsed ? 'justify-center px-2 py-2.5' : 'px-3 py-2'
                } ${
                  isActive
                    ? 'bg-[#111C36] text-white shadow-[inset_0_0_0_1px_rgba(109,67,232,0.55)]'
                    : 'text-slate-300 hover:bg-[#111C36]/75 hover:text-white'
                }`}
              >
                <Icon
                  className={`w-[17px] h-[17px] shrink-0 transition-colors ${
                    isActive ? 'text-[#6D43E8]' : 'text-slate-400'
                  }`}
                  aria-hidden="true"
                />
                {!isCollapsed && (
                  <>
                    <span className="text-[13px] font-medium truncate flex-1 text-left">
                      {item.label}
                    </span>
                    {showQueueCount && (
                      <span className="text-[11px] font-mono tabular-nums font-semibold text-white bg-[#6D43E8] rounded-md px-1.5 py-0.5 leading-none">
                        {pendingAdminCount}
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
      <nav aria-label="Intern portal navigation" className="flex-1 px-3 py-3 space-y-1 overflow-y-auto">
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
              className={`w-full flex items-center gap-3 rounded-lg transition-colors duration-150 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] ${
                isCollapsed ? 'justify-center px-2 py-2.5' : 'px-3 py-2.5'
              } ${
                isActive
                  ? 'bg-[#111C36] text-white shadow-[inset_0_0_0_1px_rgba(37,99,235,0.45)]'
                  : 'text-slate-300 hover:bg-[#111C36]/75 hover:text-white'
              }`}
            >
              <Icon
                className={`w-[18px] h-[18px] shrink-0 transition-colors ${
                  isActive ? 'text-[#2563EB]' : 'text-slate-400'
                }`}
                aria-hidden="true"
              />
              {!isCollapsed && (
                <>
                  <span className="text-[13.5px] font-medium truncate flex-1 text-left">
                    {item.label}
                  </span>
                  {showUnreadCount && (
                    <span className="text-[11px] font-mono tabular-nums font-semibold text-white bg-[#2563EB] rounded-md px-1.5 py-0.5 leading-none">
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
        className={`hidden lg:flex lg:flex-col lg:shrink-0 bg-[#0B1530] border-r border-[#111C36] text-white transition-[width] duration-200 ease-out ${
          collapsed ? 'w-[76px]' : 'w-[264px]'
        }`}
      >
        <div
          className={`h-16 flex items-center border-b border-white/[0.07] shrink-0 ${
            collapsed ? 'justify-center px-2' : 'px-5'
          }`}
        >
          <BrandMark collapsed={collapsed} onClick={handleLogoClick} />
        </div>

        {renderWorkspaceSwitcher(collapsed)}
        {renderNavList(collapsed)}

        {!collapsed && (
          <div className="p-4 border-t border-white/[0.07]">
            <div className="rounded-lg bg-[#111C36] px-3.5 py-2.5 border border-white/[0.06]">
              <p className="text-xs font-medium text-white">
                {workspaceMode === 'admin' ? 'Admin Workspace' : 'Fall 2026 Cohort'}
              </p>
              <p className="text-[11.5px] text-slate-400 mt-0.5 tabular-nums">
                {workspaceMode === 'admin'
                  ? 'Program Operations · Demo'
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
            className="fixed inset-0 bg-[#0B1530]/60 backdrop-blur-[1px] transition-opacity"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[276px] max-w-[85vw] bg-[#0B1530] text-white flex flex-col h-full shadow-2xl">
            <div className="h-16 px-4 flex items-center justify-between border-b border-white/[0.07]">
              <BrandMark onClick={handleLogoClick} />
              <button
                type="button"
                onClick={onCloseMobile}
                className="w-10 h-10 flex items-center justify-center rounded-lg text-slate-300 hover:text-white hover:bg-[#111C36] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] cursor-pointer"
                aria-label="Close navigation menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {renderWorkspaceSwitcher(false)}
            {renderNavList(false)}

            <div className="p-4 border-t border-white/[0.07]">
              <div className="rounded-lg bg-[#111C36] px-3.5 py-2.5 border border-white/[0.06]">
                <p className="text-xs font-medium text-white">
                  {workspaceMode === 'admin' ? 'Admin Workspace' : 'Fall 2026 Cohort'}
                </p>
                <p className="text-[11.5px] text-slate-400 mt-0.5 tabular-nums">
                  {workspaceMode === 'admin'
                    ? 'Program Operations · Demo'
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
