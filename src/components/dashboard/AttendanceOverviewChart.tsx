import React, { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { PortalSectionId, WeeklyAttendancePoint } from '../../types/portal';

interface AttendanceOverviewChartProps {
  data: WeeklyAttendancePoint[];
  onViewDetails: (section: PortalSectionId) => void;
}

type ChartMetricMode = 'hours' | 'rate';

export const AttendanceOverviewChart: React.FC<AttendanceOverviewChartProps> = ({
  data,
  onViewDetails,
}) => {
  const [mode, setMode] = useState<ChartMetricMode>('hours');
  const [hoveredWeek, setHoveredWeek] = useState<number>(data[data.length - 1]?.weekNumber ?? 6);

  const selectedPoint = data.find((d) => d.weekNumber === hoveredWeek) ?? data[data.length - 1];
  const maxValue = mode === 'hours' ? 45 : 100;
  const totalHours = data.reduce((acc, item) => acc + item.hoursLogged, 0);

  return (
    <section className="bg-white rounded-xl border border-slate-200/90 p-5 sm:p-6 shadow-[0_1px_2px_rgba(11,21,48,0.04)] flex flex-col">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-100">
        <div>
          <h3 className="text-base font-semibold text-[#0B1530]">Attendance Overview</h3>
          <p className="text-xs text-[#64748B] mt-0.5 tabular-nums">
            Weeks 1–6 · {totalHours.toFixed(1)} total hours logged across cohort
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div
            role="tablist"
            aria-label="Attendance chart metric"
            className="inline-flex items-center p-1 bg-[#F5F7FC] rounded-lg border border-slate-200/70"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'hours'}
              onClick={() => setMode('hours')}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                mode === 'hours'
                  ? 'bg-white text-[#0B1530] shadow-sm'
                  : 'text-[#64748B] hover:text-[#0B1530]'
              }`}
            >
              Logged Hours
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'rate'}
              onClick={() => setMode('rate')}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                mode === 'rate'
                  ? 'bg-white text-[#0B1530] shadow-sm'
                  : 'text-[#64748B] hover:text-[#0B1530]'
              }`}
            >
              Attendance %
            </button>
          </div>
        </div>
      </div>

      {/* Selected Week Readout Strip */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 bg-[#F5F7FC] rounded-lg px-4 py-2.5 border border-slate-200/60">
        <div className="flex items-center gap-3 text-xs">
          <span className="font-semibold text-[#0B1530]">{selectedPoint.weekLabel}</span>
          <span className="text-slate-300" aria-hidden="true">|</span>
          <span className="text-[#64748B] tabular-nums">
            {selectedPoint.daysPresent} / {selectedPoint.daysScheduled} days present
          </span>
        </div>
        <div className="flex items-center gap-4 text-xs font-mono tabular-nums">
          <span className="text-[#0B1530] font-semibold">
            {selectedPoint.hoursLogged.toFixed(1)} hrs
            <span className="text-[#64748B] font-normal"> / {selectedPoint.targetHours} target</span>
          </span>
          <span className="text-[#2563EB] font-semibold">
            {selectedPoint.attendanceRate}%
          </span>
        </div>
      </div>

      {/* Responsive Bar Chart */}
      <div className="mt-5 flex-1 flex flex-col justify-end">
        <div className="relative h-52 flex items-end justify-between gap-2 sm:gap-4 pt-6 pb-2 px-1 sm:px-3 border-b border-slate-200">
          {/* Horizontal reference grid lines */}
          <div className="absolute inset-x-0 top-6 bottom-2 pointer-events-none flex flex-col justify-between">
            {[100, 75, 50, 25].map((pct) => (
              <div key={pct} className="w-full border-t border-dashed border-slate-200/70 relative">
                <span className="hidden sm:inline-block -top-2.5 left-0 absolute text-[10px] font-mono tabular-nums text-slate-400 bg-white pr-1">
                  {mode === 'hours' ? `${Math.round((pct / 100) * maxValue)}h` : `${pct}%`}
                </span>
              </div>
            ))}
          </div>

          {data.map((point) => {
            const rawVal = mode === 'hours' ? point.hoursLogged : point.attendanceRate;
            const heightPct = Math.max(6, Math.min(100, (rawVal / maxValue) * 100));
            const isSelected = point.weekNumber === hoveredWeek;
            const isCurrentWeek = point.weekNumber === 6;

            return (
              <button
                key={point.weekLabel}
                type="button"
                onMouseEnter={() => setHoveredWeek(point.weekNumber)}
                onFocus={() => setHoveredWeek(point.weekNumber)}
                onClick={() => setHoveredWeek(point.weekNumber)}
                className="relative z-10 flex-1 h-full flex flex-col items-center justify-end group cursor-pointer focus:outline-none"
                aria-label={`${point.weekLabel}: ${point.hoursLogged} hours, ${point.attendanceRate}% attendance`}
              >
                <span
                  className={`text-[11px] font-mono tabular-nums mb-1.5 transition-opacity ${
                    isSelected ? 'opacity-100 font-semibold text-[#0B1530]' : 'opacity-70 text-[#64748B]'
                  }`}
                >
                  {mode === 'hours' ? `${point.hoursLogged.toFixed(0)}h` : `${point.attendanceRate}%`}
                </span>
                <div className="w-full max-w-[44px] h-[140px] flex items-end justify-center">
                  <div
                    className={`w-full rounded-t-md transition-all duration-150 ${
                      isCurrentWeek
                        ? isSelected
                          ? 'bg-[#6D43E8]'
                          : 'bg-[#6D43E8]/85'
                        : isSelected
                          ? 'bg-[#2563EB]'
                          : 'bg-[#2563EB]/75 group-hover:bg-[#2563EB]'
                    }`}
                    style={{ height: `${heightPct}%` }}
                  />
                </div>
              </button>
            );
          })}
        </div>

        {/* X-Axis Labels */}
        <div className="flex items-center justify-between gap-2 sm:gap-4 px-1 sm:px-3 pt-2.5">
          {data.map((point) => {
            const isSelected = point.weekNumber === hoveredWeek;
            return (
              <div
                key={point.weekLabel}
                className={`flex-1 text-center text-xs tabular-nums ${
                  isSelected ? 'font-semibold text-[#0B1530]' : 'text-[#64748B]'
                }`}
              >
                {point.weekLabel}
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-4 pt-3.5 border-t border-slate-100 flex items-center justify-between text-xs">
        <div className="flex items-center gap-4 text-[#64748B]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#2563EB]" aria-hidden="true" />
            Completed Weeks
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#6D43E8]" aria-hidden="true" />
            Current Week (In Progress)
          </span>
        </div>

        <button
          type="button"
          onClick={() => onViewDetails('attendance')}
          className="inline-flex items-center gap-1 font-medium text-[#2563EB] hover:text-[#1d4ed8] cursor-pointer whitespace-nowrap"
        >
          <span>Full attendance log</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </section>
  );
};
