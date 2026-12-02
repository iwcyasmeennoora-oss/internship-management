import React, { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { usePortalState } from '../../context/PortalStateContext';
import { performanceService } from '../../services/performanceService';
import { AdminDepartment } from '../../types/admin';
import { PageHeader } from '../layout/PageHeader';

interface PerformanceAnalyticsViewProps {
  onNavigateDashboard: () => void;
}

export const PerformanceAnalyticsView: React.FC<PerformanceAnalyticsViewProps> = ({
  onNavigateDashboard,
}) => {
  const { adminSettings, showToast } = usePortalState();
  const allRows = useMemo(() => performanceService.getAdminPerformanceRows(), []);
  const departmentTabs = useMemo(
    () => ['All', ...adminSettings.departments],
    [adminSettings.departments]
  );

  const [deptFilter, setDeptFilter] = useState<'All' | AdminDepartment | string>('All');
  const [dateWindow, setDateWindow] = useState<'last-30' | 'full-cohort'>('full-cohort');

  const rows = useMemo(() => {
    const base =
      deptFilter === 'All' ? allRows : allRows.filter((r) => r.department === deptFilter);
    if (dateWindow === 'last-30') {
      return base.map((r) => ({
        ...r,
        overallScore: Math.min(100, Number((r.overallScore + 0.6).toFixed(1))),
        attendanceTrend: Math.min(100, Number((r.attendanceTrend + 0.5).toFixed(1))),
      }));
    }
    return base;
  }, [allRows, deptFilter, dateWindow]);

  const deptAverages = useMemo(() => {
    const groups: Record<string, { sum: number; count: number; att: number; tasks: number }> = {};
    allRows.forEach((r) => {
      if (!groups[r.department]) {
        groups[r.department] = { sum: 0, count: 0, att: 0, tasks: 0 };
      }
      const boost = dateWindow === 'last-30' ? 0.6 : 0;
      groups[r.department].sum += Math.min(100, r.overallScore + boost);
      groups[r.department].att += Math.min(100, r.attendanceTrend + (dateWindow === 'last-30' ? 0.5 : 0));
      groups[r.department].tasks += r.taskCompletion;
      groups[r.department].count += 1;
    });
    return Object.entries(groups).map(([dept, val]) => ({
      department: dept,
      avgScore: val.sum / val.count,
      avgAttendance: val.att / val.count,
      avgTasks: val.tasks / val.count,
    }));
  }, [allRows, dateWindow]);

  const batchAverages = useMemo(() => {
    const groups: Record<string, { sum: number; count: number }> = {};
    allRows.forEach((r) => {
      if (!groups[r.batch]) groups[r.batch] = { sum: 0, count: 0 };
      groups[r.batch].sum += r.overallScore;
      groups[r.batch].count += 1;
    });
    return Object.entries(groups).map(([batch, val]) => ({
      batch,
      avgScore: val.sum / val.count,
      count: val.count,
    }));
  }, [allRows]);

  const handleExport = () => {
    const header =
      'Intern,Department,Batch,Attendance%,TaskCompletion%,Punctuality,SubmissionQuality,TechnicalQuality,Communication,Consistency,Overall';
    const lines = rows.map((r) =>
      [
        r.internName,
        r.department,
        r.batch,
        r.attendanceTrend.toFixed(1),
        r.taskCompletion.toFixed(1),
        r.punctuality,
        r.submissionQuality,
        r.technicalQuality,
        r.communication,
        r.consistency,
        r.overallScore.toFixed(1),
      ].join(',')
    );
    const blob = new Blob([[header, ...lines].join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'vireleo-performance-analytics-demo.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('success', `Exported ${rows.length} performance analytics rows to CSV (Demo).`);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Performance Analytics"
        subtitle="Intern, department, and batch analytics across attendance, task completion, and all six quality metrics."
        breadcrumbRoot="VIRELEO Admin"
        breadcrumbSection="Performance Analytics"
        onNavigateDashboard={onNavigateDashboard}
        actions={
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0B1530] hover:bg-[#111C36] text-white text-xs sm:text-sm font-medium cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            <span>Export Analytics (Demo)</span>
          </button>
        }
      />

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap items-center p-1 bg-white rounded-lg border border-slate-200">
          {departmentTabs.map((dept) => (
            <button
              key={dept}
              type="button"
              onClick={() => setDeptFilter(dept)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                deptFilter === dept ? 'bg-[#0B1530] text-white' : 'text-[#64748B] hover:text-[#0B1530]'
              }`}
            >
              {dept === 'All' ? 'All Departments' : dept}
            </button>
          ))}
        </div>

        <div className="inline-flex items-center p-1 bg-white rounded-lg border border-slate-200">
          <button
            type="button"
            onClick={() => setDateWindow('full-cohort')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
              dateWindow === 'full-cohort' ? 'bg-[#2563EB] text-white' : 'text-[#64748B]'
            }`}
          >
            Full Cohort Term
          </button>
          <button
            type="button"
            onClick={() => setDateWindow('last-30')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
              dateWindow === 'last-30' ? 'bg-[#2563EB] text-white' : 'text-[#64748B]'
            }`}
          >
            Last 30 Days
          </button>
        </div>
      </div>

      {/* Department & Batch Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-7 bg-white rounded-xl border border-slate-200/90 p-5 sm:p-6 shadow-[0_1px_2px_rgba(11,21,48,0.04)]">
          <h2 className="text-base font-semibold text-[#0B1530]">
            Department Performance, Attendance &amp; Task Trends
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5 mb-5">
            {dateWindow === 'last-30' ? '30-day rolling snapshot' : 'Cohort cumulative averages'}
          </p>

          <div className="space-y-4">
            {deptAverages.map((d) => (
              <div key={d.department} className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#0B1530]">{d.department}</span>
                  <span className="font-mono tabular-nums text-[#64748B]">
                    Score {d.avgScore.toFixed(1)} · Att {d.avgAttendance.toFixed(1)}% · Tasks{' '}
                    {d.avgTasks.toFixed(1)}%
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-[#6D43E8]" style={{ width: `${d.avgScore}%` }} />
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-[#2563EB]" style={{ width: `${d.avgAttendance}%` }} />
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-emerald-600" style={{ width: `${d.avgTasks}%` }} />
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-5 pt-3 border-t border-slate-100 flex flex-wrap gap-4 text-[11px] text-[#64748B]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#6D43E8]" /> Performance Score
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#2563EB]" /> Attendance Trend
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-emerald-600" /> Task Completion Trend
            </span>
          </div>
        </section>

        <section className="lg:col-span-5 bg-white rounded-xl border border-slate-200/90 p-5 sm:p-6 shadow-[0_1px_2px_rgba(11,21,48,0.04)]">
          <h2 className="text-base font-semibold text-[#0B1530]">Batch Performance</h2>
          <p className="text-xs text-[#64748B] mt-0.5 mb-5">
            Composite score comparison across active &amp; completed cohorts
          </p>

          <div className="space-y-4">
            {batchAverages.map((b) => (
              <div key={b.batch} className="rounded-lg bg-[#F5F7FC] border border-slate-200/70 p-3.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono font-semibold text-[#0B1530]">{b.batch}</span>
                  <span className="font-mono font-semibold text-[#2563EB] tabular-nums">
                    {b.avgScore.toFixed(1)} / 100
                  </span>
                </div>
                <div className="mt-2 w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                  <div className="h-full bg-[#2563EB]" style={{ width: `${b.avgScore}%` }} />
                </div>
                <p className="mt-1.5 text-[11px] text-[#64748B] tabular-nums">
                  {b.count} sample intern record{b.count === 1 ? '' : 's'}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Performance by Intern Table */}
      <section className="bg-white rounded-xl border border-slate-200/90 shadow-[0_1px_2px_rgba(11,21,48,0.04)] overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h2 className="text-base font-semibold text-[#0B1530]">Performance by Intern</h2>
        </div>
        {rows.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-[#F5F7FC]/70 text-xs font-semibold text-[#64748B]">
                  <th className="py-3 px-5">Intern</th>
                  <th className="py-3 px-3 text-right">Att%</th>
                  <th className="py-3 px-3 text-right">Tasks%</th>
                  <th className="py-3 px-3 text-right">Punct.</th>
                  <th className="py-3 px-3 text-right">Subm.</th>
                  <th className="py-3 px-3 text-right">Tech</th>
                  <th className="py-3 px-3 text-right">Comm.</th>
                  <th className="py-3 px-3 text-right">Consist.</th>
                  <th className="py-3 px-5 text-right">Overall</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {rows.map((r) => (
                  <tr key={r.id} className="hover:bg-[#F5F7FC]/50">
                    <td className="py-3 px-5">
                      <div className="font-medium text-sm text-[#0B1530]">{r.internName}</div>
                      <div className="text-[#64748B]">
                        {r.department} · {r.batch}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums">{r.attendanceTrend.toFixed(1)}%</td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums">{r.taskCompletion.toFixed(0)}%</td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums">{r.punctuality}</td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums">{r.submissionQuality}</td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums">{r.technicalQuality}</td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums">{r.communication}</td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums">{r.consistency}</td>
                    <td className="py-3 px-5 text-right font-mono font-semibold text-[#6D43E8] tabular-nums">
                      {r.overallScore.toFixed(1)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-8 text-center text-xs text-[#64748B]">
            No performance analytics records match &ldquo;{deptFilter}&rdquo;.
          </div>
        )}
      </section>
    </div>
  );
};
