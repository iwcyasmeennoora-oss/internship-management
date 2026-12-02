import React from 'react';
import { Award, CalendarCheck, CheckCircle2, Clock } from 'lucide-react';
import { usePortalState } from '../../context/PortalStateContext';
import { InternProfile, PortalSectionId } from '../../types/portal';
import { StatusText } from '../common/StatusText';

interface KpiSummaryGridProps {
  profile: InternProfile;
  onNavigate: (section: PortalSectionId) => void;
}

export const KpiSummaryGrid: React.FC<KpiSummaryGridProps> = ({ profile, onNavigate }) => {
  const { internWeeklyTasks, attendanceSession } = usePortalState();
  const weekPercent = Math.round((profile.currentWeek / profile.totalWeeks) * 100);

  const week6Completed = internWeeklyTasks.filter((t) => t.internMarkedComplete).length;
  const week6Total = internWeeklyTasks.length;
  const totalAssigned = 17 + week6Total;
  const totalCompleted = 17 + week6Completed;
  const completionPct =
    totalAssigned > 0 ? ((totalCompleted / totalAssigned) * 100).toFixed(1) : '0.0';

  return (
    <section aria-label="Internship key metrics" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
      {/* Current Internship Week Card */}
      <button
        type="button"
        onClick={() => onNavigate('weekly-tasks')}
        className="text-left bg-white rounded-xl border border-slate-200/90 p-5 shadow-[0_1px_2px_rgba(11,21,48,0.04)] hover:border-slate-300 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-[#64748B]">Current Internship Week</span>
          <Clock className="w-4 h-4 text-[#2563EB] shrink-0" aria-hidden="true" />
        </div>
        <div className="mt-3 flex items-baseline gap-2 tabular-nums">
          <span className="text-2xl font-semibold text-[#0B1530] font-mono">
            Week {String(profile.currentWeek).padStart(2, '0')}
          </span>
          <span className="text-sm text-[#64748B] font-mono">/ {profile.totalWeeks}</span>
        </div>
        <div className="mt-3 w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-[#2563EB] rounded-full"
            style={{ width: `${weekPercent}%` }}
          />
        </div>
        <p className="mt-2.5 text-xs text-[#64748B] tabular-nums">
          {weekPercent}% cohort timeline · Mid-term Dec 04
        </p>
      </button>

      {/* Attendance Summary Card */}
      <button
        type="button"
        onClick={() => onNavigate('attendance')}
        className="text-left bg-white rounded-xl border border-slate-200/90 p-5 shadow-[0_1px_2px_rgba(11,21,48,0.04)] hover:border-slate-300 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-[#64748B]">Attendance Summary</span>
          <CalendarCheck className="w-4 h-4 text-[#2563EB] shrink-0" aria-hidden="true" />
        </div>
        <div className="mt-3 flex items-baseline justify-between gap-2">
          <span className="text-2xl font-semibold text-[#0B1530] font-mono tabular-nums">
            96.4%
          </span>
          <StatusText
            label={attendanceSession.clockState === 'clocked-in' ? 'Clocked In' : 'On Track'}
            tone="success"
          />
        </div>
        <div className="mt-3 w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
          <div className="h-full bg-emerald-600 rounded-full" style={{ width: '96.4%' }} />
        </div>
        <p className="mt-2.5 text-xs text-[#64748B] tabular-nums">
          27 of 28 days present · {attendanceSession.workMode}
        </p>
      </button>

      {/* Tasks Completed Card */}
      <button
        type="button"
        onClick={() => onNavigate('weekly-tasks')}
        className="text-left bg-white rounded-xl border border-slate-200/90 p-5 shadow-[0_1px_2px_rgba(11,21,48,0.04)] hover:border-slate-300 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-[#64748B]">Tasks Completed</span>
          <CheckCircle2 className="w-4 h-4 text-[#2563EB] shrink-0" aria-hidden="true" />
        </div>
        <div className="mt-3 flex items-baseline gap-2 tabular-nums">
          <span className="text-2xl font-semibold text-[#0B1530] font-mono">
            {totalCompleted}
          </span>
          <span className="text-sm text-[#64748B] font-mono">/ {totalAssigned} assigned</span>
        </div>
        <div className="mt-3 w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
          <div className="h-full bg-[#2563EB] rounded-full" style={{ width: `${completionPct}%` }} />
        </div>
        <p className="mt-2.5 text-xs text-[#64748B] tabular-nums">
          {completionPct}% completion · {week6Total - week6Completed} active in Week 6
        </p>
      </button>

      {/* Performance Score Card */}
      <button
        type="button"
        onClick={() => onNavigate('performance')}
        className="text-left bg-white rounded-xl border border-slate-200/90 p-5 shadow-[0_1px_2px_rgba(11,21,48,0.04)] hover:border-slate-300 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-[#64748B]">Performance Score</span>
          <Award className="w-4 h-4 text-[#6D43E8] shrink-0" aria-hidden="true" />
        </div>
        <div className="mt-3 flex items-baseline gap-2 tabular-nums">
          <span className="text-2xl font-semibold text-[#0B1530] font-mono">91.5</span>
          <span className="text-sm text-[#64748B] font-mono">/ 100</span>
        </div>
        <div className="mt-3 w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
          <div className="h-full bg-[#6D43E8] rounded-full" style={{ width: '91.5%' }} />
        </div>
        <p className="mt-2.5 text-xs text-[#64748B] tabular-nums">
          +2.4 pts vs Week 5 · Mentor evaluated
        </p>
      </button>
    </section>
  );
};
