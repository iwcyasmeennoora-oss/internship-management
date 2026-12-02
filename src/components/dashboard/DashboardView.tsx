import React from 'react';
import {
  SAMPLE_ANNOUNCEMENTS,
  SAMPLE_COMPETENCIES,
  SAMPLE_RECENT_ACTIVITIES,
  SAMPLE_WEEKLY_ATTENDANCE,
  SAMPLE_WEEKLY_TASKS,
} from '../../data/samplePortalData';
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
  return (
    <div className="space-y-6">
      <PageHeader
        title="Internship Dashboard"
        subtitle="Track your cohort schedule, attendance cadence, sprint deliverables, and mentor evaluation milestones."
        breadcrumbSection="Dashboard"
      />

      <WelcomeBanner profile={profile} onNavigate={onNavigate} />

      <KpiSummaryGrid profile={profile} onNavigate={onNavigate} />

      {/* Primary Charts & Performance Summary */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-7 flex flex-col">
          <AttendanceOverviewChart
            data={SAMPLE_WEEKLY_ATTENDANCE}
            onViewDetails={onNavigate}
          />
        </div>
        <div className="xl:col-span-5 flex flex-col">
          <PerformanceSummaryCard
            competencies={SAMPLE_COMPETENCIES}
            profile={profile}
            onViewPerformance={onNavigate}
          />
        </div>
      </div>

      {/* Tasks, Activities, and Announcements */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-4 flex flex-col">
          <UpcomingTasksCard tasks={SAMPLE_WEEKLY_TASKS} onNavigate={onNavigate} />
        </div>
        <div className="lg:col-span-4 flex flex-col">
          <RecentActivitiesCard
            activities={SAMPLE_RECENT_ACTIVITIES}
            onNavigate={onNavigate}
          />
        </div>
        <div className="lg:col-span-4 flex flex-col">
          <AnnouncementsCard announcements={SAMPLE_ANNOUNCEMENTS} />
        </div>
      </div>
    </div>
  );
};
