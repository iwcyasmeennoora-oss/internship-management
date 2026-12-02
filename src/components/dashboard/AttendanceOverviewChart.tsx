import React, { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { PortalSectionId, WeeklyAttendancePoint } from '../../types/portal';
import { ChartContainer } from '../common/SurfaceCard';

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

  const targetLinePct = mode === 'hours' ? (40 / 45) * 100 : 90;

  return (
    <ChartContainer
      title="Attendance Overview"
      subtitle={`Weeks 1–6 · ${totalHours.toFixed(1)} total hours logged across cohort`}
      className="flex-1"
      headerAction={
        <div
          role="tablist"
          aria-label="Attendance chart metric"
          className="inline-flex items-center p-1 bg-[#F3F5F9] rounded-lg border border-[#E2E6EE]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'hours'}
            onClick={() => setMode('hours')}
            className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              mode === 'hours'
                ? 'bg-white text-[#0F1728] shadow-[0_1px_2px_rgba(15,23,40,0.06)] border border-[#E2E6EE]/80'
                : 'text-[#667085] hover:text-[#0F1728]'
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
                ? 'bg-white text-[#0F1728] shadow-[0_1px_2px_rgba(15,23,40,0.06)] border border-[#E2E6EE]/80'
                : 'text-[#667085] hover:text-[#0F1728]'
            }`}
          >
            Attendance %
          </button>
        </div>
      }
      footer={
        <>
          <div className="flex flex-wrap items-center gap-4 text-[#667085]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#2554C7]" aria-hidden="true" />
              Completed Weeks
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#6D54CF]" aria-hidden="true" />
              Current Week (In Progress)
            </span>
          </div>

          <button
            type="button"
            onClick={() => onViewDetails('attendance')}
            className="inline-flex items-center gap-1 font-medium text-[#2554C7] hover:text-[#1D44A6] cursor-pointer whitespace-nowrap"
          >
            <span>Full attendance log</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </>
      }
    >
      {/* Clean Inline Week Readout Strip */}
      <div className="py-3 border-b border-[#EEF1F6] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 text-xs">
          <span className="font-semibold text-[#0F1728]">{selectedPoint.weekLabel}</span>
          <span className="text-[#CBD3E1]" aria-hidden="true">·</span>
          <span className="text-[#667085] tabular-nums">
            {selectedPoint.daysPresent} / {selectedPoint.daysScheduled} days present
          </span>
        </div>
        <div className="flex items-center gap-4 text-xs font-mono tabular-nums">
          <span className="text-[#0F1728] font-semibold">
            {selectedPoint.hoursLogged.toFixed(1)} hrs
            <span className="text-[#667085] font-normal"> / {selectedPoint.targetHours} target</span>
          </span>
          <span className="text-[#CBD3E1]" aria-hidden="true">·</span>
          <span className="text-[#2554C7] font-semibold">
            {selectedPoint.attendanceRate}%
          </span>
        </div>
      </div>

      {/* Responsive Bar Chart with Capacity Tracks */}
      <div className="mt-4 flex-1 flex flex-col justify-end">
        <div className="relative h-56 flex items-end justify-between gap-2.5 sm:gap-4 pt-7 pb-2 pl-7 sm:pl-9 pr-1 border-b border-[#E2E6EE]">
          {/* Horizontal reference grid lines */}
          <div className="absolute inset-x-0 top-7 bottom-2 pointer-events-none flex flex-col justify-between">
            {[100, 75, 50, 25].map((pct) => (
              <div key={pct} className="w-full border-t border-dashed border-[#E2E6EE] relative">
                <span className="-top-2 left-0 absolute text-[10px] font-mono tabular-nums text-[#8A94A6] bg-white pr-1.5">
                  {mode === 'hours' ? `${Math.round((pct / 100) * maxValue)}h` : `${pct}%`}
                </span>
              </div>
            ))}
          </div>

          {/* Target benchmark line */}
          <div
            className="absolute left-7 sm:left-9 right-0 border-t border-[#2554C7]/30 pointer-events-none z-0"
            style={{ bottom: `calc(8px + ${(targetLinePct / 100) * 148}px)` }}
          >
            <span className="hidden sm:inline-block -top-4 right-0 absolute text-[10px] font-mono text-[#2554C7] bg-white px-1">
              {mode === 'hours' ? 'Target 40h' : 'Target 90%'}
            </span>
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
                  className={`text-[11px] font-mono tabular-nums mb-1.5 transition-colors ${
                    isSelected ? 'font-semibold text-[#0F1728]' : 'text-[#667085]'
                  }`}
                >
                  {mode === 'hours' ? `${point.hoursLogged.toFixed(0)}h` : `${point.attendanceRate}%`}
                </span>
                <div className="w-full max-w-[40px] h-[148px] rounded-t-[4px] bg-[#F3F5F9] flex items-end justify-center overflow-hidden">
                  <div
                    className={`w-full rounded-t-[4px] transition-all duration-150 ${
                      isCurrentWeek
                        ? isSelected
                          ? 'bg-[#6D54CF]'
                          : 'bg-[#6D54CF]/80 group-hover:bg-[#6D54CF]'
                        : isSelected
                          ? 'bg-[#2554C7]'
                          : 'bg-[#2554C7]/75 group-hover:bg-[#2554C7]'
                    }`}
                    style={{ height: `${heightPct}%` }}
                  />
                </div>
              </button>
            );
          })}
        </div>

        {/* X-Axis Labels */}
        <div className="flex items-center justify-between gap-2.5 sm:gap-4 pl-7 sm:pl-9 pr-1 pt-2.5">
          {data.map((point) => {
            const isSelected = point.weekNumber === hoveredWeek;
            return (
              <div
                key={point.weekLabel}
                className={`flex-1 text-center text-xs tabular-nums ${
                  isSelected ? 'font-semibold text-[#0F1728]' : 'text-[#667085]'
                }`}
              >
                {point.weekLabel}
              </div>
            );
          })}
        </div>
      </div>
    </ChartContainer>
  );
};
