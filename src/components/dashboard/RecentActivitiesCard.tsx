import React from 'react';
import { Activity, ArrowRight } from 'lucide-react';
import { ActivityEvent, PortalSectionId } from '../../types/portal';
import { EmptyState, SectionHeader, SurfaceCard } from '../common/SurfaceCard';

interface RecentActivitiesCardProps {
  activities: ActivityEvent[];
  onNavigate: (section: PortalSectionId) => void;
}

export const RecentActivitiesCard: React.FC<RecentActivitiesCardProps> = ({
  activities,
  onNavigate,
}) => {
  return (
    <SurfaceCard className="flex flex-col flex-1">
      <SectionHeader
        title="Recent Activities"
        description="Latest logged milestones and evaluations"
      />

      {activities.length > 0 ? (
        <ul className="mt-4 flex-1 space-y-1">
          {activities.map((item, idx) => (
            <li key={item.id} className="relative pl-5">
              {idx < activities.length - 1 && (
                <span
                  className="absolute left-[4.5px] top-4 bottom-[-6px] w-px bg-[#E2E6EE]"
                  aria-hidden="true"
                />
              )}
              <span
                className={`absolute left-0 top-3.5 w-2.5 h-2.5 rounded-full border-2 border-white ${
                  idx === 0 ? 'bg-[#2554C7] ring-2 ring-[#2554C7]/20' : 'bg-[#CBD3E1]'
                }`}
                aria-hidden="true"
              />
              <button
                type="button"
                onClick={() => onNavigate(item.targetSection)}
                className="w-full py-2.5 px-2.5 text-left flex items-start justify-between gap-3 group cursor-pointer hover:bg-[#F7F8FA] rounded-lg transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#0F1728] group-hover:text-[#2554C7] transition-colors leading-snug">
                    {item.title}
                  </p>
                  <p className="text-xs text-[#667085] mt-0.5 truncate">
                    {item.detail}
                  </p>
                  <p className="text-[11px] text-[#8A94A6] mt-1 tabular-nums">
                    {item.category} · {item.timestamp}
                  </p>
                </div>
                <ArrowRight className="w-4 h-4 text-[#8A94A6] group-hover:text-[#2554C7] shrink-0 mt-0.5 transition-colors" />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-4 flex-1 flex items-center">
          <EmptyState
            className="w-full"
            icon={<Activity className="w-5 h-5 text-[#667085]" />}
            title="No recent activity"
            description="Your attendance sessions, report reviews, and task updates will appear here."
          />
        </div>
      )}
    </SurfaceCard>
  );
};
