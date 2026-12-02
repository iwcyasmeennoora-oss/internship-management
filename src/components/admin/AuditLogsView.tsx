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
              className="h-9 px-3 text-xs bg-white border border-[#E2E6EE] rounded-lg text-[#0F1728] focus:outline-none focus:border-[#2554C7] focus:ring-2 focus:ring-[#2554C7]/12 transition-colors"
            >
              {ACTION_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-[#8A94A6] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter action, actor, or record..."
                className="w-full h-9 pl-9 pr-3 text-xs bg-white border border-[#E2E6EE] rounded-lg text-[#0F1728] placeholder:text-[#8A94A6] focus:outline-none focus:border-[#2554C7] focus:ring-2 focus:ring-[#2554C7]/12 transition-colors"
              />
            </div>
          </div>
        }
      />

      <section className="bg-white rounded-xl border border-[#E2E6EE] shadow-[0_1px_2px_rgba(15,23,40,0.03)] overflow-hidden">
        {filtered.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E6EE] bg-[#F3F5F9]/80 text-xs font-semibold text-[#667085]">
                  <th className="py-3 px-5">Action &amp; Actor</th>
                  <th className="py-3 px-4">Related Record</th>
                  <th className="py-3 px-4">Date &amp; Time</th>
                  <th className="py-3 px-4">Description</th>
                  <th className="py-3 px-5">Previous &rarr; Updated</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF1F6] text-xs">
                {filtered.map((log) => (
                  <tr key={log.id} className="hover:bg-[#F7F8FA] transition-colors">
                    <td className="py-3.5 px-5 whitespace-nowrap">
                      <div className="font-semibold text-[#0F1728]">{log.action}</div>
                      <div className="text-[#667085] mt-0.5">{log.actor}</div>
                    </td>
                    <td className="py-3.5 px-4 font-medium text-[#0F1728]">
                      {log.relatedRecord}
                    </td>
                    <td className="py-3.5 px-4 font-mono tabular-nums text-[#667085] whitespace-nowrap">
                      {log.timestamp}
                    </td>
                    <td className="py-3.5 px-4 text-[#344054] min-w-[220px]">
                      {log.description}
                    </td>
                    <td className="py-3.5 px-5 font-mono tabular-nums whitespace-nowrap">
                      <div className="text-[#667085]">{log.previousValue}</div>
                      <div className="text-[#2554C7] font-medium mt-0.5">{log.updatedValue}</div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-10 text-center text-xs text-[#667085] space-y-2">
            <p>No audit log entries match your current filter or search.</p>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setCategoryFilter('All Actions');
              }}
              className="px-3.5 py-1.5 rounded-lg border border-[#E2E6EE] bg-white text-[#0F1728] font-medium hover:bg-[#F7F8FA] cursor-pointer transition-colors whitespace-nowrap"
            >
              Reset Audit Filters
            </button>
          </div>
        )}
      </section>
    </div>
  );
};
