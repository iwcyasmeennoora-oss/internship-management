import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Award,
  Bell,
  Check,
  ChevronDown,
  FileCheck2,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  Shield,
  User,
  X,
} from 'lucide-react';
import { usePortalState } from '../../context/PortalStateContext';
import { AdminSectionId, WorkspaceMode } from '../../types/admin';
import type { AuthUser } from '../../types/auth';
import { InternProfile, PortalNotificationItem, PortalSectionId } from '../../types/portal';
import { UserAvatar } from '../common/UserAvatar';
import { ADMIN_NAV_ITEMS, getAdminNavItemById } from './adminNavigationConfig';
import { getNavItemById, PORTAL_NAV_ITEMS } from './navigationConfig';

interface TopNavProps {
  authUser: AuthUser | null;
  onLogout: () => void;
  workspaceMode: WorkspaceMode;
  onSwitchWorkspace: (mode: WorkspaceMode) => void;
  activeInternSection: PortalSectionId;
  activeAdminSection: AdminSectionId;
  onSelectInternSection: (section: PortalSectionId) => void;
  onSelectAdminSection: (section: AdminSectionId) => void;
  sidebarCollapsed: boolean;
  onToggleDesktopSidebar: () => void;
  onOpenMobileSidebar: () => void;
  internProfile: InternProfile;
  notifications: PortalNotificationItem[];
  onMarkNotificationRead: (id: string) => void;
  onMarkAllNotificationsRead: () => void;
}

interface SearchResultEntry {
  id: string;
  title: string;
  context: string;
  mode: WorkspaceMode;
  internTarget?: PortalSectionId;
  adminTarget?: AdminSectionId;
}

export const TopNav: React.FC<TopNavProps> = ({
  authUser,
  onLogout,
  workspaceMode,
  onSwitchWorkspace,
  activeInternSection,
  activeAdminSection,
  onSelectInternSection,
  onSelectAdminSection,
  sidebarCollapsed,
  onToggleDesktopSidebar,
  onOpenMobileSidebar,
  internProfile,
  notifications,
  onMarkNotificationRead,
  onMarkAllNotificationsRead,
}) => {
  const {
    adminInterns,
    adminTrials,
    internWeeklyTasks,
    internDailyReports,
    internDocuments,
    internLearningResources,
    internAnnouncements,
  } = usePortalState();

  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const searchRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  const unreadCount = useMemo(
    () => notifications.filter((item) => !item.read).length,
    [notifications]
  );

  const activeTitle =
    workspaceMode === 'admin'
      ? getAdminNavItemById(activeAdminSection).label
      : getNavItemById(activeInternSection).label;

  const activeSubtitle =
    workspaceMode === 'admin'
      ? 'VIRELEO Admin Operations'
      : internProfile.cohortName;

  const searchResults = useMemo<SearchResultEntry[]>(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];

    const results: SearchResultEntry[] = [];

    if (workspaceMode === 'admin') {
      ADMIN_NAV_ITEMS.forEach((nav) => {
        if (nav.label.toLowerCase().includes(q) || nav.description.toLowerCase().includes(q)) {
          results.push({
            id: `adm-nav-${nav.id}`,
            title: nav.label,
            context: 'Admin Section',
            mode: 'admin',
            adminTarget: nav.id,
          });
        }
      });

      adminInterns.forEach((intern) => {
        if (
          intern.name.toLowerCase().includes(q) ||
          intern.department.toLowerCase().includes(q) ||
          intern.batch.toLowerCase().includes(q)
        ) {
          results.push({
            id: `adm-int-${intern.id}`,
            title: intern.name,
            context: `Intern Directory · ${intern.department}`,
            mode: 'admin',
            adminTarget: 'admin-interns',
          });
        }
      });

      adminTrials.forEach((trial) => {
        if (trial.internName.toLowerCase().includes(q)) {
          results.push({
            id: `adm-trl-${trial.id}`,
            title: `${trial.internName} — Trial`,
            context: `Trial Management · ${trial.evaluationStatus}`,
            mode: 'admin',
            adminTarget: 'admin-trials',
          });
        }
      });
    } else {
      PORTAL_NAV_ITEMS.forEach((nav) => {
        if (nav.label.toLowerCase().includes(q) || nav.description.toLowerCase().includes(q)) {
          results.push({
            id: `nav-${nav.id}`,
            title: nav.label,
            context: 'Portal Section',
            mode: 'intern',
            internTarget: nav.id,
          });
        }
      });

      internWeeklyTasks.forEach((task) => {
        if (task.title.toLowerCase().includes(q) || task.track.toLowerCase().includes(q)) {
          results.push({
            id: task.id,
            title: task.title,
            context: `Weekly Tasks · Due ${task.dueDate}`,
            mode: 'intern',
            internTarget: 'weekly-tasks',
          });
        }
      });

      internDailyReports.forEach((report) => {
        if (
          report.title.toLowerCase().includes(q) ||
          report.assignedTask.toLowerCase().includes(q) ||
          report.summary.toLowerCase().includes(q)
        ) {
          results.push({
            id: report.id,
            title: report.title,
            context: `Daily Reports · ${report.date}`,
            mode: 'intern',
            internTarget: 'daily-reports',
          });
        }
      });

      internDocuments.forEach((doc) => {
        if (doc.title.toLowerCase().includes(q) || doc.category.toLowerCase().includes(q)) {
          results.push({
            id: doc.id,
            title: doc.title,
            context: `Documents · ${doc.category}`,
            mode: 'intern',
            internTarget: 'documents',
          });
        }
      });

      internLearningResources.forEach((res) => {
        if (res.title.toLowerCase().includes(q) || res.track.toLowerCase().includes(q)) {
          results.push({
            id: res.id,
            title: res.title,
            context: `Learning Resources · ${res.track}`,
            mode: 'intern',
            internTarget: 'learning-resources',
          });
        }
      });

      internAnnouncements.forEach((ann) => {
        if (ann.title.toLowerCase().includes(q)) {
          results.push({
            id: ann.id,
            title: ann.title,
            context: `Announcement · ${ann.publishedAt}`,
            mode: 'intern',
            internTarget: 'dashboard',
          });
        }
      });
    }

    return results.slice(0, 7);
  }, [
    searchQuery,
    workspaceMode,
    adminInterns,
    adminTrials,
    internWeeklyTasks,
    internDailyReports,
    internDocuments,
    internLearningResources,
    internAnnouncements,
  ]);

  useEffect(() => {
    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (searchRef.current && !searchRef.current.contains(target)) setSearchOpen(false);
      if (notifRef.current && !notifRef.current.contains(target)) setNotificationsOpen(false);
      if (profileRef.current && !profileRef.current.contains(target)) setProfileOpen(false);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSearchOpen(false);
        setNotificationsOpen(false);
        setProfileOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleSelectSearchResult = (entry: SearchResultEntry) => {
    if (entry.mode === 'admin' && entry.adminTarget) {
      onSelectAdminSection(entry.adminTarget);
    } else if (entry.internTarget) {
      onSelectInternSection(entry.internTarget);
    }
    setSearchQuery('');
    setSearchOpen(false);
  };

  return (
    <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-md border-b border-[#E8E8E5] px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-2 sm:gap-4">
      <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileSidebar}
          className="lg:hidden w-9 h-9 flex items-center justify-center rounded-lg text-[#17233B] hover:bg-[#F5F4F0] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3157C8]"
          aria-label="Open navigation menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={onToggleDesktopSidebar}
          className="hidden lg:flex w-9 h-9 items-center justify-center rounded-lg text-[#68738A] hover:text-[#17233B] hover:bg-[#F5F4F0] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3157C8]"
          aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {sidebarCollapsed ? (
            <PanelLeftOpen className="w-4 h-4" />
          ) : (
            <PanelLeftClose className="w-4 h-4" />
          )}
        </button>

        <div className="hidden sm:flex items-center gap-2 text-sm min-w-0">
          <span
            className={`text-xs font-semibold tracking-tight whitespace-nowrap ${
              workspaceMode === 'admin' ? 'text-[#8B78D8]' : 'text-[#3157C8]'
            }`}
          >
            {workspaceMode === 'admin' ? 'Admin' : 'Intern'}
          </span>
          <span className="text-[#D2D4CE]" aria-hidden="true">·</span>
          <span className="font-display font-semibold text-[#17233B] truncate">{activeTitle}</span>
          <span className="text-[#D2D4CE] hidden md:inline" aria-hidden="true">/</span>
          <span className="font-support text-xs text-[#68738A] hidden md:inline truncate">
            {activeSubtitle}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
        {/* Search Input & Popover */}
        <div ref={searchRef} className="relative">
          <div className="relative flex items-center">
            <Search
              className="w-4 h-4 text-[#68738A] absolute left-2.5 sm:left-3 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setSearchOpen(true);
              }}
              onFocus={() => {
                if (searchQuery.trim()) setSearchOpen(true);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && searchResults.length > 0) {
                  e.preventDefault();
                  handleSelectSearchResult(searchResults[0]);
                }
              }}
              placeholder={
                workspaceMode === 'admin'
                  ? 'Search interns, trials, modules...'
                  : 'Search tasks, reports, docs...'
              }
              aria-label="Search portal content"
              className="w-[132px] min-[390px]:w-[158px] sm:w-64 md:w-72 h-9 pl-8 sm:pl-9 pr-7 sm:pr-8 text-xs sm:text-sm bg-[#F5F4F0]/90 border border-[#E8E8E5] rounded-lg text-[#17233B] placeholder:text-[#68738A] focus:outline-none focus:bg-white focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12 transition-all"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSearchOpen(false);
                }}
                className="absolute right-2 p-1 text-[#68738A] hover:text-[#17233B] cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {searchOpen && searchQuery.trim().length > 0 && (
            <div className="fixed inset-x-3 top-[68px] sm:inset-x-auto sm:top-auto sm:absolute sm:right-0 sm:mt-2 sm:w-96 bg-white rounded-xl border border-[#E8E8E5] shadow-[0_16px_36px_-8px_rgba(16,28,54,0.14)] py-2 z-50">
              <div className="px-3.5 py-1.5 border-b border-[#EFEFE9] flex items-center justify-between">
                <span className="text-xs font-medium text-[#68738A]">
                  Results for &ldquo;{searchQuery.trim()}&rdquo;
                </span>
                <span className="text-xs font-mono tabular-nums text-[#68738A]">
                  {searchResults.length}
                </span>
              </div>
              {searchResults.length > 0 ? (
                <ul className="max-h-72 overflow-y-auto divide-y divide-[#EFEFE9]">
                  {searchResults.map((entry) => (
                    <li key={entry.id}>
                      <button
                        type="button"
                        onClick={() => handleSelectSearchResult(entry)}
                        className="w-full px-3.5 py-2.5 text-left hover:bg-[#FAF9F6] transition-colors flex items-center justify-between gap-3 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[#17233B] truncate">
                            {entry.title}
                          </p>
                          <p className="font-support text-xs text-[#68738A] truncate mt-0.5">
                            {entry.context}
                          </p>
                        </div>
                        <ArrowRight className="w-3.5 h-3.5 text-[#68738A] shrink-0" />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="px-4 py-6 text-center">
                  <p className="text-sm font-medium text-[#17233B]">No matching records</p>
                  <p className="font-support text-xs text-[#68738A] mt-1">
                    Try another keyword or switch workspace mode.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Notifications Popover */}
        <div ref={notifRef} className="relative">
          <button
            type="button"
            onClick={() => {
              setNotificationsOpen((prev) => !prev);
              setProfileOpen(false);
            }}
            aria-expanded={notificationsOpen}
            aria-label={`Notifications (${unreadCount} unread)`}
            className="relative w-9 h-9 flex items-center justify-center rounded-lg border border-[#E8E8E5] bg-white text-[#17233B] hover:bg-[#F5F4F0] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3157C8]"
          >
            <Bell className="w-[17px] h-[17px] text-[#17233B]" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-md bg-[#3157C8] text-white text-[10px] font-mono tabular-nums font-semibold flex items-center justify-center ring-2 ring-white">
                {unreadCount}
              </span>
            )}
          </button>

          {notificationsOpen && (
            <div className="fixed inset-x-3 top-[68px] sm:inset-x-auto sm:top-auto sm:absolute sm:right-0 sm:mt-2 sm:w-96 bg-white rounded-xl border border-[#E8E8E5] shadow-[0_16px_36px_-8px_rgba(16,28,54,0.14)] z-50 overflow-hidden">
              <div className="px-4 py-3 border-b border-[#EFEFE9] flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-[#17233B]">Notifications</h2>
                  <p className="text-xs text-[#68738A] tabular-nums">
                    {unreadCount} unread updates
                  </p>
                </div>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={onMarkAllNotificationsRead}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#3157C8] hover:text-[#2646A8] cursor-pointer whitespace-nowrap"
                  >
                    <Check className="w-3.5 h-3.5" />
                    Mark all read
                  </button>
                )}
              </div>

              <div className="max-h-80 overflow-y-auto divide-y divide-[#EFEFE9]">
                {notifications.map((notif) => (
                  <button
                    key={notif.id}
                    type="button"
                    onClick={() => {
                      onMarkNotificationRead(notif.id);
                      if (workspaceMode === 'admin') {
                        onSelectAdminSection('admin-dashboard');
                      } else {
                        onSelectInternSection(notif.targetSection);
                      }
                      setNotificationsOpen(false);
                    }}
                    className={`w-full px-4 py-3 text-left transition-colors hover:bg-[#FAF9F6] cursor-pointer ${
                      !notif.read ? 'bg-[#3157C8]/[0.035]' : 'bg-white'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className={`text-sm ${!notif.read ? 'font-semibold text-[#17233B]' : 'font-medium text-[#374258]'}`}>
                        {notif.title}
                      </p>
                      {!notif.read && (
                        <span className="text-[11px] font-semibold text-[#3157C8] shrink-0">
                          New
                        </span>
                      )}
                    </div>
                    <p className="font-support text-xs text-[#68738A] mt-1 line-clamp-2 leading-relaxed">
                      {notif.message}
                    </p>
                    <p className="text-[11px] text-[#7D879C] mt-1.5">
                      {notif.category} · {notif.timeAgo}
                    </p>
                  </button>
                ))}
              </div>

              <div className="px-4 py-2.5 bg-[#FAF9F6] border-t border-[#E8E8E5]">
                <button
                  type="button"
                  onClick={() => {
                    if (workspaceMode === 'admin') {
                      onSelectAdminSection('admin-audit-logs');
                    } else {
                      onSelectInternSection('notifications');
                    }
                    setNotificationsOpen(false);
                  }}
                  className="w-full text-center text-xs font-semibold text-[#3157C8] hover:text-[#2646A8] py-1 cursor-pointer"
                >
                  {workspaceMode === 'admin' ? 'Open Admin Audit Logs' : 'Open Notification Center'}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* User Profile Dropdown */}
        <div ref={profileRef} className="relative">
          <button
            type="button"
            onClick={() => {
              setProfileOpen((prev) => !prev);
              setNotificationsOpen(false);
            }}
            aria-expanded={profileOpen}
            className="flex items-center gap-2.5 pl-1.5 pr-2.5 py-1 rounded-lg border border-[#E8E8E5] bg-white hover:bg-[#F5F4F0] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3157C8]"
          >
            {workspaceMode === 'admin' ? (
              <UserAvatar
                src={authUser?.avatarUrl ?? undefined}
                name={authUser?.fullName ?? 'VIRELEO Admin'}
                sizeClass="w-7 h-7"
                roundedClass="rounded-md"
                fallbackBgClass="bg-[#8B78D8]"
                textSizeClass="text-[11px]"
              />
            ) : (
              <UserAvatar
                src={authUser?.avatarUrl ?? internProfile.avatarUrl}
                name={authUser?.fullName ?? internProfile.fullName}
                sizeClass="w-7 h-7"
                roundedClass="rounded-md"
                fallbackBgClass="bg-[#101C36]"
                textSizeClass="text-[11px]"
              />
            )}
            <div className="hidden md:block text-left leading-tight">
              <div className="text-xs font-semibold text-[#17233B] whitespace-nowrap">
                {authUser?.fullName ?? internProfile.fullName}
              </div>
              <div className="text-[11px] text-[#68738A] whitespace-nowrap tabular-nums">
                {workspaceMode === 'admin'
                  ? authUser?.adminProfile?.title ?? 'Program Admin'
                  : authUser?.internProfile?.roleTitle ??
                    `Intern · Wk ${internProfile.currentWeek}`}
              </div>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-[#68738A] hidden sm:block shrink-0" />
          </button>

          {profileOpen && (
            <div className="fixed right-3 top-[68px] sm:top-auto sm:absolute sm:right-0 sm:mt-2 w-64 max-w-[calc(100vw-1.5rem)] bg-white rounded-xl border border-[#E8E8E5] shadow-[0_16px_36px_-8px_rgba(16,28,54,0.14)] py-2 z-50">
              <div className="px-4 py-2.5 border-b border-[#EFEFE9]">
                <p className="text-sm font-semibold text-[#17233B] truncate">
                  {authUser?.fullName ?? internProfile.fullName}
                </p>
                <p className="font-support text-xs text-[#68738A] mt-0.5 truncate">
                  {authUser?.email ??
                    (workspaceMode === 'admin'
                      ? 'Program Administrator'
                      : internProfile.roleTitle)}
                </p>
              </div>

              {workspaceMode === 'intern' ? (
                <div className="py-1">
                  <button
                    type="button"
                    onClick={() => {
                      onSelectInternSection('profile');
                      setProfileOpen(false);
                    }}
                    className="w-full px-4 py-2 text-left text-sm text-[#17233B] hover:bg-[#FAF9F6] flex items-center gap-2.5 cursor-pointer"
                  >
                    <User className="w-4 h-4 text-[#68738A]" />
                    <span>My Profile</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectInternSection('submissions');
                      setProfileOpen(false);
                    }}
                    className="w-full px-4 py-2 text-left text-sm text-[#17233B] hover:bg-[#FAF9F6] flex items-center gap-2.5 cursor-pointer"
                  >
                    <FileCheck2 className="w-4 h-4 text-[#68738A]" />
                    <span>My Submissions</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectInternSection('performance');
                      setProfileOpen(false);
                    }}
                    className="w-full px-4 py-2 text-left text-sm text-[#17233B] hover:bg-[#FAF9F6] flex items-center gap-2.5 cursor-pointer"
                  >
                    <Award className="w-4 h-4 text-[#68738A]" />
                    <span>Performance Summary</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectInternSection('settings');
                      setProfileOpen(false);
                    }}
                    className="w-full px-4 py-2 text-left text-sm text-[#17233B] hover:bg-[#FAF9F6] flex items-center gap-2.5 cursor-pointer"
                  >
                    <Settings className="w-4 h-4 text-[#68738A]" />
                    <span>Workspace Settings</span>
                  </button>
                </div>
              ) : (
                <div className="py-1">
                  <button
                    type="button"
                    onClick={() => {
                      onSelectAdminSection('admin-dashboard');
                      setProfileOpen(false);
                    }}
                    className="w-full px-4 py-2 text-left text-sm text-[#17233B] hover:bg-[#FAF9F6] flex items-center gap-2.5 cursor-pointer"
                  >
                    <Shield className="w-4 h-4 text-[#8B78D8]" />
                    <span>Admin Dashboard</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectAdminSection('admin-audit-logs');
                      setProfileOpen(false);
                    }}
                    className="w-full px-4 py-2 text-left text-sm text-[#17233B] hover:bg-[#FAF9F6] flex items-center gap-2.5 cursor-pointer"
                  >
                    <FileCheck2 className="w-4 h-4 text-[#68738A]" />
                    <span>Audit Logs</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectAdminSection('admin-settings');
                      setProfileOpen(false);
                    }}
                    className="w-full px-4 py-2 text-left text-sm text-[#17233B] hover:bg-[#FAF9F6] flex items-center gap-2.5 cursor-pointer"
                  >
                    <Settings className="w-4 h-4 text-[#68738A]" />
                    <span>Admin Settings</span>
                  </button>
                </div>
              )}

              <div className="px-3 py-2 border-t border-[#EFEFE9] space-y-1.5">
                {authUser?.role === 'admin' && (
                  <button
                    type="button"
                    onClick={() => {
                      onSwitchWorkspace(workspaceMode === 'intern' ? 'admin' : 'intern');
                      setProfileOpen(false);
                    }}
                    className="w-full py-1.5 px-3 rounded-lg bg-[#F5F4F0] hover:bg-[#EAE8E1] text-xs font-semibold text-[#17233B] transition-colors cursor-pointer text-center"
                  >
                    {workspaceMode === 'intern' ? 'Return to Admin Portal' : 'Preview Intern Portal'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    onLogout();
                  }}
                  className="w-full py-1.5 px-3 rounded-lg border border-[#E8E8E5] hover:bg-[#FAF9F6] text-xs font-semibold text-[#9B373D] transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
