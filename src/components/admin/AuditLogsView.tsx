import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { AuditLogEntry } from '../../types/admin';
import { PageHeader } from '../layout/PageHeader';

interface AuditLogsViewProps {
  logs: AuditLogEntry[];
  onNavigateDashboard: () => void;
}

const ACTION_CATEGORIES = [
  'All Actions',
  'Trial',
  'Document',
  'Daily Report',
  'Weekly Submission',
  'Weekly Task',
  'Intern',
  'Attendance',
  'Announcement',
  'Learning Resource',
  'Settings',
] as const;

export const AuditLogsView: React.FC<AuditLogsViewProps> = ({
  logs,
  onNavigateDashboard,
}) => {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All Actions');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return logs.filter((log) => {
      const actionLower = log.action.toLowerCase();
      const descLower = log.description.toLowerCase();
      const catLower = categoryFilter.toLowerCase();
      const matchesCategory =
        categoryFilter === 'All Actions' ||
        actionLower.includes(catLower) ||
        descLower.includes(catLower) ||
        (categoryFilter === 'Weekly Task' &&
          (actionLower.includes('task pack') || descLower.includes('task pack')));
      const matchesSearch =
        !q ||
        actionLower.includes(q) ||
        log.actor.toLowerCase().includes(q) ||
        log.relatedRecord.toLowerCase().includes(q) ||
        descLower.includes(q);
      return matchesCategory && matchesSearch;
    });
  }, [logs, search, categoryFilter]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Audit Logs"
        subtitle="Chronological administrative actions showing actors, related records, and previous/updated values."
        breadcrumbRoot="VIRELEO Admin"
        breadcrumbSection="Audit Logs"
        onNavigateDashboard={onNavigateDashboard}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter audit logs by action category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="h-9 px-3 text-xs bg-white border border-[#E8E8E5] rounded-lg text-[#17233B] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12 transition-colors"
            >
              {ACTION_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-[#68738A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter action, actor, or record..."
                className="w-full h-9 pl-9 pr-3 text-xs bg-white border border-[#E8E8E5] rounded-lg text-[#17233B] placeholder:text-[#68738A] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12 transition-colors"
              />
            </div>
          </div>
        }
      />

      <section className="bg-white rounded-xl border border-[#E8E8E5] shadow-[0_1px_2px_rgba(16,28,54,0.03)] overflow-hidden">
        {filtered.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E8E8E5] bg-[#FAF9F6] text-xs font-semibold text-[#68738A]">
                  <th className="py-3 px-5">Action &amp; Actor</th>
                  <th className="py-3 px-4">Related Record</th>
                  <th className="py-3 px-4">Date &amp; Time</th>
                  <th className="py-3 px-4">Description</th>
                  <th className="py-3 px-5">Previous &rarr; Updated</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFEFE9] text-xs">
                {filtered.map((log) => (
                  <tr key={log.id} className="hover:bg-[#FAF9F6] transition-colors">
                    <td className="py-3.5 px-5 whitespace-nowrap">
                      <div className="font-semibold text-[#17233B]">{log.action}</div>
                      <div className="text-[#68738A] mt-0.5">{log.actor}</div>
                    </td>
                    <td className="py-3.5 px-4 font-medium text-[#17233B]">
                      {log.relatedRecord}
                    </td>
                    <td className="py-3.5 px-4 font-mono tabular-nums text-[#68738A] whitespace-nowrap">
                      {log.timestamp}
                    </td>
                    <td className="font-support py-3.5 px-4 text-[#4D5870] min-w-[220px]">
                      {log.description}
                    </td>
                    <td className="py-3.5 px-5 font-mono tabular-nums whitespace-nowrap">
                      <div className="text-[#68738A]">{log.previousValue}</div>
                      <div className="text-[#3157C8] font-medium mt-0.5">{log.updatedValue}</div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-10 text-center text-xs text-[#68738A] space-y-2">
            <p>No audit log entries match your current filter or search.</p>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setCategoryFilter('All Actions');
              }}
              className="px-3.5 py-1.5 rounded-lg border border-[#E8E8E5] bg-white text-[#17233B] font-medium hover:bg-[#FAF9F6] cursor-pointer transition-colors whitespace-nowrap"
            >
              Reset Audit Filters
            </button>
          </div>
        )}
      </section>
    </div>
  );
};
