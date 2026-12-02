import React, { useMemo, useState } from 'react';
import { Check, Download, Search, X } from 'lucide-react';
import { usePortalState } from '../../context/PortalStateContext';
import { SAMPLE_ADMIN_ATTENDANCE } from '../../data/sampleAdminData';
import { AdminAttendanceEntry } from '../../types/admin';
import { isDateRangeValid } from '../../utils/validation';
import { DemoNoticeBanner } from '../common/DemoNoticeBanner';
import { StatusText, StatusTone } from '../common/StatusText';
import { PageHeader } from '../layout/PageHeader';

interface AttendanceManagementViewProps {
  onNavigateDashboard: () => void;
}

const ATT_TONE: Record<AdminAttendanceEntry['status'], StatusTone> = {
  Present: 'success',
  Late: 'warning',
  Absent: 'danger',
  Leave: 'info',
  Holiday: 'neutral',
};

export const AttendanceManagementView: React.FC<AttendanceManagementViewProps> = ({
  onNavigateDashboard,
}) => {
  const {
    adminAttendanceRequests,
    decideAttendanceRequest,
    adminSettings,
    showToast,
    requestConfirm,
  } = usePortalState();

  const [viewMode, setViewMode] = useState<'daily' | 'monthly' | 'requests'>('daily');
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState<string>('All');
  const [batchFilter, setBatchFilter] = useState('All');
  const [dateFrom, setDateFrom] = useState('2026-11-25');
  const [dateTo, setDateTo] = useState('2026-12-01');

  const [decisionReasons, setDecisionReasons] = useState<Record<string, string>>({});
  const [reasonErrors, setReasonErrors] = useState<Record<string, string>>({});

  const dateRangeValid = isDateRangeValid(dateFrom, dateTo);

  const uniqueBatches = useMemo(() => {
    const set = new Set([...adminSettings.batches, ...SAMPLE_ADMIN_ATTENDANCE.map((r) => r.batch)]);
    return ['All', ...Array.from(set)];
  }, [adminSettings.batches]);

  const filteredRecords = useMemo(() => {
    if (!dateRangeValid) return [];
    const q = search.trim().toLowerCase();
    return SAMPLE_ADMIN_ATTENDANCE.filter((rec) => {
      const matchQ = !q || rec.internName.toLowerCase().includes(q);
      const matchDept = deptFilter === 'All' || rec.department === deptFilter;
      const matchBatch = batchFilter === 'All' || rec.batch === batchFilter;
      const matchDate = (!dateFrom || rec.date >= dateFrom) && (!dateTo || rec.date <= dateTo);
      return matchQ && matchDept && matchBatch && matchDate;
    });
  }, [search, deptFilter, batchFilter, dateFrom, dateTo, dateRangeValid]);

  const handleRequestDecision = (id: string, internName: string, decision: 'Approved' | 'Rejected') => {
    const reasonText = (decisionReasons[id] ?? '').trim();
    if (reasonText.length < 10) {
      setReasonErrors((prev) => ({
        ...prev,
        [id]: 'A written reason of at least 10 characters is required before deciding.',
      }));
      showToast('error', 'Enter a written decision reason (min 10 characters).');
      return;
    }

    setReasonErrors((prev) => ({ ...prev, [id]: '' }));

    if (decision === 'Rejected') {
      requestConfirm({
        title: `Reject ${internName}'s Attendance Request?`,
        description: `This marks the request as Rejected with note: "${reasonText}".`,
        confirmLabel: 'Reject Request',
        tone: 'danger',
        onConfirm: () => {
          decideAttendanceRequest(id, 'Rejected', reasonText);
          showToast('info', `Rejected attendance request for ${internName} (Demo).`);
        },
      });
      return;
    }

    decideAttendanceRequest(id, 'Approved', reasonText);
    showToast('success', `Approved attendance request for ${internName} (Demo).`);
  };

  const handleDemoExport = () => {
    if (!dateRangeValid) {
      showToast('error', 'Fix the invalid date range before exporting.');
      return;
    }
    const header = 'Intern,Department,Batch,Date,Check-In,Check-Out,Hours,Mode,Status';
    const rows = filteredRecords.map((r) =>
      [
        r.internName,
        r.department,
        r.batch,
        r.date,
        r.checkIn,
        r.checkOut,
        r.hours.toFixed(1),
        r.mode,
        r.status,
      ].join(',')
    );
    const csvContent = [header, ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'vireleo-attendance-demo-export.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('success', `Exported ${filteredRecords.length} attendance rows to CSV (Demo).`);
  };

  const pendingRequestsCount = adminAttendanceRequests.filter((r) => r.status === 'Pending').length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Attendance Management"
        subtitle="Inspect daily and monthly cohort attendance, resolve leave/correction requests, and export sample CSV logs."
        breadcrumbRoot="VIRELEO Admin"
        breadcrumbSection="Attendance Management"
        onNavigateDashboard={onNavigateDashboard}
        actions={
          <button
            type="button"
            onClick={handleDemoExport}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0B1530] hover:bg-[#111C36] text-white text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV (Demo)</span>
          </button>
        }
      />

      <DemoNoticeBanner message="Intern leave and correction requests submitted from the Intern Portal appear here automatically for Admin approval or rejection." />

      {/* Overview Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200/90 p-4">
          <div className="text-xs text-[#64748B]">Present Today</div>
          <div className="mt-1 text-xl font-semibold font-mono tabular-nums text-emerald-700">2</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200/90 p-4">
          <div className="text-xs text-[#64748B]">Late Check-Ins</div>
          <div className="mt-1 text-xl font-semibold font-mono tabular-nums text-amber-700">1</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200/90 p-4">
          <div className="text-xs text-[#64748B]">Leave / Absent</div>
          <div className="mt-1 text-xl font-semibold font-mono tabular-nums text-[#0B1530]">2</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200/90 p-4">
          <div className="text-xs text-[#64748B]">Pending Requests</div>
          <div className="mt-1 text-xl font-semibold font-mono tabular-nums text-[#6D43E8]">
            {pendingRequestsCount}
          </div>
        </div>
      </div>

      {/* View Mode Tabs */}
      <div className="inline-flex items-center p-1 bg-white rounded-lg border border-slate-200">
        <button
          type="button"
          onClick={() => setViewMode('daily')}
          className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
            viewMode === 'daily' ? 'bg-[#0B1530] text-white' : 'text-[#64748B] hover:text-[#0B1530]'
          }`}
        >
          Daily Records
        </button>
        <button
          type="button"
          onClick={() => setViewMode('monthly')}
          className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
            viewMode === 'monthly' ? 'bg-[#0B1530] text-white' : 'text-[#64748B] hover:text-[#0B1530]'
          }`}
        >
          Monthly Summary
        </button>
        <button
          type="button"
          onClick={() => setViewMode('requests')}
          className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
            viewMode === 'requests' ? 'bg-[#6D43E8] text-white' : 'text-[#64748B] hover:text-[#0B1530]'
          }`}
        >
          Leave &amp; Corrections ({pendingRequestsCount})
        </button>
      </div>

      {viewMode !== 'requests' && (
        <>
          {/* Filters */}
          <div className="bg-white rounded-xl border border-slate-200/90 p-4 space-y-2">
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search intern name..."
                  className="w-full h-9 pl-9 pr-3 text-xs bg-[#F5F7FC] border border-slate-200 rounded-lg text-[#0B1530]"
                />
              </div>

              <select
                aria-label="Filter by department"
                value={deptFilter}
                onChange={(e) => setDeptFilter(e.target.value)}
                className="h-9 px-3 text-xs bg-white border border-slate-200 rounded-lg text-[#0B1530]"
              >
                <option value="All">All Departments</option>
                {adminSettings.departments.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by batch"
                value={batchFilter}
                onChange={(e) => setBatchFilter(e.target.value)}
                className="h-9 px-3 text-xs bg-white border border-slate-200 rounded-lg text-[#0B1530]"
              >
                {uniqueBatches.map((b) => (
                  <option key={b} value={b}>
                    {b === 'All' ? 'All Batches' : b}
                  </option>
                ))}
              </select>

              <div className="flex items-center gap-2 text-xs text-[#64748B]">
                <span>From</span>
                <input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="h-9 px-2 text-xs border border-slate-200 rounded-lg text-[#0B1530]"
                />
                <span>To</span>
                <input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="h-9 px-2 text-xs border border-slate-200 rounded-lg text-[#0B1530]"
                />
              </div>
            </div>

            {!dateRangeValid && (
              <p className="text-xs text-rose-700 font-medium">
                Invalid date range: &ldquo;From&rdquo; date must be on or before &ldquo;To&rdquo; date.
              </p>
            )}
          </div>

          {viewMode === 'daily' ? (
            <section className="bg-white rounded-xl border border-slate-200/90 shadow-[0_1px_2px_rgba(11,21,48,0.04)] overflow-hidden">
              {filteredRecords.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 bg-[#F5F7FC]/70 text-xs font-semibold text-[#64748B]">
                        <th className="py-3 px-5">Intern</th>
                        <th className="py-3 px-4">Department &amp; Batch</th>
                        <th className="py-3 px-4">Date</th>
                        <th className="py-3 px-4">Check-In</th>
                        <th className="py-3 px-4">Check-Out</th>
                        <th className="py-3 px-4 text-right">Hours</th>
                        <th className="py-3 px-5">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {filteredRecords.map((rec) => (
                        <tr key={rec.id} className="hover:bg-[#F5F7FC]/50">
                          <td className="py-3 px-5 font-medium text-[#0B1530] whitespace-nowrap">
                            {rec.internName}
                          </td>
                          <td className="py-3 px-4 text-xs">
                            <div className="text-[#0B1530]">{rec.department}</div>
                            <div className="text-[#64748B] font-mono">{rec.batch}</div>
                          </td>
                          <td className="py-3 px-4 font-mono text-xs tabular-nums text-[#0B1530] whitespace-nowrap">
                            {rec.date}
                          </td>
                          <td className="py-3 px-4 font-mono text-xs tabular-nums text-[#0B1530] whitespace-nowrap">
                            {rec.checkIn}
                          </td>
                          <td className="py-3 px-4 font-mono text-xs tabular-nums text-[#0B1530] whitespace-nowrap">
                            {rec.checkOut}
                          </td>
                          <td className="py-3 px-4 font-mono text-xs tabular-nums text-right text-[#0B1530]">
                            {rec.hours.toFixed(1)}h
                          </td>
                          <td className="py-3 px-5 whitespace-nowrap">
                            <StatusText label={rec.status} tone={ATT_TONE[rec.status]} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="p-10 text-center text-xs text-[#64748B]">
                  No daily attendance records match the current filters.
                </div>
              )}
            </section>
          ) : (
            <section className="bg-white rounded-xl border border-slate-200/90 p-5 sm:p-6 shadow-[0_1px_2px_rgba(11,21,48,0.04)]">
              <h2 className="text-base font-semibold text-[#0B1530] mb-4">
                Monthly Cohort Attendance Aggregation (November 2026)
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                <div className="rounded-lg bg-[#F5F7FC] border border-slate-200/70 p-4">
                  <div className="text-[#64748B]">Frontend Engineering</div>
                  <div className="mt-1 text-xl font-mono font-semibold text-[#0B1530] tabular-nums">
                    95.8%
                  </div>
                  <div className="mt-1 text-[#64748B]">Avg across BATCH-F26-ENG-04</div>
                </div>
                <div className="rounded-lg bg-[#F5F7FC] border border-slate-200/70 p-4">
                  <div className="text-[#64748B]">Platform &amp; Product Systems</div>
                  <div className="mt-1 text-xl font-mono font-semibold text-[#0B1530] tabular-nums">
                    96.4%
                  </div>
                  <div className="mt-1 text-[#64748B]">1 excused exam leave logged</div>
                </div>
                <div className="rounded-lg bg-[#F5F7FC] border border-slate-200/70 p-4">
                  <div className="text-[#64748B]">Data &amp; Quality Tracks</div>
                  <div className="mt-1 text-xl font-mono font-semibold text-[#0B1530] tabular-nums">
                    92.8%
                  </div>
                  <div className="mt-1 text-[#64748B]">1 pending badge correction</div>
                </div>
              </div>
            </section>
          )}
        </>
      )}

      {viewMode === 'requests' && (
        <section className="space-y-4">
          {adminAttendanceRequests.map((req) => (
            <div
              key={req.id}
              className="bg-white rounded-xl border border-slate-200/90 p-5 shadow-[0_1px_2px_rgba(11,21,48,0.04)]"
            >
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-3 border-b border-slate-100">
                <div>
                  <div className="text-xs font-medium text-[#2563EB]">
                    {req.requestType} Request · {req.targetDate}
                  </div>
                  <h3 className="text-sm font-semibold text-[#0B1530] mt-0.5">
                    {req.internName} ·{' '}
                    <span className="font-normal text-[#64748B]">
                      {req.department} ({req.batch})
                    </span>
                  </h3>
                </div>
                <StatusText
                  label={req.status}
                  tone={
                    req.status === 'Approved'
                      ? 'success'
                      : req.status === 'Rejected'
                        ? 'danger'
                        : 'warning'
                  }
                />
              </div>

              <div className="mt-3 text-xs space-y-1.5">
                <p className="text-[#0B1530] font-medium">{req.detail}</p>
                <p className="text-[#64748B]">Intern Reason: {req.reason}</p>
                {req.adminReason && (
                  <p className="text-[#0B1530]">Admin Decision Note: {req.adminReason}</p>
                )}
              </div>

              {req.status === 'Pending' && (
                <div className="mt-4 pt-3 border-t border-slate-100 flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
                  <div className="flex-1">
                    <label
                      htmlFor={`req-reason-${req.id}`}
                      className="block text-[11px] font-medium text-[#64748B] mb-1"
                    >
                      Admin Reason (Min 10 characters required) *
                    </label>
                    <input
                      id={`req-reason-${req.id}`}
                      type="text"
                      value={decisionReasons[req.id] ?? ''}
                      onChange={(e) => {
                        setDecisionReasons((prev) => ({ ...prev, [req.id]: e.target.value }));
                        setReasonErrors((prev) => ({ ...prev, [req.id]: '' }));
                      }}
                      placeholder="Enter verification note or rejection reason..."
                      className="w-full h-9 px-3 text-xs rounded-lg border border-slate-200 text-[#0B1530]"
                    />
                    {reasonErrors[req.id] && (
                      <p className="text-[11px] text-rose-700 mt-1">{reasonErrors[req.id]}</p>
                    )}
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleRequestDecision(req.id, req.internName, 'Approved')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Approve</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRequestDecision(req.id, req.internName, 'Rejected')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-medium cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Reject</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </section>
      )}
    </div>
  );
};
