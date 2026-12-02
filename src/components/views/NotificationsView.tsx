import React, { useMemo, useState } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import {
  NotificationCategory,
  PortalNotificationItem,
  PortalSectionId,
} from '../../types/portal';
import { PageHeader } from '../layout/PageHeader';

interface NotificationsViewProps {
  notifications: PortalNotificationItem[];
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  onNavigate: (section: PortalSectionId) => void;
}

type CategoryFilter = 'All' | NotificationCategory;

const CATEGORIES: CategoryFilter[] = [
  'All',
  'Task assignments',
  'Report deadlines',
  'Review feedback',
  'Revision requests',
  'Weekly approvals',
  'Announcements',
  'Document availability',
];

export const NotificationsView: React.FC<NotificationsViewProps> = ({
  notifications,
  onMarkRead,
  onMarkAllRead,
  onNavigate,
}) => {
  const [readFilter, setReadFilter] = useState<'all' | 'unread'>('all');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('All');

  const filtered = useMemo(() => {
    return notifications.filter((item) => {
      const matchesRead = readFilter === 'all' || !item.read;
      const matchesCat = categoryFilter === 'All' || item.category === categoryFilter;
      return matchesRead && matchesCat;
    });
  }, [notifications, readFilter, categoryFilter]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notifications"
        subtitle="Task assignments, report deadlines, review feedback, revision requests, approvals, announcements, and documents."
        breadcrumbSection="Notifications"
        onNavigateDashboard={() => onNavigate('dashboard')}
        actions={
          unreadCount > 0 ? (
            <button
              type="button"
              onClick={onMarkAllRead}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#2554C7] hover:bg-[#1D44A6] text-white text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Mark all read</span>
            </button>
          ) : undefined
        }
      />

      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center p-1 bg-white rounded-lg border border-[#E2E6EE]">
            <button
              type="button"
              onClick={() => setReadFilter('all')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                readFilter === 'all' ? 'bg-[#0F1B38] text-white' : 'text-[#667085] hover:text-[#0F1728]'
              }`}
            >
              All ({notifications.length})
            </button>
            <button
              type="button"
              onClick={() => setReadFilter('unread')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                readFilter === 'unread' ? 'bg-[#0F1B38] text-white' : 'text-[#667085] hover:text-[#0F1728]'
              }`}
            >
              Unread ({unreadCount})
            </button>
          </div>
          <span className="text-xs text-[#667085] font-mono tabular-nums">
            Showing {filtered.length} notification{filtered.length === 1 ? '' : 's'}
          </span>
        </div>

        <div className="inline-flex flex-wrap items-center p-1 bg-white rounded-lg border border-[#E2E6EE] self-start max-w-full">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                categoryFilter === cat
                  ? 'bg-[#6D54CF] text-white'
                  : 'text-[#667085] hover:text-[#0F1728]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <section className="bg-white rounded-xl border border-[#E2E6EE] shadow-[0_1px_2px_rgba(15,23,40,0.03)] divide-y divide-[#EEF1F6] overflow-hidden">
        {filtered.length > 0 ? (
          filtered.map((item) => (
            <div
              key={item.id}
              className={`p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 ${
                !item.read ? 'bg-[#2554C7]/[0.03]' : 'bg-white'
              }`}
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#667085]">
                  <span className="font-medium text-[#2554C7]">{item.category}</span>
                  <span className="text-[#CBD3E1]" aria-hidden="true">·</span>
                  <span className="font-mono text-[11px]">{item.timeAgo}</span>
                  <span className="text-[#CBD3E1]" aria-hidden="true">·</span>
                  <span className={!item.read ? 'font-semibold text-[#0F1728]' : 'text-[#667085]'}>
                    {!item.read ? 'Unread' : 'Read'}
                  </span>
                </div>
                <h2 className="text-sm font-semibold text-[#0F1728] mt-1">{item.title}</h2>
                <p className="text-xs text-[#344054] mt-1 leading-relaxed">{item.message}</p>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                {!item.read && (
                  <button
                    type="button"
                    onClick={() => onMarkRead(item.id)}
                    className="px-3 py-1.5 rounded-lg border border-[#E2E6EE] bg-white text-xs font-medium text-[#0F1728] hover:bg-[#F7F8FA] cursor-pointer whitespace-nowrap"
                  >
                    Mark read
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    onMarkRead(item.id);
                    onNavigate(item.targetSection);
                  }}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#2554C7] hover:text-[#1D44A6] cursor-pointer whitespace-nowrap"
                >
                  <span>Open section</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))
        ) : (
          <div className="p-10 text-center">
            <p className="text-sm font-semibold text-[#0F1728]">No matching notifications</p>
            <p className="text-xs text-[#667085] mt-1">
              Switch filters to review all task, report, review, and document notifications.
            </p>
            <button
              type="button"
              onClick={() => {
                setReadFilter('all');
                setCategoryFilter('All');
              }}
              className="mt-3 px-3.5 py-2 rounded-lg border border-[#E2E6EE] text-xs font-medium text-[#0F1728] hover:bg-[#F7F8FA] cursor-pointer"
            >
              Reset notification filters
            </button>
          </div>
        )}
      </section>
    </div>
  );
};
