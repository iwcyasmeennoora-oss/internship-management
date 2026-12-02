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
        <ul className="mt-3 flex-1 divide-y divide-[#EFEFE9]">
          {activities.map((item, idx) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => onNavigate(item.targetSection)}
                className="w-full py-3 px-2 -mx-2 text-left flex items-start justify-between gap-3 group cursor-pointer hover:bg-[#FAF9F6] rounded-lg transition-colors"
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <span
                    className={`mt-1 text-[11px] font-mono tabular-nums font-semibold shrink-0 ${
                      idx === 0 ? 'text-[#3157C8]' : 'text-[#8C95A8]'
                    }`}
                  >
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#17233B] group-hover:text-[#3157C8] transition-colors leading-snug">
                      {item.title}
                    </p>
                    <p className="font-support text-xs text-[#68738A] mt-0.5 truncate">
                      {item.detail}
                    </p>
                    <p className="text-[11px] text-[#7D879C] mt-1 tabular-nums">
                      {item.category} · {item.timestamp}
                    </p>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-[#8C95A8] group-hover:text-[#3157C8] shrink-0 mt-0.5 transition-colors" />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-4 flex-1 flex items-center">
          <EmptyState
            className="w-full"
            icon={<Activity className="w-5 h-5 text-[#68738A]" />}
            title="No recent activity"
            description="Your attendance sessions, report reviews, and task updates will appear here."
          />
        </div>
      )}
    </SurfaceCard>
  );
};
