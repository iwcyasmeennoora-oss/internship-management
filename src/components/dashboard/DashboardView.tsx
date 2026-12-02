import React from 'react';
import { usePortalState } from '../../context/PortalStateContext';
import { SAMPLE_WEEKLY_ATTENDANCE } from '../../data/samplePortalData';
import { performanceService } from '../../services/performanceService';
import { InternProfile, PortalSectionId } from '../../types/portal';
import { PageHeader } from '../layout/PageHeader';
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

  return (
    <div className="space-y-7">
      <PageHeader
        title="Internship Dashboard"
        subtitle="Track your cohort schedule, attendance cadence, sprint deliverables, and mentor evaluation milestones."
        breadcrumbSection="Dashboard"
      />

      <div className="space-y-5">
        <WelcomeBanner profile={profile} onNavigate={onNavigate} />
        <KpiSummaryGrid profile={profile} onNavigate={onNavigate} />
      </div>

      {/* Section 2: Analytics & Competency */}
      <div className="pt-6 border-t border-[#E2E6EE]">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-xs font-semibold uppercase tracking-[0.08em] text-[#667085]">
            Attendance &amp; Performance Analytics
          </h2>
        </div>
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          <div className="xl:col-span-7 flex flex-col">
            <AttendanceOverviewChart
              data={SAMPLE_WEEKLY_ATTENDANCE}
              onViewDetails={onNavigate}
            />
          </div>
          <div className="xl:col-span-5 flex flex-col">
            <PerformanceSummaryCard
              competencies={competencies}
              profile={profile}
              onViewPerformance={onNavigate}
            />
          </div>
        </div>
      </div>

      {/* Section 3: Sprint Execution, Activities & Notices */}
      <div className="pt-6 border-t border-[#E2E6EE]">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-xs font-semibold uppercase tracking-[0.08em] text-[#667085]">
            Sprint Execution &amp; Cohort Updates
          </h2>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-4 flex flex-col">
            <UpcomingTasksCard tasks={internWeeklyTasks} onNavigate={onNavigate} />
          </div>
          <div className="lg:col-span-4 flex flex-col">
            <RecentActivitiesCard activities={activities} onNavigate={onNavigate} />
          </div>
          <div className="lg:col-span-4 flex flex-col">
            <AnnouncementsCard announcements={internAnnouncements} />
          </div>
        </div>
      </div>
    </div>
  );
};
