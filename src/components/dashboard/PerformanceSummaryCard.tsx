import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { InternProfile, PerformanceCompetency, PortalSectionId } from '../../types/portal';

interface PerformanceSummaryCardProps {
  competencies: PerformanceCompetency[];
  profile: InternProfile;
  onViewPerformance: (section: PortalSectionId) => void;
}

export const PerformanceSummaryCard: React.FC<PerformanceSummaryCardProps> = ({
  competencies,
  profile,
  onViewPerformance,
}) => {
  return (
    <section className="bg-white rounded-xl border border-slate-200/90 p-5 sm:p-6 shadow-[0_1px_2px_rgba(11,21,48,0.04)] flex flex-col">
      <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-100">
        <div>
          <h3 className="text-base font-semibold text-[#0B1530]">Performance Summary</h3>
          <p className="text-xs text-[#64748B] mt-0.5">
            Week 5 competency evaluation · Mentor reviewed
          </p>
        </div>
        <div className="text-right tabular-nums">
          <div className="text-lg font-semibold font-mono text-[#0B1530]">91.5</div>
          <div className="text-[11px] text-emerald-700 font-medium">+2.4 pts</div>
        </div>
      </div>

      <div className="mt-4 space-y-4 flex-1">
        {competencies.map((comp) => (
          <div key={comp.id}>
            <div className="flex items-center justify-between gap-2 text-sm">
              <span className="font-medium text-[#0B1530] truncate">{comp.label}</span>
              <span className="font-mono tabular-nums text-xs font-semibold text-[#0B1530] shrink-0">
                {comp.score} / {comp.maxScore}
              </span>
            </div>
            <div className="mt-1.5 w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full bg-[#6D43E8]"
                style={{ width: `${(comp.score / comp.maxScore) * 100}%` }}
              />
            </div>
            <p className="mt-1 text-xs text-[#64748B] line-clamp-1">{comp.summary}</p>
          </div>
        ))}
      </div>

      <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src={profile.mentorAvatarUrl}
            alt={profile.mentorName}
            referrerPolicy="no-referrer"
            className="w-8 h-8 rounded-md object-cover shrink-0 bg-slate-100"
          />
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#0B1530] truncate">{profile.mentorName}</p>
            <p className="text-[11px] text-[#64748B] truncate">{profile.mentorRole}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onViewPerformance('performance')}
          className="inline-flex items-center gap-1 text-xs font-medium text-[#2563EB] hover:text-[#1d4ed8] cursor-pointer whitespace-nowrap shrink-0"
        >
          <span>Full breakdown</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </section>
  );
};
