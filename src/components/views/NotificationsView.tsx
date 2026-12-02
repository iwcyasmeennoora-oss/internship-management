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
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1d4ed8] text-white text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Mark all read</span>
            </button>
          ) : undefined
        }
      />

      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center p-1 bg-white rounded-lg border border-slate-200">
            <button
              type="button"
              onClick={() => setReadFilter('all')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                readFilter === 'all' ? 'bg-[#0B1530] text-white' : 'text-[#64748B] hover:text-[#0B1530]'
              }`}
            >
              All ({notifications.length})
            </button>
            <button
              type="button"
              onClick={() => setReadFilter('unread')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                readFilter === 'unread' ? 'bg-[#0B1530] text-white' : 'text-[#64748B] hover:text-[#0B1530]'
              }`}
            >
              Unread ({unreadCount})
            </button>
          </div>
          <span className="text-xs text-[#64748B] tabular-nums">
            Showing {filtered.length} notification{filtered.length === 1 ? '' : 's'}
          </span>
        </div>

        <div className="inline-flex flex-wrap items-center p-1 bg-white rounded-lg border border-slate-200 self-start">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                categoryFilter === cat
                  ? 'bg-[#6D43E8] text-white'
                  : 'text-[#64748B] hover:text-[#0B1530]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <section className="bg-white rounded-xl border border-slate-200/90 shadow-[0_1px_2px_rgba(11,21,48,0.04)] divide-y divide-slate-100 overflow-hidden">
        {filtered.length > 0 ? (
          filtered.map((item) => (
            <div
              key={item.id}
              className={`p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 ${
                !item.read ? 'bg-[#2563EB]/[0.03]' : 'bg-white'
              }`}
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#64748B]">
                  <span className="font-medium text-[#2563EB]">{item.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{item.timeAgo}</span>
                  <span aria-hidden="true">·</span>
                  <span className={!item.read ? 'font-semibold text-[#0B1530]' : 'text-[#64748B]'}>
                    {!item.read ? 'Unread' : 'Read'}
                  </span>
                </div>
                <h2 className="text-sm font-semibold text-[#0B1530] mt-1">{item.title}</h2>
                <p className="text-xs text-[#64748B] mt-1 leading-relaxed">{item.message}</p>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                {!item.read && (
                  <button
                    type="button"
                    onClick={() => onMarkRead(item.id)}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-[#0B1530] hover:bg-slate-50 cursor-pointer whitespace-nowrap"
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
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#2563EB] hover:text-[#1d4ed8] cursor-pointer whitespace-nowrap"
                >
                  <span>Open section</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))
        ) : (
          <div className="p-10 text-center">
            <p className="text-sm font-semibold text-[#0B1530]">No matching notifications</p>
            <p className="text-xs text-[#64748B] mt-1">
              Switch filters to review all task, report, review, and document notifications.
            </p>
            <button
              type="button"
              onClick={() => {
                setReadFilter('all');
                setCategoryFilter('All');
              }}
              className="mt-3 px-3.5 py-2 rounded-lg border border-slate-200 text-xs font-medium text-[#0B1530] hover:bg-[#F5F7FC] cursor-pointer"
            >
              Reset notification filters
            </button>
          </div>
        )}
      </section>
    </div>
  );
};
