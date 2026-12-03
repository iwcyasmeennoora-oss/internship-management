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

  // SVG coordinate system
  const svgW = 560;
  const svgH = 224;
  const padL = 38;
  const padR = 14;
  const padT = 24;
  const padB = 30;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;
  const baseY = padT + plotH;

  const targetValue = mode === 'hours' ? 40 : 90;
  const targetY = baseY - (targetValue / maxValue) * plotH;
  const yTicks = [100, 75, 50, 25];
  const slotWidth = plotW / Math.max(1, data.length);
  const barWidth = Math.min(36, slotWidth * 0.46);

  return (
    <section
      aria-label="Attendance Overview"
      className="bg-white rounded-lg border border-[#E8E8E5] p-5 sm:p-6 flex flex-col"
    >
      {/* Bespoke Analytical Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-[#EFEFE9]">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5">
            <h2 className="font-display text-[16px] font-semibold tracking-[-0.01em] text-[#17233B]">
              Attendance Overview
            </h2>
            <span className="text-[11px] font-mono tabular-nums text-[#68738A]">
              Weeks 1–{data.length}
            </span>
          </div>
          <p className="font-support mt-0.5 text-xs text-[#68738A] tabular-nums">
            {totalHours.toFixed(1)} total hours logged across cohort
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Attendance chart metric"
          className="inline-flex items-center p-0.5 bg-[#F5F4F0] rounded-md border border-[#E8E8E5] self-start sm:self-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'hours'}
            onClick={() => setMode('hours')}
            className={`px-3 py-1 text-xs font-medium rounded-[5px] transition-colors cursor-pointer whitespace-nowrap ${
              mode === 'hours'
                ? 'bg-white text-[#17233B] border border-[#E8E8E5]'
                : 'text-[#68738A] hover:text-[#17233B] border border-transparent'
            }`}
          >
            Logged Hours
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'rate'}
            onClick={() => setMode('rate')}
            className={`px-3 py-1 text-xs font-medium rounded-[5px] transition-colors cursor-pointer whitespace-nowrap ${
              mode === 'rate'
                ? 'bg-white text-[#17233B] border border-[#E8E8E5]'
                : 'text-[#68738A] hover:text-[#17233B] border border-transparent'
            }`}
          >
            Attendance %
          </button>
        </div>
      </div>

      {/* Inline Selected Week Readout Strip */}
      {selectedPoint && (
        <div className="py-2.5 border-b border-[#EFEFE9] flex flex-wrap items-center justify-between gap-3 bg-[#FAF9F6]/70 -mx-5 sm:-mx-6 px-5 sm:px-6">
          <div className="flex items-center gap-2 text-xs">
            <span className="font-semibold text-[#17233B]">{selectedPoint.weekLabel}</span>
            <span className="text-[#D2D4CE]" aria-hidden="true">·</span>
            <span className="text-[#68738A] tabular-nums">
              {selectedPoint.daysPresent} / {selectedPoint.daysScheduled} days present
            </span>
          </div>
          <div className="flex items-center gap-3.5 text-xs font-mono tabular-nums">
            <span className="text-[#17233B] font-semibold">
              {selectedPoint.hoursLogged.toFixed(1)} hrs
              <span className="text-[#68738A] font-normal"> / {selectedPoint.targetHours} target</span>
            </span>
            <span className="text-[#D2D4CE]" aria-hidden="true">·</span>
            <span className="text-[#3157C8] font-semibold">
              {selectedPoint.attendanceRate}%
            </span>
          </div>
        </div>
      )}

      {/* Responsive SVG Bar Chart */}
      <div className="mt-4">
        <svg
          viewBox={`0 0 ${svgW} ${svgH}`}
          className="w-full h-56 overflow-visible"
          role="img"
          aria-label="Weekly attendance overview chart"
        >
          {/* Y-axis horizontal reference gridlines */}
          {yTicks.map((pct) => {
            const y = baseY - (pct / 100) * plotH;
            const tickLabel =
              mode === 'hours' ? `${Math.round((pct / 100) * maxValue)}h` : `${pct}%`;
            return (
              <g key={pct}>
                <line
                  x1={padL}
                  x2={svgW - padR}
                  y1={y}
                  y2={y}
                  stroke="#EFEFE9"
                  strokeDasharray="3 3"
                />
                <text
                  x={padL - 8}
                  y={y + 3.5}
                  textAnchor="end"
                  fontSize="10.5"
                  fill="#68738A"
                  className="font-mono tabular-nums"
                >
                  {tickLabel}
                </text>
              </g>
            );
          })}

          {/* Baseline axis */}
          <line x1={padL} x2={svgW - padR} y1={baseY} y2={baseY} stroke="#E8E8E5" strokeWidth="1" />

          {/* Target threshold benchmark */}
          <line
            x1={padL}
            x2={svgW - padR}
            y1={targetY}
            y2={targetY}
            stroke="#3157C8"
            strokeOpacity="0.45"
            strokeDasharray="4 3"
          />
          <rect x={svgW - padR - 68} y={targetY - 14} width={68} height={13} fill="#FFFFFF" />
          <text
            x={svgW - padR}
            y={targetY - 4}
            textAnchor="end"
            fontSize="10"
            fontWeight="600"
            fill="#3157C8"
            className="font-mono"
          >
            {mode === 'hours' ? 'Target 40h' : 'Target 90%'}
          </text>

          {/* Bars */}
          {data.map((point, idx) => {
            const rawVal = mode === 'hours' ? point.hoursLogged : point.attendanceRate;
            const ratio = Math.max(0.05, Math.min(1, rawVal / maxValue));
            const barH = ratio * plotH;
            const centerX = padL + slotWidth * idx + slotWidth / 2;
            const x = centerX - barWidth / 2;
            const y = baseY - barH;
            const isSelected = point.weekNumber === hoveredWeek;
            const isCurrentWeek = point.weekNumber === 6;

            const fillColor = isCurrentWeek
              ? isSelected
                ? '#8B78D8'
                : 'rgba(139, 120, 216, 0.78)'
              : isSelected
                ? '#3157C8'
                : 'rgba(49, 87, 200, 0.78)';

            return (
              <g
                key={point.weekLabel}
                tabIndex={0}
                role="button"
                aria-label={`${point.weekLabel}: ${point.hoursLogged} hours, ${point.attendanceRate}% attendance`}
                onMouseEnter={() => setHoveredWeek(point.weekNumber)}
                onFocus={() => setHoveredWeek(point.weekNumber)}
                onClick={() => setHoveredWeek(point.weekNumber)}
                className="cursor-pointer focus:outline-none"
              >
                <rect
                  x={padL + slotWidth * idx}
                  y={padT}
                  width={slotWidth}
                  height={plotH + padB}
                  fill="transparent"
                />

                {isSelected && (
                  <rect
                    x={x - 4}
                    y={padT}
                    width={barWidth + 8}
                    height={plotH}
                    rx={4}
                    fill="#F5F4F0"
                    fillOpacity="0.65"
                  />
                )}

                <rect
                  x={x}
                  y={padT}
                  width={barWidth}
                  height={plotH}
                  rx={3}
                  fill="#F5F4F0"
                />

                <rect
                  x={x}
                  y={y}
                  width={barWidth}
                  height={barH}
                  rx={3}
                  fill={fillColor}
                />

                <text
                  x={centerX}
                  y={y - 6}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight={isSelected ? '600' : '500'}
                  fill={isSelected ? '#17233B' : '#68738A'}
                  className="font-mono tabular-nums"
                >
                  {mode === 'hours' ? `${point.hoursLogged.toFixed(0)}h` : `${point.attendanceRate}%`}
                </text>

                <text
                  x={centerX}
                  y={baseY + 19}
                  textAnchor="middle"
                  fontSize="11.5"
                  fontWeight={isSelected ? '600' : '400'}
                  fill={isSelected ? '#17233B' : '#68738A'}
                >
                  {point.weekLabel}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Footer Legend & Log Action */}
      <div className="mt-4 pt-3.5 border-t border-[#EFEFE9] flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-4 text-[#68738A]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-[2px] bg-[#3157C8]" aria-hidden="true" />
            Completed Weeks
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-[2px] bg-[#8B78D8]" aria-hidden="true" />
            Current Week (In Progress)
          </span>
        </div>

        <button
          type="button"
          onClick={() => onViewDetails('attendance')}
          className="inline-flex items-center gap-1 font-medium text-[#3157C8] hover:text-[#2646A8] cursor-pointer whitespace-nowrap"
        >
          <span>Full attendance log</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </section>
  );
};
