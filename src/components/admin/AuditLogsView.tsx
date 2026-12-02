import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { AuditLogEntry } from '../../types/admin';
import { PageHeader } from '../layout/PageHeader';

interface AuditLogsViewProps {
  logs: AuditLogEntry[];
  onNavigateDashboard: () => void;
}

export const AuditLogsView: React.FC<AuditLogsViewProps> = ({
  logs,
  onNavigateDashboard,
}) => {
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return logs;
    return logs.filter(
      (log) =>
        log.action.toLowerCase().includes(q) ||
        log.actor.toLowerCase().includes(q) ||
        log.relatedRecord.toLowerCase().includes(q) ||
        log.description.toLowerCase().includes(q)
    );
  }, [logs, search]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Audit Logs"
        subtitle="Chronological administrative actions showing actors, related records, and previous/updated values."
        breadcrumbRoot="VIRELEO Admin"
        breadcrumbSection="Audit Logs"
        onNavigateDashboard={onNavigateDashboard}
        actions={
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter action, actor, or record..."
              className="w-full h-9 pl-9 pr-3 text-xs bg-white border border-slate-200 rounded-lg text-[#0B1530]"
            />
          </div>
        }
      />

      <section className="bg-white rounded-xl border border-slate-200/90 shadow-[0_1px_2px_rgba(11,21,48,0.04)] overflow-hidden">
        {filtered.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-[#F5F7FC]/70 text-xs font-semibold text-[#64748B]">
                  <th className="py-3 px-5">Action &amp; Actor</th>
                  <th className="py-3 px-4">Related Record</th>
                  <th className="py-3 px-4">Date &amp; Time</th>
                  <th className="py-3 px-4">Description</th>
                  <th className="py-3 px-5">Previous &rarr; Updated</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filtered.map((log) => (
                  <tr key={log.id} className="hover:bg-[#F5F7FC]/50">
                    <td className="py-3.5 px-5 whitespace-nowrap">
                      <div className="font-semibold text-[#0B1530]">{log.action}</div>
                      <div className="text-[#64748B] mt-0.5">{log.actor}</div>
                    </td>
                    <td className="py-3.5 px-4 font-medium text-[#0B1530]">
                      {log.relatedRecord}
                    </td>
                    <td className="py-3.5 px-4 font-mono tabular-nums text-[#64748B] whitespace-nowrap">
                      {log.timestamp}
                    </td>
                    <td className="py-3.5 px-4 text-[#64748B] min-w-[220px]">
                      {log.description}
                    </td>
                    <td className="py-3.5 px-5 font-mono whitespace-nowrap">
                      <div className="text-slate-500">{log.previousValue}</div>
                      <div className="text-[#2563EB] font-medium mt-0.5">{log.updatedValue}</div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-10 text-center text-xs text-[#64748B]">
            No audit log entries match your search.
          </div>
        )}
      </section>
    </div>
  );
};
