import React, { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { usePortalState } from '../../context/PortalStateContext';
import { SAMPLE_WEEKLY_ATTENDANCE } from '../../data/samplePortalData';
import { performanceService } from '../../services/performanceService';
import { AdminDepartment, AdminInternPerformanceRow } from '../../types/admin';
import { PageHeader } from '../layout/PageHeader';

interface PerformanceAnalyticsViewProps {
  onNavigateDashboard: () => void;
}

export const PerformanceAnalyticsView: React.FC<PerformanceAnalyticsViewProps> = ({
  onNavigateDashboard,
}) => {
  const { adminInterns, internWeeklyTasks, attendanceSession, adminSettings, showToast } =
    usePortalState();

  const allRows = useMemo<AdminInternPerformanceRow[]>(() => {
    const baselineByInternId = new Map(
      performanceService
        .getAdminPerformanceRows()
        .map((row) => [row.internId ?? row.internName, row])
    );

    const completedTasks = internWeeklyTasks.filter((t) => t.internMarkedComplete).length;
    const totalTasks = internWeeklyTasks.length;
    const liveDanTaskPct =
      17 + totalTasks > 0
        ? Number((((17 + completedTasks) / (17 + totalTasks)) * 100).toFixed(1))
        : 91.0;

    const baseDaysPresent = Math.round(
      SAMPLE_WEEKLY_ATTENDANCE.reduce((sum, w) => sum + w.daysPresent, 0)
    );
    const baseDaysScheduled = SAMPLE_WEEKLY_ATTENDANCE.reduce(
      (sum, w) => sum + w.daysScheduled,
      0
    );
    const liveExtra =
      attendanceSession.clockState === 'clocked-in' ||
      attendanceSession.clockState === 'clocked-out'
        ? 1
        : 0;
    const liveDanAttPct = Number(
      (((baseDaysPresent + liveExtra) / (baseDaysScheduled + liveExtra)) * 100).toFixed(1)
    );

    return adminInterns.map((intern) => {
      const existing = baselineByInternId.get(intern.id);
      if (existing) {
        const isDaniel = intern.id === 'int-101';
        return {
          ...existing,
          internId: intern.id,
          internName: intern.name,
          department: intern.department,
          batch: intern.batch,
          attendanceTrend: isDaniel ? liveDanAttPct : intern.attendanceRate,
          taskCompletion: isDaniel ? liveDanTaskPct : existing.taskCompletion,
          overallScore: intern.overallScore,
        };
      }
      const base = Math.round(intern.overallScore);
      return {
        id: `perf-${intern.id}`,
        internId: intern.id,
        internName: intern.name,
        department: intern.department,
        batch: intern.batch,
        attendanceTrend: intern.attendanceRate,
        taskCompletion: Math.min(100, Math.max(50, base)),
        punctuality: Math.min(100, Math.max(50, Math.round(intern.attendanceRate))),
        submissionQuality: base,
        technicalQuality: base,
        communication: base,
        consistency: base,
        overallScore: intern.overallScore,
      };
    });
  }, [adminInterns, attendanceSession.clockState, internWeeklyTasks]);

  const departmentTabs = useMemo(
    () => [
      'All',
      ...Array.from(
        new Set([...adminSettings.departments, ...allRows.map((r) => r.department)])
      ),
    ],
    [adminSettings.departments, allRows]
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
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#101C36] hover:bg-[#192A4F] text-white text-xs sm:text-sm font-medium cursor-pointer whitespace-nowrap transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>Export Analytics (Demo)</span>
          </button>
        }
      />

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap max-w-full items-center p-1 bg-white rounded-lg border border-[#E8E8E5]">
          {departmentTabs.map((dept) => (
            <button
              key={dept}
              type="button"
              onClick={() => setDeptFilter(dept)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                deptFilter === dept ? 'bg-[#101C36] text-white' : 'text-[#68738A] hover:text-[#17233B]'
              }`}
            >
              {dept === 'All' ? 'All Departments' : dept}
            </button>
          ))}
        </div>

        <div className="inline-flex flex-wrap max-w-full items-center p-1 bg-[#F5F4F0] rounded-lg border border-[#E8E8E5]">
          <button
            type="button"
            onClick={() => setDateWindow('full-cohort')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer transition-colors whitespace-nowrap ${
              dateWindow === 'full-cohort'
                ? 'bg-white text-[#17233B] shadow-xs'
                : 'text-[#68738A] hover:text-[#17233B]'
            }`}
          >
            Full Cohort Term
          </button>
          <button
            type="button"
            onClick={() => setDateWindow('last-30')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer transition-colors whitespace-nowrap ${
              dateWindow === 'last-30'
                ? 'bg-white text-[#17233B] shadow-xs'
                : 'text-[#68738A] hover:text-[#17233B]'
            }`}
          >
            Last 30 Days
          </button>
        </div>
      </div>

      {/* Department & Batch Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-7 bg-white rounded-xl border border-[#E8E8E5] p-5 sm:p-6 shadow-[0_1px_2px_rgba(16,28,54,0.03)]">
          <h2 className="font-display text-base font-semibold text-[#17233B]">
            Department Performance, Attendance &amp; Task Trends
          </h2>
          <p className="text-xs text-[#68738A] mt-0.5 mb-5">
            {dateWindow === 'last-30' ? '30-day rolling snapshot' : 'Cohort cumulative averages'}
          </p>

          <div className="space-y-4">
            {deptAverages.map((d) => (
              <div key={d.department} className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#17233B]">{d.department}</span>
                  <span className="font-mono tabular-nums text-[#68738A]">
                    Score {d.avgScore.toFixed(1)} · Att {d.avgAttendance.toFixed(1)}% · Tasks{' '}
                    {d.avgTasks.toFixed(1)}%
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div className="h-2 bg-[#F0EFEA] rounded-full overflow-hidden">
                    <div className="h-full bg-[#8B78D8]" style={{ width: `${d.avgScore}%` }} />
                  </div>
                  <div className="h-2 bg-[#F0EFEA] rounded-full overflow-hidden">
                    <div className="h-full bg-[#3157C8]" style={{ width: `${d.avgAttendance}%` }} />
                  </div>
                  <div className="h-2 bg-[#F0EFEA] rounded-full overflow-hidden">
                    <div className="h-full bg-[#168568]" style={{ width: `${d.avgTasks}%` }} />
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-5 pt-3 border-t border-[#EFEFE9] flex flex-wrap gap-4 text-[11px] text-[#68738A]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#8B78D8]" /> Performance Score
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#3157C8]" /> Attendance Trend
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#168568]" /> Task Completion Trend
            </span>
          </div>
        </section>

        <section className="lg:col-span-5 bg-white rounded-xl border border-[#E8E8E5] p-5 sm:p-6 shadow-[0_1px_2px_rgba(16,28,54,0.03)]">
          <h2 className="font-display text-base font-semibold text-[#17233B]">Batch Performance</h2>
          <p className="text-xs text-[#68738A] mt-0.5 mb-5">
            Composite score comparison across active &amp; completed cohorts
          </p>

          <div className="space-y-4">
            {batchAverages.map((b) => (
              <div key={b.batch} className="rounded-lg bg-[#FAF9F6] border border-[#E8E8E5] p-3.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono font-semibold text-[#17233B]">{b.batch}</span>
                  <span className="font-mono font-semibold text-[#3157C8] tabular-nums">
                    {b.avgScore.toFixed(1)} / 100
                  </span>
                </div>
                <div className="mt-2 w-full h-1.5 bg-[#E8E8E5] rounded-full overflow-hidden">
                  <div className="h-full bg-[#3157C8]" style={{ width: `${b.avgScore}%` }} />
                </div>
                <p className="mt-1.5 text-[11px] text-[#68738A] tabular-nums">
                  {b.count} sample intern record{b.count === 1 ? '' : 's'}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Performance by Intern Table */}
      <section className="bg-white rounded-xl border border-[#E8E8E5] shadow-[0_1px_2px_rgba(16,28,54,0.03)] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#EFEFE9]">
          <h2 className="font-display text-base font-semibold text-[#17233B]">Performance by Intern</h2>
        </div>
        {rows.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E8E8E5] bg-[#FAF9F6] text-xs font-semibold text-[#68738A]">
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
              <tbody className="divide-y divide-[#EFEFE9] text-xs">
                {rows.map((r) => (
                  <tr key={r.id} className="hover:bg-[#FAF9F6] transition-colors">
                    <td className="py-3 px-5">
                      <div className="font-medium text-sm text-[#17233B]">{r.internName}</div>
                      <div className="text-[#68738A]">
                        {r.department} · <span className="font-mono">{r.batch}</span>
                      </div>
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-[#4D5870]">{r.attendanceTrend.toFixed(1)}%</td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-[#4D5870]">{r.taskCompletion.toFixed(0)}%</td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-[#4D5870]">{r.punctuality}</td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-[#4D5870]">{r.submissionQuality}</td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-[#4D5870]">{r.technicalQuality}</td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-[#4D5870]">{r.communication}</td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-[#4D5870]">{r.consistency}</td>
                    <td className="py-3 px-5 text-right font-mono font-semibold text-[#6F5CC4] tabular-nums">
                      {r.overallScore.toFixed(1)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-8 text-center text-xs text-[#68738A]">
            No performance analytics records match &ldquo;{deptFilter}&rdquo;.
          </div>
        )}
      </section>
    </div>
  );
};
