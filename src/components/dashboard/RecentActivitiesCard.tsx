import React from 'react';
import { ArrowRight } from 'lucide-react';
import { ActivityEvent, PortalSectionId } from '../../types/portal';

interface RecentActivitiesCardProps {
  activities: ActivityEvent[];
  onNavigate: (section: PortalSectionId) => void;
}

export const RecentActivitiesCard: React.FC<RecentActivitiesCardProps> = ({
  activities,
  onNavigate,
}) => {
  return (
    <section className="bg-white rounded-xl border border-slate-200/90 p-5 sm:p-6 shadow-[0_1px_2px_rgba(11,21,48,0.04)] flex flex-col">
      <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-100">
        <div>
          <h3 className="text-base font-semibold text-[#0B1530]">Recent Activities</h3>
          <p className="text-xs text-[#64748B] mt-0.5">
            Latest logged milestones and evaluations
          </p>
        </div>
      </div>

      <ul className="divide-y divide-slate-100 flex-1">
        {activities.map((item) => (
          <li key={item.id}>
            <button
              type="button"
              onClick={() => onNavigate(item.targetSection)}
              className="w-full py-3.5 text-left flex items-start justify-between gap-3 group cursor-pointer hover:bg-[#F5F7FC]/60 -mx-2 px-2 rounded-lg transition-colors"
            >
              <div className="min-w-0">
                <p className="text-sm font-medium text-[#0B1530] group-hover:text-[#2563EB] transition-colors">
                  {item.title}
                </p>
                <p className="text-xs text-[#64748B] mt-0.5 truncate">
                  {item.detail}
                </p>
                <p className="text-[11px] text-slate-400 mt-1 tabular-nums">
                  {item.category} · {item.timestamp}
                </p>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-[#2563EB] shrink-0 mt-0.5 transition-colors" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
};
