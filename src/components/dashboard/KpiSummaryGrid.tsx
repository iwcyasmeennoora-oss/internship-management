import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { usePortalState } from '../../context/PortalStateContext';
import { SAMPLE_WEEKLY_ATTENDANCE } from '../../data/samplePortalData';
import { performanceService } from '../../services/performanceService';
import { InternProfile, PortalSectionId } from '../../types/portal';
import { StatusText } from '../common/StatusText';

interface KpiSummaryGridProps {
  profile: InternProfile;
  onNavigate: (section: PortalSectionId) => void;
}

export const KpiSummaryGrid: React.FC<KpiSummaryGridProps> = ({ profile, onNavigate }) => {
  const { internWeeklyTasks, attendanceSession } = usePortalState();
  const weekPercent = Math.round((profile.currentWeek / profile.totalWeeks) * 100);

  // Dynamic attendance rate & days present from cohort weekly history + active live clock-in session
  const baseDaysPresent = Math.round(
    SAMPLE_WEEKLY_ATTENDANCE.reduce((sum, w) => sum + w.daysPresent, 0)
  );
  const baseDaysScheduled = SAMPLE_WEEKLY_ATTENDANCE.reduce(
    (sum, w) => sum + w.daysScheduled,
    0
  );
  const liveSessionDay =
    attendanceSession.clockState === 'clocked-in' ||
    attendanceSession.clockState === 'clocked-out'
      ? 1
      : 0;
  const daysPresent = baseDaysPresent + liveSessionDay;
  const daysScheduled = baseDaysScheduled + liveSessionDay;
  const attendancePct =
    daysScheduled > 0 ? ((daysPresent / daysScheduled) * 100).toFixed(1) : '0.0';

  // Dynamic task completion combining prior baseline weeks (17 tasks) + current active weekly pack
  const currentWeekTasks = internWeeklyTasks.filter(
    (t) => t.weekNumber === profile.currentWeek
  );
  const activeTaskList = currentWeekTasks.length > 0 ? currentWeekTasks : internWeeklyTasks;
  const activeCompleted = activeTaskList.filter((t) => t.internMarkedComplete).length;
  const activeAccepted = activeTaskList.filter((t) => t.reviewerStatus === 'Accepted').length;
  const totalAssigned = 17 + activeTaskList.length;
  const totalCompleted = 17 + activeCompleted;
  const completionPct =
    totalAssigned > 0 ? ((totalCompleted / totalAssigned) * 100).toFixed(1) : '0.0';

  // Dynamic performance composite score synced with PerformanceSummaryCard & PerformanceView
  const competencies = performanceService.getInternCompetencies();
  const weeklyScores = performanceService.getWeeklyScores();
  const compositeScore = (
    competencies.reduce((sum, item) => sum + item.score, 0) / Math.max(1, competencies.length)
  ).toFixed(1);
  const week5Idx = weeklyScores.findIndex((w) => w.weekLabel === 'Wk 5');
  const deltaNum =
    week5Idx > 0 ? weeklyScores[week5Idx].score - weeklyScores[week5Idx - 1].score : 0;
  const deltaLabel = `${deltaNum >= 0 ? '+' : ''}${deltaNum.toFixed(1)} pts`;

  const activePendingReview = Math.max(0, activeCompleted - activeAccepted);
  const completedRatio =
    totalAssigned > 0 ? Math.round((totalCompleted / totalAssigned) * 100) : 0;
  const acceptedPortion =
    totalAssigned > 0
      ? Math.round(((17 + activeAccepted) / totalAssigned) * 100)
      : 0;
  const pendingPortion = Math.max(0, completedRatio - acceptedPortion);

  return (
    <section
      aria-label="Internship key metrics"
      className="bg-white rounded-lg border border-[#E8E8E5] grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#EFEFE9] overflow-hidden"
    >
      {/* 1. Primary Metric (5 cols): Internship Week & Overall Progress */}
      <button
        type="button"
        onClick={() => onNavigate('weekly-tasks')}
        className="lg:col-span-5 p-5 sm:p-6 text-left flex flex-col justify-between gap-5 hover:bg-[#FAF9F6] transition-colors cursor-pointer group focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#3157C8]"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[#68738A]">
            Internship Week &amp; Overall Progress
          </span>
          <span className="inline-flex items-center gap-1 text-xs font-medium text-[#3157C8] group-hover:underline whitespace-nowrap">
            <span>Week {String(profile.currentWeek).padStart(2, '0')} / {profile.totalWeeks}</span>
            <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
          </span>
        </div>

        <div className="flex items-baseline justify-between gap-4">
          <div className="flex items-baseline gap-2.5 tabular-nums">
            <span className="font-mono text-[38px] sm:text-[44px] leading-none font-semibold tracking-[-0.035em] text-[#17233B]">
              {weekPercent}%
            </span>
            <span className="text-xs font-medium text-[#68738A]">
              elapsed
            </span>
          </div>
          <span className="font-display text-sm font-semibold text-[#3157C8] tabular-nums">
            Week {profile.currentWeek} of {profile.totalWeeks}
          </span>
        </div>

        <div className="space-y-2">
          <div
            className="grid gap-1"
            style={{ gridTemplateColumns: `repeat(${Math.max(1, profile.totalWeeks)}, minmax(0, 1fr))` }}
            aria-label={`Week ${profile.currentWeek} of ${profile.totalWeeks} completed`}
          >
            {Array.from({ length: profile.totalWeeks }, (_, idx) => {
              const wk = idx + 1;
              const isPast = wk < profile.currentWeek;
              const isCurrent = wk === profile.currentWeek;
              return (
                <span
                  key={wk}
                  className={`h-2 rounded-[2px] ${
                    isPast
                      ? 'bg-[#3157C8]'
                      : isCurrent
                        ? 'bg-[#8B78D8] ring-1 ring-[#8B78D8]/40'
                        : 'bg-[#EFEFE9]'
                  }`}
                />
              );
            })}
          </div>
          <p className="font-support text-xs text-[#68738A] tabular-nums">
            Midpoint milestone · Term {profile.startDate} to {profile.endDate}
          </p>
        </div>
      </button>

      {/* 2. Prominent Secondary Metric (4 cols): Attendance Rate */}
      <button
        type="button"
        onClick={() => onNavigate('attendance')}
        className="lg:col-span-4 p-5 sm:p-6 bg-[#FAF9F6]/65 text-left flex flex-col justify-between gap-5 hover:bg-[#FAF9F6] transition-colors cursor-pointer group focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#3157C8]"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[#68738A]">
            Attendance Cadence
          </span>
          <StatusText
            variant="inline"
            label={
              attendanceSession.clockState === 'clocked-in'
                ? 'Clocked In'
                : attendanceSession.clockState === 'clocked-out'
                  ? 'Session Done'
                  : 'On Track'
            }
            tone="success"
          />
        </div>

        <div className="flex items-baseline justify-between gap-2 tabular-nums">
          <span className="font-mono text-[32px] sm:text-[36px] leading-none font-semibold tracking-[-0.03em] text-[#17233B]">
            {attendancePct}%
          </span>
          <span className="text-xs font-mono text-[#68738A]">
            Target 90%
          </span>
        </div>

        <div className="space-y-2">
          <div className="relative w-full h-2 bg-[#EFEFE9] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#168568] rounded-full transition-all duration-200"
              style={{ width: `${Math.min(100, Number(attendancePct))}%` }}
            />
            <span
              className="absolute top-0 bottom-0 w-px bg-[#17233B]/35"
              style={{ left: '90%' }}
              title="90% cohort target"
              aria-hidden="true"
            />
          </div>
          <p className="font-support text-xs text-[#68738A] tabular-nums">
            {daysPresent} / {daysScheduled} days present · {attendanceSession.workMode}
          </p>
        </div>
      </button>

      {/* 3. Compact Supporting Metrics Stack (3 cols): Tasks Completed + Performance */}
      <div className="lg:col-span-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 divide-y sm:divide-y-0 sm:divide-x lg:divide-x-0 lg:divide-y divide-[#EFEFE9]">
        {/* Tasks Completed */}
        <button
          type="button"
          onClick={() => onNavigate('weekly-tasks')}
          className="p-4 sm:p-5 text-left flex flex-col justify-between gap-2.5 hover:bg-[#FAF9F6] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#3157C8]"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#68738A]">Tasks Completed</span>
            <span className="text-xs font-mono font-semibold text-[#3157C8] tabular-nums">
              {completionPct}%
            </span>
          </div>

          <div className="flex items-baseline gap-1.5 tabular-nums">
            <span className="font-mono text-2xl leading-none font-semibold text-[#17233B]">
              {totalCompleted}
            </span>
            <span className="text-xs font-mono text-[#68738A]">/ {totalAssigned}</span>
          </div>

          <div className="space-y-1.5">
            <div className="w-full h-1.5 bg-[#EFEFE9] rounded-full overflow-hidden flex">
              <div
                className="h-full bg-[#3157C8] transition-all duration-200"
                style={{ width: `${acceptedPortion}%` }}
                title="Accepted tasks"
              />
              {pendingPortion > 0 && (
                <div
                  className="h-full bg-[#8B78D8] transition-all duration-200"
                  style={{ width: `${pendingPortion}%` }}
                  title="Completed awaiting review"
                />
              )}
            </div>
            <p className="font-support text-[11px] text-[#68738A] tabular-nums truncate">
              {activeAccepted} accepted
              {activePendingReview > 0 ? ` · ${activePendingReview} in review` : ''} ·{' '}
              {activeTaskList.length - activeCompleted} open
            </p>
          </div>
        </button>

        {/* Performance Score */}
        <button
          type="button"
          onClick={() => onNavigate('performance')}
          className="p-4 sm:p-5 text-left flex flex-col justify-between gap-2.5 hover:bg-[#FAF9F6] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#3157C8]"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#68738A]">Performance Score</span>
            <span className="text-xs font-mono font-semibold text-[#168568] tabular-nums">
              {deltaLabel}
            </span>
          </div>

          <div className="flex items-baseline gap-1.5 tabular-nums">
            <span className="font-mono text-2xl leading-none font-semibold text-[#17233B]">
              {compositeScore}
            </span>
            <span className="text-xs font-mono text-[#68738A]">/ 100</span>
          </div>

          <div className="space-y-1.5">
            <div className="relative w-full h-1.5 bg-[#EFEFE9] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#8B78D8] rounded-full transition-all duration-200"
                style={{ width: `${Math.min(100, Number(compositeScore))}%` }}
              />
              <span
                className="absolute top-0 bottom-0 w-px bg-[#17233B]/35"
                style={{ left: '85%' }}
                title="85 pt distinction benchmark"
                aria-hidden="true"
              />
            </div>
            <p className="font-support text-[11px] text-[#68738A] truncate">
              Week 5 evaluation · Mentor verified
            </p>
          </div>
        </button>
      </div>
    </section>
  );
};
