import React from 'react';
import { Activity, ArrowRight } from 'lucide-react';
import { ActivityEvent, PortalSectionId } from '../../types/portal';
import { EmptyState } from '../common/SurfaceCard';

interface RecentActivitiesCardProps {
  activities: ActivityEvent[];
  onNavigate: (section: PortalSectionId) => void;
}

export const RecentActivitiesCard: React.FC<RecentActivitiesCardProps> = ({
  activities,
  onNavigate,
}) => {
  return (
    <section aria-label="Recent activity" className="flex flex-col">
      {/* Unboxed Editorial Header */}
      <div className="pb-3 border-b border-[#DEDED8]">
        <h2 className="font-display text-[15px] font-semibold tracking-[-0.01em] text-[#17233B]">
          Recent Activity
        </h2>
        <p className="font-support mt-0.5 text-xs text-[#68738A]">
          Chronological log of attendance sessions, report reviews, and sprint evaluations
        </p>
      </div>

      {activities.length > 0 ? (
        <ul className="divide-y divide-[#E4E4DE]">
          {activities.map((item, idx) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => onNavigate(item.targetSection)}
                className="w-full py-3.5 px-3 -mx-3 text-left flex items-start justify-between gap-4 group cursor-pointer hover:bg-white/80 rounded-md transition-colors"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <span
                    className={`mt-0.5 text-[11px] font-mono tabular-nums font-semibold shrink-0 ${
                      idx === 0 ? 'text-[#3157C8]' : 'text-[#8C95A8]'
                    }`}
                  >
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <p className="text-sm font-medium text-[#17233B] group-hover:text-[#3157C8] transition-colors leading-snug">
                        {item.title}
                      </p>
                    </div>
                    <p className="font-support text-xs text-[#68738A] mt-0.5 truncate">
                      {item.detail}
                    </p>
                    <p className="text-[11px] font-mono text-[#7D879C] mt-1 tabular-nums">
                      {item.category} · {item.timestamp}
                    </p>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-[#8C95A8] group-hover:text-[#3157C8] shrink-0 mt-1 transition-colors" />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-4">
          <EmptyState
            className="w-full"
            icon={<Activity className="w-5 h-5 text-[#68738A]" />}
            title="No recent activity"
            description="Your attendance sessions, report reviews, and task updates will appear here."
          />
        </div>
      )}
    </section>
  );
};
