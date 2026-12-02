import React, { useEffect, useMemo, useState } from 'react';
import { Award, Filter, Lightbulb, RotateCcw, TrendingUp } from 'lucide-react';
import { usePortalState } from '../../context/PortalStateContext';
import { performanceService } from '../../services/performanceService';
import { UserAvatar } from '../common/UserAvatar';
import { PageHeader } from '../layout/PageHeader';

interface PerformanceViewProps {
  onNavigateDashboard: () => void;
}

type WeekPeriodFilter = 'all' | 'recent' | 'early';

export const PerformanceView: React.FC<PerformanceViewProps> = ({ onNavigateDashboard }) => {
  const { internProfile } = usePortalState();
  const competencies = useMemo(() => performanceService.getInternCompetencies(), []);
  const weeklyScores = useMemo(() => performanceService.getWeeklyScores(), []);
  const reviewerSuggestions = useMemo(() => performanceService.getReviewerSuggestions(), []);

  const [periodFilter, setPeriodFilter] = useState<WeekPeriodFilter>('all');
  const [dimensionFilter, setDimensionFilter] = useState<string>('All');
  const [hoveredWeek, setHoveredWeek] = useState<string>(
    weeklyScores[weeklyScores.length - 1]?.weekLabel ?? 'Wk 6'
  );

  const filteredScores = useMemo(() => {
    if (periodFilter === 'early') return weeklyScores.slice(0, 3);
    if (periodFilter === 'recent') return weeklyScores.slice(3);
    return weeklyScores;
  }, [weeklyScores, periodFilter]);

  useEffect(() => {
    if (
      filteredScores.length > 0 &&
      !filteredScores.some((w) => w.weekLabel === hoveredWeek)
    ) {
      setHoveredWeek(filteredScores[filteredScores.length - 1].weekLabel);
    }
  }, [filteredScores, hoveredWeek]);

  const filteredCompetencies = useMemo(() => {
    if (dimensionFilter === 'All') return competencies;
    return competencies.filter((c) => c.label === dimensionFilter);
  }, [competencies, dimensionFilter]);

  const filteredSuggestions = useMemo(() => {
    if (dimensionFilter === 'All') return reviewerSuggestions;
    return reviewerSuggestions.filter(
      (item) =>
        item.focusArea.toLowerCase().includes(dimensionFilter.toLowerCase()) ||
        dimensionFilter.toLowerCase().includes(item.focusArea.toLowerCase())
    );
  }, [reviewerSuggestions, dimensionFilter]);

  const overallScore = (
    competencies.reduce((sum, item) => sum + item.score, 0) / Math.max(1, competencies.length)
  ).toFixed(1);

  const sortedCompetencies = useMemo(
    () => [...competencies].sort((a, b) => b.score - a.score),
    [competencies]
  );
  const highestComp = sortedCompetencies[0];
  const runnerUpComp = sortedCompetencies[1];

  const periodDelta = useMemo(() => {
    if (filteredScores.length < 2) return '+0.0';
    const diff =
      filteredScores[filteredScores.length - 1].score - filteredScores[0].score;
    return `${diff >= 0 ? '+' : ''}${diff.toFixed(1)}`;
  }, [filteredScores]);

  // Build SVG Line Chart coordinates for filtered weeks
  const chartWidth = 460;
  const chartHeight = 160;
  const padX = 32;
  const padY = 20;
  const minVal = 75;
  const maxVal = 100;

  const linePoints = filteredScores.map((pt, index) => {
    const x =
      filteredScores.length === 1
        ? chartWidth / 2
        : padX + (index / Math.max(1, filteredScores.length - 1)) * (chartWidth - padX * 2);
    const y =
      chartHeight -
      padY -
      ((pt.score - minVal) / (maxVal - minVal)) * (chartHeight - padY * 2);
    return { ...pt, x, y };
  });

  const polylineStr = linePoints.map((p) => `${p.x},${p.y}`).join(' ');
  const areaStr =
    linePoints.length > 0
      ? `${linePoints[0].x},${chartHeight - padY} ${polylineStr} ${
          linePoints[linePoints.length - 1].x
        },${chartHeight - padY}`
      : '';

  // Build 6-Axis Radar SVG coordinates (always displays all 6 rubric dimensions for shape balance)
  const radarCenter = 120;
  const radarRadius = 82;
  const radarAxes = competencies.map((comp, idx) => {
    const angle = (Math.PI * 2 * idx) / competencies.length - Math.PI / 2;
    const ratio = comp.score / comp.maxScore;
    return {
      label: comp.label,
      score: comp.score,
      outerX: radarCenter + radarRadius * Math.cos(angle),
      outerY: radarCenter + radarRadius * Math.sin(angle),
      pointX: radarCenter + radarRadius * ratio * Math.cos(angle),
      pointY: radarCenter + radarRadius * ratio * Math.sin(angle),
      labelX: radarCenter + (radarRadius + 22) * Math.cos(angle),
      labelY: radarCenter + (radarRadius + 16) * Math.sin(angle),
    };
  });

  const radarPolygon = radarAxes.map((a) => `${a.pointX},${a.pointY}`).join(' ');

  const hasActiveFilter = periodFilter !== 'all' || dimensionFilter !== 'All';

  const resetFilters = () => {
    setPeriodFilter('all');
    setDimensionFilter('All');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Performance"
        subtitle="Overall internship score, 6 evaluation dimensions, interactive progression filters, and mentor suggestions."
        breadcrumbSection="Performance"
        onNavigateDashboard={onNavigateDashboard}
      />

      {/* Interactive Filter Toolbar */}
      <section className="bg-white rounded-xl border border-[#E2E6EE] p-4 shadow-[0_1px_2px_rgba(15,23,40,0.03)] flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#667085] mr-1">
            <Filter className="w-3.5 h-3.5 text-[#2554C7]" aria-hidden="true" />
            <span>Timeframe:</span>
          </span>
          {(
            [
              { id: 'all', label: 'All Weeks (1–6)' },
              { id: 'recent', label: 'Weeks 4–6' },
              { id: 'early', label: 'Weeks 1–3' },
            ] as { id: WeekPeriodFilter; label: string }[]
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setPeriodFilter(opt.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                periodFilter === opt.id
                  ? 'bg-[#0F1B38] border-[#0F1B38] text-white'
                  : 'bg-white border-[#E2E6EE] text-[#667085] hover:text-[#0F1728]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <label htmlFor="perf-dimension-filter" className="text-xs font-medium text-[#667085]">
            Competency Focus:
          </label>
          <select
            id="perf-dimension-filter"
            value={dimensionFilter}
            onChange={(e) => setDimensionFilter(e.target.value)}
            className="h-9 px-3 text-xs bg-white border border-[#E2E6EE] rounded-lg text-[#0F1728] focus:outline-none focus:border-[#2554C7] focus:ring-2 focus:ring-[#2554C7]/12"
          >
            <option value="All">All 6 Dimensions</option>
            {competencies.map((comp) => (
              <option key={comp.id} value={comp.label}>
                {comp.label}
              </option>
            ))}
          </select>

          {hasActiveFilter && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E2E6EE] text-xs font-medium text-[#667085] hover:text-[#0F1728] hover:bg-[#F7F8FA] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </section>

      {/* Overall Performance Banner Strip */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-gradient-to-br from-[#F4F7FC] via-white to-white rounded-xl border border-[#D6E0F5] p-5 shadow-[0_1px_2px_rgba(15,23,40,0.03)]">
          <div className="flex items-center justify-between text-xs font-medium text-[#667085]">
            <span>Overall Performance Score</span>
            <Award className="w-4 h-4 text-[#2554C7]" aria-hidden="true" />
          </div>
          <div className="mt-2.5 flex items-baseline gap-2 tabular-nums">
            <span className="text-3xl font-semibold font-mono text-[#0F1728]">{overallScore}</span>
            <span className="text-sm text-[#8A94A6] font-mono">/ 100</span>
          </div>
          <p className="mt-2 text-xs text-[#2554C7] font-medium tabular-nums">
            Period trend: {periodDelta} pts across selected weeks (Sample Data)
          </p>
        </div>

        <div className="bg-white rounded-xl border border-[#E2E6EE] p-5 shadow-[0_1px_2px_rgba(15,23,40,0.03)]">
          <div className="flex items-center justify-between text-xs text-[#667085]">
            <span>Highest Dimension</span>
            <TrendingUp className="w-4 h-4 text-[#127A5A]" aria-hidden="true" />
          </div>
          <div className="mt-2.5 font-display text-xl font-semibold text-[#0F1728] tabular-nums">
            {highestComp?.label} · {highestComp?.score}/100
          </div>
          <p className="mt-2 text-xs text-[#667085]">
            {runnerUpComp
              ? `${runnerUpComp.label} follows closely at ${runnerUpComp.score}/${runnerUpComp.maxScore}`
              : 'All competency dimensions scored'}
          </p>
        </div>

        <div className="bg-white rounded-xl border border-[#E2E6EE] p-5 shadow-[0_1px_2px_rgba(15,23,40,0.03)]">
          <div className="flex items-center justify-between text-xs text-[#667085]">
            <span>Primary Evaluator</span>
          </div>
          <div className="mt-2.5 flex items-center gap-3">
            <UserAvatar
              src={internProfile.mentorAvatarUrl}
              name={internProfile.mentorName}
              sizeClass="w-9 h-9"
            />
            <div>
              <div className="text-sm font-semibold text-[#0F1728]">
                {internProfile.mentorName}
              </div>
              <div className="text-xs text-[#667085]">{internProfile.mentorRole}</div>
            </div>
          </div>
        </div>
      </section>

      {/* Charts Row: Weekly Trend & 6-Axis Radar */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <section className="xl:col-span-7 bg-white rounded-xl border border-[#E2E6EE] p-5 sm:p-6 shadow-[0_1px_2px_rgba(15,23,40,0.03)]">
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#EEF1F6]">
            <div>
              <h2 className="font-display text-base font-semibold text-[#0F1728]">
                Weekly Score Progression
              </h2>
              <p className="text-xs text-[#667085] mt-0.5 tabular-nums">
                {periodFilter === 'all'
                  ? 'Weeks 1–6 evaluation trajectory'
                  : periodFilter === 'recent'
                  ? 'Weeks 4–6 evaluation trajectory'
                  : 'Weeks 1–3 evaluation trajectory'}
              </p>
            </div>
            <div className="text-right text-xs font-mono tabular-nums text-[#2554C7] font-semibold">
              {hoveredWeek}:{' '}
              {filteredScores.find((w) => w.weekLabel === hoveredWeek)?.score.toFixed(1) ?? '—'}
            </div>
          </div>

          <div className="mt-4 overflow-hidden">
            <svg
              viewBox={`-6 0 ${chartWidth + 12} ${chartHeight + 4}`}
              className="w-full h-44 sm:h-48"
              role="img"
              aria-label="Weekly performance score line chart"
            >
              <defs>
                <linearGradient id="vireleoScoreFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#2554C7" stopOpacity="0.16" />
                  <stop offset="100%" stopColor="#2554C7" stopOpacity="0.01" />
                </linearGradient>
              </defs>

              {[80, 85, 90, 95, 100].map((tick) => {
                const y =
                  chartHeight -
                  padY -
                  ((tick - minVal) / (maxVal - minVal)) * (chartHeight - padY * 2);
                return (
                  <g key={tick}>
                    <line
                      x1={padX}
                      x2={chartWidth - padX}
                      y1={y}
                      y2={y}
                      stroke="#E2E6EE"
                      strokeDasharray="3 3"
                    />
                    <text
                      x={4}
                      y={y + 3}
                      fontSize="10"
                      fill="#8A94A6"
                      className="font-mono"
                    >
                      {tick}
                    </text>
                  </g>
                );
              })}

              {areaStr && <polygon points={areaStr} fill="url(#vireleoScoreFill)" />}
              {polylineStr && (
                <polyline
                  fill="none"
                  stroke="#2554C7"
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  points={polylineStr}
                />
              )}

              {linePoints.map((pt) => {
                const isActive = pt.weekLabel === hoveredWeek;
                return (
                  <g
                    key={pt.weekLabel}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredWeek(pt.weekLabel)}
                    onClick={() => setHoveredWeek(pt.weekLabel)}
                  >
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isActive ? 6 : 4}
                      fill={isActive ? '#6D54CF' : '#2554C7'}
                      stroke="#FFFFFF"
                      strokeWidth="2"
                    />
                    <text
                      x={pt.x}
                      y={chartHeight - 2}
                      textAnchor="middle"
                      fontSize="10"
                      fill={isActive ? '#0F1728' : '#667085'}
                      fontWeight={isActive ? '600' : '400'}
                    >
                      {pt.weekLabel}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </section>

        {/* 6-Axis Radar Chart */}
        <section className="xl:col-span-5 bg-white rounded-xl border border-[#E2E6EE] p-5 sm:p-6 shadow-[0_1px_2px_rgba(15,23,40,0.03)] flex flex-col items-center">
          <div className="w-full pb-3 border-b border-[#EEF1F6]">
            <h2 className="font-display text-base font-semibold text-[#0F1728]">
              6-Dimension Competency Radar
            </h2>
            <p className="text-xs text-[#667085] mt-0.5">
              Click any vertex label to highlight that dimension below
            </p>
          </div>

          <div className="w-full flex justify-center overflow-hidden mt-2">
            <svg
              viewBox="-20 -8 280 256"
              className="w-full max-w-[272px] h-56"
              role="img"
              aria-label="Six-axis competency radar chart"
            >
            {[0.5, 0.75, 1].map((scale) => {
              const ringPoints = competencies
                .map((_, idx) => {
                  const angle = (Math.PI * 2 * idx) / competencies.length - Math.PI / 2;
                  const x = radarCenter + radarRadius * scale * Math.cos(angle);
                  const y = radarCenter + radarRadius * scale * Math.sin(angle);
                  return `${x},${y}`;
                })
                .join(' ');
              return (
                <polygon
                  key={scale}
                  points={ringPoints}
                  fill="none"
                  stroke="#E2E6EE"
                  strokeWidth="1"
                />
              );
            })}

            {radarAxes.map((axis) => (
              <line
                key={axis.label}
                x1={radarCenter}
                y1={radarCenter}
                x2={axis.outerX}
                y2={axis.outerY}
                stroke="#E2E6EE"
                strokeWidth="1"
              />
            ))}

            <polygon
              points={radarPolygon}
              fill="#6D54CF"
              fillOpacity="0.16"
              stroke="#6D54CF"
              strokeWidth="2"
            />

            {radarAxes.map((axis) => {
              const isSelected = dimensionFilter === axis.label;
              return (
                <g
                  key={axis.label}
                  className="cursor-pointer"
                  onClick={() =>
                    setDimensionFilter((prev) => (prev === axis.label ? 'All' : axis.label))
                  }
                >
                  <circle
                    cx={axis.pointX}
                    cy={axis.pointY}
                    r={isSelected ? 5 : 3.5}
                    fill={isSelected ? '#6D54CF' : '#2554C7'}
                  />
                  <text
                    x={axis.labelX}
                    y={axis.labelY}
                    textAnchor="middle"
                    fontSize="8.5"
                    fill={isSelected ? '#2554C7' : '#0F1728'}
                    fontWeight={isSelected ? '700' : '500'}
                  >
                    {axis.label.split(' ')[0]}
                  </text>
                </g>
              );
            })}
            </svg>
          </div>
        </section>
      </div>

      {/* Detailed Metrics Grid */}
      <section className="bg-white rounded-xl border border-[#E2E6EE] p-5 sm:p-6 shadow-[0_1px_2px_rgba(15,23,40,0.03)]">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#EEF1F6]">
          <div>
            <h2 className="font-display text-base font-semibold text-[#0F1728]">
              Detailed Competency Breakdown
            </h2>
            <p className="text-xs text-[#667085] mt-0.5">
              Punctuality, Task Completion, Submission Quality, Technical Quality, Communication, and Consistency
            </p>
          </div>
          <span className="text-xs text-[#667085] font-mono tabular-nums">
            Showing {filteredCompetencies.length} of {competencies.length} dimensions
          </span>
        </div>

        <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredCompetencies.map((comp) => (
            <div
              key={comp.id}
              className="rounded-lg bg-[#F7F8FA] border border-[#E2E6EE] p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-[#0F1728]">{comp.label}</span>
                <div className="flex items-center gap-2.5 text-xs tabular-nums">
                  <span className="text-[#127A5A] font-medium">{comp.delta}</span>
                  <span className="font-mono font-semibold text-[#0F1728]">
                    {comp.score} / {comp.maxScore}
                  </span>
                </div>
              </div>
              <div className="mt-2.5 w-full h-2 bg-[#E6EAF2] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#6D54CF] rounded-full"
                  style={{ width: `${(comp.score / comp.maxScore) * 100}%` }}
                />
              </div>
              <p className="mt-2 text-xs text-[#344054] leading-relaxed">{comp.summary}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Reviewer Feedback & Improvement Suggestions */}
      <section className="bg-white rounded-xl border border-[#E2E6EE] p-5 sm:p-6 shadow-[0_1px_2px_rgba(15,23,40,0.03)]">
        <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#EEF1F6]">
          <div>
            <h2 className="font-display text-base font-semibold text-[#0F1728]">
              Reviewer Feedback &amp; Improvement Suggestions
            </h2>
            <p className="text-xs text-[#667085] mt-0.5">
              Actionable coaching notes recorded from recent mentor reviews
            </p>
          </div>
          <Lightbulb className="w-4 h-4 text-[#6D54CF] shrink-0" aria-hidden="true" />
        </div>

        {filteredSuggestions.length > 0 ? (
          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredSuggestions.map((item) => (
              <article
                key={item.id}
                className="rounded-lg border border-[#E2E6EE] p-4 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#667085] tabular-nums">
                  <span className="font-semibold text-[#0F1728]">{item.focusArea}</span>
                  <span className="font-mono text-[11px]">{item.date}</span>
                </div>
                <p className="text-xs text-[#344054] leading-relaxed">{item.feedback}</p>
                <div className="pt-2 border-t border-[#EEF1F6] text-xs">
                  <span className="font-semibold text-[#2554C7]">Suggested Next Action: </span>
                  <span className="text-[#667085]">{item.actionSuggestion}</span>
                </div>
                <div className="text-[11px] text-[#8A94A6]">{item.reviewer}</div>
              </article>
            ))}
          </div>
        ) : (
          <div className="mt-4 rounded-lg border border-[#E2E6EE] bg-[#F7F8FA] p-6 text-center">
            <p className="text-xs font-semibold text-[#0F1728]">
              No specific coaching notes logged under &ldquo;{dimensionFilter}&rdquo;
            </p>
            <button
              type="button"
              onClick={() => setDimensionFilter('All')}
              className="mt-2 text-xs font-medium text-[#2554C7] hover:underline cursor-pointer"
            >
              Show all reviewer suggestions
            </button>
          </div>
        )}
      </section>
    </div>
  );
};
