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
    adminInterns,
    adminAttendanceRequests,
    decideAttendanceRequest,
    attendanceSession,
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

  const dailyRecords = useMemo(() => {
    return SAMPLE_ADMIN_ATTENDANCE.map((rec) => {
      if (rec.id !== 'adm-att-1' || attendanceSession.clockState === 'idle') return rec;
      return {
        ...rec,
        checkIn: attendanceSession.clockInLabel ?? rec.checkIn,
        checkOut:
          attendanceSession.clockState === 'clocked-in'
            ? 'Active (Live Demo)'
            : attendanceSession.clockOutLabel ?? rec.checkOut,
        hours:
          attendanceSession.clockState === 'clocked-out'
            ? Number(Math.max(0.1, attendanceSession.lastDurationSeconds / 3600).toFixed(1))
            : rec.hours,
        mode: attendanceSession.workMode,
        status: 'Present' as const,
      };
    });
  }, [attendanceSession]);

  const uniqueBatches = useMemo(() => {
    const set = new Set([...adminSettings.batches, ...dailyRecords.map((r) => r.batch)]);
    return ['All', ...Array.from(set)];
  }, [adminSettings.batches, dailyRecords]);

  const filteredRecords = useMemo(() => {
    if (!dateRangeValid) return [];
    const q = search.trim().toLowerCase();
    return dailyRecords.filter((rec) => {
      const matchQ = !q || rec.internName.toLowerCase().includes(q);
      const matchDept = deptFilter === 'All' || rec.department === deptFilter;
      const matchBatch = batchFilter === 'All' || rec.batch === batchFilter;
      const matchDate = (!dateFrom || rec.date >= dateFrom) && (!dateTo || rec.date <= dateTo);
      return matchQ && matchDept && matchBatch && matchDate;
    });
  }, [dailyRecords, search, deptFilter, batchFilter, dateFrom, dateTo, dateRangeValid]);

  const todaySummary = useMemo(() => {
    const TODAY_DATE = '2026-12-01';
    const activeCohort = adminInterns.filter((i) => i.accountStatus !== 'Deactivated');
    const approvedLeaveIds = new Set(
      adminAttendanceRequests
        .filter(
          (r) =>
            r.requestType === 'Leave' &&
            r.status === 'Approved' &&
            r.targetDate.includes(TODAY_DATE)
        )
        .map((r) => r.internId ?? r.internName)
    );

    let present = 0;
    let late = 0;
    let leaveOrAbsent = 0;

    activeCohort.forEach((intern) => {
      const hasApprovedLeave =
        approvedLeaveIds.has(intern.id) || approvedLeaveIds.has(intern.name);
      const rec = dailyRecords.find(
        (a) => a.date === TODAY_DATE && (a.internId === intern.id || a.internName === intern.name)
      );

      if (intern.id === 'int-101' && attendanceSession.clockState !== 'idle') {
        present += 1;
        return;
      }

      if (hasApprovedLeave || rec?.status === 'Leave' || rec?.status === 'Absent' || !rec) {
        leaveOrAbsent += 1;
      } else if (rec.status === 'Late') {
        late += 1;
      } else if (rec.status === 'Present') {
        present += 1;
      }
    });

    return { present, late, leaveOrAbsent };
  }, [adminInterns, adminAttendanceRequests, dailyRecords, attendanceSession.clockState]);

  const monthlyDeptSummaries = useMemo(() => {
    const matchingInterns = adminInterns.filter((intern) => {
      const matchQ = !search.trim() || intern.name.toLowerCase().includes(search.trim().toLowerCase());
      const matchDept = deptFilter === 'All' || intern.department === deptFilter;
      const matchBatch = batchFilter === 'All' || intern.batch === batchFilter;
      return matchQ && matchDept && matchBatch;
    });

    const groups: Record<
      string,
      { rateSum: number; count: number; batches: Set<string>; approvedLeaves: number; pendingReqs: number }
    > = {};

    matchingInterns.forEach((intern) => {
      if (!groups[intern.department]) {
        groups[intern.department] = {
          rateSum: 0,
          count: 0,
          batches: new Set<string>(),
          approvedLeaves: 0,
          pendingReqs: 0,
        };
      }
      groups[intern.department].rateSum += intern.attendanceRate;
      groups[intern.department].count += 1;
      groups[intern.department].batches.add(intern.batch);
    });

    adminAttendanceRequests.forEach((req) => {
      const group = groups[req.department];
      if (!group) return;
      if (req.requestType === 'Leave' && req.status === 'Approved') {
        group.approvedLeaves += 1;
      }
      if (req.status === 'Pending') {
        group.pendingReqs += 1;
      }
    });

    return Object.entries(groups).map(([department, val]) => ({
      department,
      avgRate: val.count > 0 ? (val.rateSum / val.count).toFixed(1) : '0.0',
      count: val.count,
      batchesLabel: Array.from(val.batches).join(', '),
      approvedLeaves: val.approvedLeaves,
      pendingReqs: val.pendingReqs,
    }));
  }, [adminInterns, adminAttendanceRequests, search, deptFilter, batchFilter]);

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
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#101C36] hover:bg-[#192A4F] text-white text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV (Demo)</span>
          </button>
        }
      />

      <DemoNoticeBanner message="Intern leave and correction requests submitted from the Intern Portal appear here automatically for Admin approval or rejection." />

      {/* Overview Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-[#E8E8E5] p-4 shadow-[0_1px_2px_rgba(16,28,54,0.03)]">
          <div className="text-xs font-medium text-[#68738A]">Present Today</div>
          <div className="mt-1 text-xl font-semibold font-mono tabular-nums text-[#168568]">
            {todaySummary.present}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-[#E8E8E5] p-4 shadow-[0_1px_2px_rgba(16,28,54,0.03)]">
          <div className="text-xs font-medium text-[#68738A]">Late Check-Ins</div>
          <div className="mt-1 text-xl font-semibold font-mono tabular-nums text-[#A87224]">
            {todaySummary.late}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-[#E8E8E5] p-4 shadow-[0_1px_2px_rgba(16,28,54,0.03)]">
          <div className="text-xs font-medium text-[#68738A]">Leave / Absent</div>
          <div className="mt-1 text-xl font-semibold font-mono tabular-nums text-[#17233B]">
            {todaySummary.leaveOrAbsent}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-[#E8E8E5] p-4 shadow-[0_1px_2px_rgba(16,28,54,0.03)]">
          <div className="text-xs font-medium text-[#68738A]">Pending Requests</div>
          <div className="mt-1 text-xl font-semibold font-mono tabular-nums text-[#8B78D8]">
            {pendingRequestsCount}
          </div>
        </div>
      </div>

      {/* View Mode Tabs */}
      <div className="inline-flex flex-wrap items-center p-1 bg-white rounded-lg border border-[#E8E8E5] max-w-full">
        <button
          type="button"
          onClick={() => setViewMode('daily')}
          className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
            viewMode === 'daily' ? 'bg-[#101C36] text-white' : 'text-[#68738A] hover:text-[#17233B]'
          }`}
        >
          Daily Records
        </button>
        <button
          type="button"
          onClick={() => setViewMode('monthly')}
          className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
            viewMode === 'monthly' ? 'bg-[#101C36] text-white' : 'text-[#68738A] hover:text-[#17233B]'
          }`}
        >
          Monthly Summary
        </button>
        <button
          type="button"
          onClick={() => setViewMode('requests')}
          className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
            viewMode === 'requests' ? 'bg-[#101C36] text-white' : 'text-[#68738A] hover:text-[#17233B]'
          }`}
        >
          Leave &amp; Corrections ({pendingRequestsCount})
        </button>
      </div>

      {viewMode !== 'requests' && (
        <>
          {/* Filters */}
          <div className="bg-white rounded-xl border border-[#E8E8E5] p-4 shadow-[0_1px_2px_rgba(16,28,54,0.03)] space-y-2">
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative w-full sm:w-auto sm:flex-1 sm:min-w-[200px]">
                <Search className="w-4 h-4 text-[#68738A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search intern name..."
                  className="w-full h-9 pl-9 pr-3 text-xs bg-[#FAF9F6] border border-[#E8E8E5] rounded-lg text-[#17233B] placeholder:text-[#68738A] focus:outline-none focus:bg-white focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12 transition-colors"
                />
              </div>

              <select
                aria-label="Filter by department"
                value={deptFilter}
                onChange={(e) => setDeptFilter(e.target.value)}
                className="h-9 px-3 text-xs bg-white border border-[#E8E8E5] rounded-lg text-[#17233B] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12 transition-colors"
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
                className="h-9 px-3 text-xs bg-white border border-[#E8E8E5] rounded-lg text-[#17233B] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12 transition-colors"
              >
                {uniqueBatches.map((b) => (
                  <option key={b} value={b}>
                    {b === 'All' ? 'All Batches' : b}
                  </option>
                ))}
              </select>

              <div className="flex flex-wrap items-center gap-2 text-xs text-[#68738A] w-full sm:w-auto">
                <span>From</span>
                <input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="h-9 px-2 text-xs font-mono tabular-nums border border-[#E8E8E5] bg-white rounded-lg text-[#17233B] min-w-0 focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12 transition-colors"
                />
                <span>To</span>
                <input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="h-9 px-2 text-xs font-mono tabular-nums border border-[#E8E8E5] bg-white rounded-lg text-[#17233B] min-w-0 focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12 transition-colors"
                />
              </div>
            </div>

            {!dateRangeValid && (
              <p className="text-xs text-[#B54147] font-medium">
                Invalid date range: &ldquo;From&rdquo; date must be on or before &ldquo;To&rdquo; date.
              </p>
            )}
          </div>

          {viewMode === 'daily' ? (
            <section className="bg-white rounded-xl border border-[#E8E8E5] shadow-[0_1px_2px_rgba(16,28,54,0.03)] overflow-hidden">
              {filteredRecords.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[#E8E8E5] bg-[#FAF9F6] text-xs font-semibold text-[#68738A]">
                        <th className="py-3 px-5">Intern</th>
                        <th className="py-3 px-4">Department &amp; Batch</th>
                        <th className="py-3 px-4">Date</th>
                        <th className="py-3 px-4">Check-In</th>
                        <th className="py-3 px-4">Check-Out</th>
                        <th className="py-3 px-4 text-right">Hours</th>
                        <th className="py-3 px-5">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EFEFE9] text-sm">
                      {filteredRecords.map((rec) => (
                        <tr key={rec.id} className="hover:bg-[#FAF9F6] transition-colors">
                          <td className="py-3 px-5 font-medium text-[#17233B] whitespace-nowrap">
                            {rec.internName}
                          </td>
                          <td className="py-3 px-4 text-xs">
                            <div className="text-[#17233B]">{rec.department}</div>
                            <div className="text-[#68738A] font-mono">{rec.batch}</div>
                          </td>
                          <td className="py-3 px-4 font-mono text-xs tabular-nums text-[#17233B] whitespace-nowrap">
                            {rec.date}
                          </td>
                          <td className="py-3 px-4 font-mono text-xs tabular-nums text-[#17233B] whitespace-nowrap">
                            {rec.checkIn}
                          </td>
                          <td className="py-3 px-4 font-mono text-xs tabular-nums text-[#17233B] whitespace-nowrap">
                            {rec.checkOut}
                          </td>
                          <td className="py-3 px-4 font-mono text-xs tabular-nums text-right text-[#17233B]">
                            {rec.hours.toFixed(1)}h
                          </td>
                          <td className="py-3 px-5 whitespace-nowrap">
                            <StatusText variant="inline" label={rec.status} tone={ATT_TONE[rec.status]} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="p-10 text-center font-support text-xs text-[#68738A]">
                  No daily attendance records match the current filters.
                </div>
              )}
            </section>
          ) : (
            <section className="bg-white rounded-xl border border-[#E8E8E5] p-5 sm:p-6 shadow-[0_1px_2px_rgba(16,28,54,0.03)]">
              <h2 className="font-display text-base font-semibold text-[#17233B] tracking-[-0.015em] mb-4">
                Monthly Cohort Attendance Aggregation
              </h2>
              {monthlyDeptSummaries.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 text-xs">
                  {monthlyDeptSummaries.map((dept) => (
                    <div
                      key={dept.department}
                      className="rounded-lg bg-[#FAF9F6] border border-[#E8E8E5] p-4"
                    >
                      <div className="text-[#68738A] font-medium">{dept.department}</div>
                      <div className="mt-1 text-xl font-mono font-semibold text-[#17233B] tabular-nums">
                        {dept.avgRate}%
                      </div>
                      <div className="mt-1 text-[#68738A] tabular-nums">
                        {dept.count} intern{dept.count === 1 ? '' : 's'} · {dept.batchesLabel}
                      </div>
                      <div className="mt-1 text-[11px] text-[#68738A] tabular-nums">
                        {dept.approvedLeaves} approved leave · {dept.pendingReqs} pending req
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="font-support text-xs text-[#68738A]">
                  No cohort attendance aggregation records match the active filters.
                </p>
              )}
            </section>
          )}
        </>
      )}

      {viewMode === 'requests' && (
        <section className="space-y-4">
          {adminAttendanceRequests.map((req) => (
            <div
              key={req.id}
              className="bg-white rounded-xl border border-[#E8E8E5] p-5 shadow-[0_1px_2px_rgba(16,28,54,0.03)]"
            >
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-3 border-b border-[#EFEFE9]">
                <div>
                  <div className="text-xs font-medium text-[#3157C8] font-mono tabular-nums">
                    {req.requestType} Request · {req.targetDate}
                  </div>
                  <h3 className="font-display text-sm font-semibold text-[#17233B] mt-0.5">
                    {req.internName} ·{' '}
                    <span className="font-sans font-normal text-[#68738A]">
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
                <p className="text-[#17233B] font-medium">{req.detail}</p>
                <p className="font-support text-[#4D5870]">Intern Reason: {req.reason}</p>
                {req.adminReason && (
                  <p className="text-[#17233B]">Admin Decision Note: {req.adminReason}</p>
                )}
              </div>

              {req.status === 'Pending' && (
                <div className="mt-4 pt-3 border-t border-[#EFEFE9] flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
                  <div className="flex-1">
                    <label
                      htmlFor={`req-reason-${req.id}`}
                      className="block text-[11px] font-medium text-[#68738A] mb-1"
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
                      className="w-full h-9 px-3 text-xs rounded-lg border border-[#E8E8E5] bg-white text-[#17233B] placeholder:text-[#68738A] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12 transition-colors"
                    />
                    {reasonErrors[req.id] && (
                      <p className="text-[11px] text-[#B54147] mt-1">{reasonErrors[req.id]}</p>
                    )}
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleRequestDecision(req.id, req.internName, 'Approved')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#168568] hover:bg-[#126E55] text-white text-xs font-medium cursor-pointer transition-colors whitespace-nowrap"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Approve</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRequestDecision(req.id, req.internName, 'Rejected')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#C44F55] hover:bg-[#AA3E44] text-white text-xs font-medium cursor-pointer transition-colors whitespace-nowrap"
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
