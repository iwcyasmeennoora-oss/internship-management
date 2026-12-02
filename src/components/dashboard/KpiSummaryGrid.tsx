import React from 'react';
import { Award, CalendarCheck, CheckCircle2, Clock } from 'lucide-react';
import { usePortalState } from '../../context/PortalStateContext';
import { SAMPLE_WEEKLY_ATTENDANCE } from '../../data/samplePortalData';
import { performanceService } from '../../services/performanceService';
import { InternProfile, PortalSectionId } from '../../types/portal';
import { StatusText } from '../common/StatusText';
import { KpiCard } from '../common/SurfaceCard';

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
      className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5"
    >
      {/* 1. Current Internship Week — 12-segment cohort timeline */}
      <KpiCard
        label="Current Internship Week"
        value={String(profile.currentWeek).padStart(2, '0')}
        subValue={`/ ${profile.totalWeeks} weeks`}
        icon={<Clock className="w-4 h-4 text-[#2554C7]" />}
        iconWrapperClass="bg-[#2554C7]/[0.08] border border-[#2554C7]/20"
        status={
          <span className="text-xs font-mono font-semibold text-[#2554C7] tabular-nums">
            {weekPercent}% elapsed
          </span>
        }
        indicator={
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
                      ? 'bg-[#2554C7]'
                      : isCurrent
                        ? 'bg-[#6D54CF] ring-1 ring-[#6D54CF]/35'
                        : 'bg-[#E2E6EE]'
                  }`}
                />
              );
            })}
          </div>
        }
        footer={`Midpoint milestone · Ends ${profile.endDate}`}
        onClick={() => onNavigate('weekly-tasks')}
      />

      {/* 2. Attendance Summary — threshold progress indicator */}
      <KpiCard
        label="Attendance Summary"
        value={`${attendancePct}%`}
        icon={<CalendarCheck className="w-4 h-4 text-[#127A5A]" />}
        iconWrapperClass="bg-[#127A5A]/[0.08] border border-[#127A5A]/20"
        status={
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
        }
        indicator={
          <div className="relative w-full h-2 bg-[#F3F5F9] rounded-full overflow-hidden border border-[#E2E6EE]/80">
            <div
              className="h-full bg-[#127A5A] rounded-full transition-all duration-200"
              style={{ width: `${Math.min(100, Number(attendancePct))}%` }}
            />
            <span
              className="absolute top-0 bottom-0 w-px bg-[#0F1728]/25"
              style={{ left: '90%' }}
              title="90% cohort target"
              aria-hidden="true"
            />
          </div>
        }
        footer={`${daysPresent} / ${daysScheduled} days present · ${attendanceSession.workMode}`}
        onClick={() => onNavigate('attendance')}
      />

      {/* 3. Tasks Completed — split composition indicator */}
      <KpiCard
        label="Tasks Completed"
        value={totalCompleted}
        subValue={`/ ${totalAssigned} tasks`}
        icon={<CheckCircle2 className="w-4 h-4 text-[#2554C7]" />}
        iconWrapperClass="bg-[#2554C7]/[0.08] border border-[#2554C7]/20"
        status={
          <span className="text-xs font-mono font-semibold text-[#0F1728] tabular-nums">
            {completionPct}%
          </span>
        }
        indicator={
          <div className="w-full h-2 bg-[#E2E6EE]/80 rounded-full overflow-hidden flex">
            <div
              className="h-full bg-[#2554C7] transition-all duration-200"
              style={{ width: `${acceptedPortion}%` }}
              title="Accepted tasks"
            />
            {pendingPortion > 0 && (
              <div
                className="h-full bg-[#6D54CF] transition-all duration-200"
                style={{ width: `${pendingPortion}%` }}
                title="Completed awaiting review"
              />
            )}
          </div>
        }
        footer={`${activeAccepted} accepted${activePendingReview > 0 ? ` · ${activePendingReview} in review` : ''} · ${activeTaskList.length - activeCompleted} open`}
        onClick={() => onNavigate('weekly-tasks')}
      />

      {/* 4. Performance Score — muted violet benchmark gauge */}
      <KpiCard
        label="Performance Score"
        value={compositeScore}
        subValue="/ 100"
        icon={<Award className="w-4 h-4 text-[#6D54CF]" />}
        iconWrapperClass="bg-[#6D54CF]/[0.09] border border-[#6D54CF]/20"
        status={
          <span className="text-xs font-mono font-semibold text-[#127A5A] tabular-nums">
            {deltaLabel}
          </span>
        }
        indicator={
          <div className="relative w-full h-2 bg-[#F3F5F9] rounded-full overflow-hidden border border-[#E2E6EE]/80">
            <div
              className="h-full bg-[#6D54CF] rounded-full transition-all duration-200"
              style={{ width: `${Math.min(100, Number(compositeScore))}%` }}
            />
            <span
              className="absolute top-0 bottom-0 w-px bg-[#0F1728]/25"
              style={{ left: '85%' }}
              title="85 pt distinction benchmark"
              aria-hidden="true"
            />
          </div>
        }
        footer="Week 5 evaluation · Mentor verified"
        onClick={() => onNavigate('performance')}
      />
    </section>
  );
};
