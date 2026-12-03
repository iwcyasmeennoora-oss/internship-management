import React from 'react';
import { ArrowUpRight, CalendarClock, CheckCircle2 } from 'lucide-react';
import { usePortalState } from '../../context/PortalStateContext';
import { SAMPLE_WEEKLY_ATTENDANCE } from '../../data/samplePortalData';
import { performanceService } from '../../services/performanceService';
import { InternProfile, PortalSectionId } from '../../types/portal';
import { AnnouncementsCard } from './AnnouncementsCard';
import { AttendanceOverviewChart } from './AttendanceOverviewChart';
import { KpiSummaryGrid } from './KpiSummaryGrid';
import { PerformanceSummaryCard } from './PerformanceSummaryCard';
import { RecentActivitiesCard } from './RecentActivitiesCard';
import { UpcomingTasksCard } from './UpcomingTasksCard';
import { WelcomeBanner } from './WelcomeBanner';

interface DashboardViewProps {
  profile: InternProfile;
  onNavigate: (section: PortalSectionId) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({ profile, onNavigate }) => {
  const { internWeeklyTasks, activities, internAnnouncements } = usePortalState();
  const competencies = performanceService.getInternCompetencies();

  const upcomingDeadlines = internWeeklyTasks
    .filter((task) => !task.internMarkedComplete && task.status !== 'Completed')
    .slice(0, 4);

  return (
    <div className="space-y-8">
      {/* Editorial Page Header */}
      <header className="pb-5 border-b border-[#E4E4DE] flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
        <div className="min-w-0 max-w-2xl">
          <p className="text-[11px] font-mono font-semibold uppercase tracking-[0.14em] text-[#3157C8]">
            Internship Workspace
          </p>
          <h1 className="font-display mt-1.5 text-[24px] sm:text-[28px] leading-[1.15] font-semibold tracking-[-0.02em] text-[#17233B]">
            Internship Overview
          </h1>
          <p className="font-support mt-1.5 text-[13.5px] text-[#4D5870] leading-relaxed">
            Your active sprint cadence, attendance consistency, mentor competency score, and upcoming submission cutoffs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs shrink-0">
          <div className="text-left lg:text-right">
            <p className="text-[11px] uppercase tracking-[0.06em] text-[#68738A]">Cohort</p>
            <p className="mt-0.5 font-medium text-[#17233B]">{profile.cohortName}</p>
          </div>
          <div className="hidden sm:block h-7 w-px bg-[#DEDED8]" aria-hidden="true" />
          <div className="text-left lg:text-right tabular-nums">
            <p className="text-[11px] uppercase tracking-[0.06em] text-[#68738A]">Sprint</p>
            <p className="mt-0.5 font-mono font-semibold text-[#17233B]">
              Week {String(profile.currentWeek).padStart(2, '0')} of {profile.totalWeeks}
            </p>
          </div>
        </div>
      </header>

      {/* Executive Top Stack: Asymmetric Hero + Unified Metric Band */}
      <div className="space-y-4">
        <WelcomeBanner profile={profile} onNavigate={onNavigate} />
        <KpiSummaryGrid profile={profile} onNavigate={onNavigate} />
      </div>

      {/* Intentional Two-Column Asymmetric Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start pt-1">
        {/* Main Column: Analytics, Deliverables & Activity Stream */}
        <div className="xl:col-span-8 space-y-9 min-w-0">
          <AttendanceOverviewChart
            data={SAMPLE_WEEKLY_ATTENDANCE}
            onViewDetails={onNavigate}
          />

          <UpcomingTasksCard
            tasks={internWeeklyTasks}
            onNavigate={onNavigate}
          />

          <RecentActivitiesCard
            activities={activities}
            onNavigate={onNavigate}
          />
        </div>

        {/* Secondary Column: Performance Scorecard, Live Deadlines & Cohort Notices */}
        <aside className="xl:col-span-4 space-y-6 min-w-0">
          <PerformanceSummaryCard
            competencies={competencies}
            profile={profile}
            onViewPerformance={onNavigate}
          />

          {/* Upcoming Deadlines Schedule Rail */}
          <section
            aria-label="Upcoming deadlines"
            className="bg-[#FAF9F6] rounded-lg border border-[#E8E8E5] p-5"
          >
            <div className="flex items-start justify-between gap-3 pb-3.5 border-b border-[#E8E8E5]">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <CalendarClock className="w-4 h-4 text-[#3157C8] shrink-0" aria-hidden="true" />
                  <h2 className="font-display text-[15px] font-semibold tracking-[-0.01em] text-[#17233B]">
                    Upcoming Deadlines
                  </h2>
                </div>
                <p className="font-support mt-0.5 text-xs text-[#68738A]">
                  Week {profile.currentWeek} cutoff schedule
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('weekly-tasks')}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#3157C8] hover:text-[#2646A8] cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>Open</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {upcomingDeadlines.length > 0 ? (
              <ul className="divide-y divide-[#E8E8E5]">
                {upcomingDeadlines.map((task) => (
                  <li key={task.id} className="py-3 first:pt-3.5 last:pb-0.5">
                    <button
                      type="button"
                      onClick={() => onNavigate('weekly-tasks')}
                      className="w-full text-left group cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums">
                        <span className="font-semibold text-[#17233B]">
                          {task.dayOfWeek} · {task.dueDate}
                        </span>
                        <span
                          className={
                            task.requirementLevel === 'Mandatory'
                              ? 'text-[#3157C8] font-medium'
                              : 'text-[#68738A]'
                          }
                        >
                          {task.requirementLevel}
                        </span>
                      </div>
                      <p className="mt-1 text-[13px] font-medium text-[#17233B] group-hover:text-[#3157C8] transition-colors leading-snug">
                        {task.title}
                      </p>
                      <p className="mt-0.5 text-[11px] font-mono text-[#68738A] tabular-nums">
                        Cutoff {task.deadlineTime} · {task.track}
                      </p>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="py-5 text-center">
                <CheckCircle2 className="w-5 h-5 text-[#168568] mx-auto" aria-hidden="true" />
                <p className="mt-2 text-xs font-medium text-[#17233B]">
                  No pending sprint cutoffs
                </p>
                <p className="mt-0.5 text-[11.5px] text-[#68738A]">
                  All Week {profile.currentWeek} deliverables are marked complete.
                </p>
              </div>
            )}
          </section>

          <AnnouncementsCard announcements={internAnnouncements} />
        </aside>
      </div>
    </div>
  );
};
