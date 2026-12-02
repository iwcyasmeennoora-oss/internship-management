import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Award,
  Bell,
  Check,
  ChevronDown,
  FileCheck2,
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
import { InternProfile, PortalNotificationItem, PortalSectionId } from '../../types/portal';
import { ADMIN_NAV_ITEMS, getAdminNavItemById } from './adminNavigationConfig';
import { getNavItemById, PORTAL_NAV_ITEMS } from './navigationConfig';

interface TopNavProps {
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
  const [avatarError, setAvatarError] = useState(false);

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
    <header className="sticky top-0 z-30 h-16 bg-white border-b border-slate-200/80 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileSidebar}
          className="lg:hidden w-10 h-10 flex items-center justify-center rounded-lg border border-slate-200 text-[#0B1530] hover:bg-slate-50 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
          aria-label="Open navigation menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={onToggleDesktopSidebar}
          className="hidden lg:flex w-9 h-9 items-center justify-center rounded-lg border border-slate-200 text-[#64748B] hover:text-[#0B1530] hover:bg-slate-50 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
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
          <span className="font-semibold text-[#0B1530] truncate">{activeTitle}</span>
          <span className="text-slate-300 hidden md:inline" aria-hidden="true">/</span>
          <span className="text-xs text-[#64748B] hidden md:inline truncate">
            {activeSubtitle}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
        {/* Search Input & Popover */}
        <div ref={searchRef} className="relative">
          <div className="relative flex items-center">
            <Search
              className="w-4 h-4 text-[#64748B] absolute left-3 pointer-events-none"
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
              className="w-40 sm:w-64 md:w-72 h-9 pl-9 pr-8 text-sm bg-[#F5F7FC] border border-slate-200/90 rounded-lg text-[#0B1530] placeholder:text-[#64748B] focus:outline-none focus:bg-white focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15 transition-all"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSearchOpen(false);
                }}
                className="absolute right-2 p-1 text-[#64748B] hover:text-[#0B1530] cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {searchOpen && searchQuery.trim().length > 0 && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-xl border border-slate-200 shadow-lg py-2 z-50">
              <div className="px-3.5 py-1.5 border-b border-slate-100 flex items-center justify-between">
                <span className="text-xs font-medium text-[#64748B]">
                  Results for &ldquo;{searchQuery.trim()}&rdquo;
                </span>
                <span className="text-xs font-mono tabular-nums text-[#64748B]">
                  {searchResults.length}
                </span>
              </div>
              {searchResults.length > 0 ? (
                <ul className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                  {searchResults.map((entry) => (
                    <li key={entry.id}>
                      <button
                        type="button"
                        onClick={() => handleSelectSearchResult(entry)}
                        className="w-full px-3.5 py-2.5 text-left hover:bg-[#F5F7FC] transition-colors flex items-center justify-between gap-3 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[#0B1530] truncate">
                            {entry.title}
                          </p>
                          <p className="text-xs text-[#64748B] truncate mt-0.5">
                            {entry.context}
                          </p>
                        </div>
                        <ArrowRight className="w-3.5 h-3.5 text-[#64748B] shrink-0" />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="px-4 py-6 text-center">
                  <p className="text-sm font-medium text-[#0B1530]">No matching records</p>
                  <p className="text-xs text-[#64748B] mt-1">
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
            className="relative w-10 h-10 flex items-center justify-center rounded-lg border border-slate-200 bg-white text-[#0B1530] hover:bg-slate-50 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
          >
            <Bell className="w-[18px] h-[18px]" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-md bg-[#2563EB] text-white text-[10.5px] font-mono tabular-nums font-semibold flex items-center justify-center">
                {unreadCount}
              </span>
            )}
          </button>

          {notificationsOpen && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-xl border border-slate-200 shadow-lg z-50 overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-[#0B1530]">Notifications</h2>
                  <p className="text-xs text-[#64748B] tabular-nums">
                    {unreadCount} unread updates
                  </p>
                </div>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={onMarkAllNotificationsRead}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#2563EB] hover:text-[#1d4ed8] cursor-pointer whitespace-nowrap"
                  >
                    <Check className="w-3.5 h-3.5" />
                    Mark all read
                  </button>
                )}
              </div>

              <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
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
                    className={`w-full px-4 py-3 text-left transition-colors hover:bg-[#F5F7FC] cursor-pointer ${
                      !notif.read ? 'bg-[#2563EB]/[0.03]' : 'bg-white'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className={`text-sm ${!notif.read ? 'font-semibold text-[#0B1530]' : 'font-medium text-slate-700'}`}>
                        {notif.title}
                      </p>
                      {!notif.read && (
                        <span className="text-[11px] font-medium text-[#2563EB] shrink-0">
                          New
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#64748B] mt-1 line-clamp-2">
                      {notif.message}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-1.5">
                      {notif.category} · {notif.timeAgo}
                    </p>
                  </button>
                ))}
              </div>

              <div className="px-4 py-2.5 bg-[#F5F7FC] border-t border-slate-100">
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
                  className="w-full text-center text-xs font-semibold text-[#2563EB] hover:text-[#1d4ed8] py-1 cursor-pointer"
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
            className="flex items-center gap-2.5 pl-1.5 pr-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
          >
            {workspaceMode === 'admin' ? (
              <div className="w-7 h-7 rounded-md bg-[#6D43E8] text-white text-xs font-semibold flex items-center justify-center shrink-0">
                ER
              </div>
            ) : !avatarError ? (
              <img
                src={internProfile.avatarUrl}
                alt={internProfile.fullName}
                referrerPolicy="no-referrer"
                onError={() => setAvatarError(true)}
                className="w-7 h-7 rounded-md object-cover shrink-0 bg-slate-100"
              />
            ) : (
              <div className="w-7 h-7 rounded-md bg-[#0B1530] text-white text-xs font-semibold flex items-center justify-center shrink-0">
                DM
              </div>
            )}
            <div className="hidden md:block text-left leading-tight">
              <div className="text-xs font-semibold text-[#0B1530] whitespace-nowrap">
                {workspaceMode === 'admin' ? 'Elena Rostova' : internProfile.fullName}
              </div>
              <div className="text-[11px] text-[#64748B] whitespace-nowrap">
                {workspaceMode === 'admin'
                  ? 'Program Admin · Demo'
                  : `Intern · Wk ${internProfile.currentWeek}`}
              </div>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-[#64748B] hidden sm:block shrink-0" />
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-64 bg-white rounded-xl border border-slate-200 shadow-lg py-2 z-50">
              <div className="px-4 py-2.5 border-b border-slate-100">
                <p className="text-sm font-semibold text-[#0B1530]">
                  {workspaceMode === 'admin' ? 'Elena Rostova' : internProfile.fullName}
                </p>
                <p className="text-xs text-[#64748B] mt-0.5">
                  {workspaceMode === 'admin'
                    ? 'Program Operations Lead (Demo)'
                    : internProfile.roleTitle}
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
                    className="w-full px-4 py-2 text-left text-sm text-[#0B1530] hover:bg-[#F5F7FC] flex items-center gap-2.5 cursor-pointer"
                  >
                    <User className="w-4 h-4 text-[#64748B]" />
                    <span>My Profile</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectInternSection('submissions');
                      setProfileOpen(false);
                    }}
                    className="w-full px-4 py-2 text-left text-sm text-[#0B1530] hover:bg-[#F5F7FC] flex items-center gap-2.5 cursor-pointer"
                  >
                    <FileCheck2 className="w-4 h-4 text-[#64748B]" />
                    <span>My Submissions</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectInternSection('performance');
                      setProfileOpen(false);
                    }}
                    className="w-full px-4 py-2 text-left text-sm text-[#0B1530] hover:bg-[#F5F7FC] flex items-center gap-2.5 cursor-pointer"
                  >
                    <Award className="w-4 h-4 text-[#64748B]" />
                    <span>Performance Summary</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectInternSection('settings');
                      setProfileOpen(false);
                    }}
                    className="w-full px-4 py-2 text-left text-sm text-[#0B1530] hover:bg-[#F5F7FC] flex items-center gap-2.5 cursor-pointer"
                  >
                    <Settings className="w-4 h-4 text-[#64748B]" />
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
                    className="w-full px-4 py-2 text-left text-sm text-[#0B1530] hover:bg-[#F5F7FC] flex items-center gap-2.5 cursor-pointer"
                  >
                    <Shield className="w-4 h-4 text-[#6D43E8]" />
                    <span>Admin Dashboard</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectAdminSection('admin-audit-logs');
                      setProfileOpen(false);
                    }}
                    className="w-full px-4 py-2 text-left text-sm text-[#0B1530] hover:bg-[#F5F7FC] flex items-center gap-2.5 cursor-pointer"
                  >
                    <FileCheck2 className="w-4 h-4 text-[#64748B]" />
                    <span>Audit Logs</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectAdminSection('admin-settings');
                      setProfileOpen(false);
                    }}
                    className="w-full px-4 py-2 text-left text-sm text-[#0B1530] hover:bg-[#F5F7FC] flex items-center gap-2.5 cursor-pointer"
                  >
                    <Settings className="w-4 h-4 text-[#64748B]" />
                    <span>Admin Settings</span>
                  </button>
                </div>
              )}

              <div className="px-3 py-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    onSwitchWorkspace(workspaceMode === 'intern' ? 'admin' : 'intern');
                    setProfileOpen(false);
                  }}
                  className="w-full py-1.5 px-3 rounded-lg bg-[#F5F7FC] hover:bg-slate-200/70 text-xs font-semibold text-[#0B1530] transition-colors cursor-pointer text-center"
                >
                  Switch to {workspaceMode === 'intern' ? 'Admin Portal' : 'Intern Portal'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
