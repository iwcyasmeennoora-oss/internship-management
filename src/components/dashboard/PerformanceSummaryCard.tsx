import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { performanceService } from '../../services/performanceService';
import { InternProfile, PerformanceCompetency, PortalSectionId } from '../../types/portal';
import { UserAvatar } from '../common/UserAvatar';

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
  const compositeScore = (
    competencies.reduce((sum, item) => sum + item.score, 0) / Math.max(1, competencies.length)
  ).toFixed(1);
  const weeklyScores = performanceService.getWeeklyScores();
  const week5Idx = weeklyScores.findIndex((w) => w.weekLabel === 'Wk 5');
  const deltaNum =
    week5Idx > 0 ? weeklyScores[week5Idx].score - weeklyScores[week5Idx - 1].score : 0;
  const deltaLabel = `${deltaNum >= 0 ? '+' : ''}${deltaNum.toFixed(1)} pts`;

  return (
    <section
      aria-label="Performance Summary"
      className="bg-white rounded-lg border border-[#E8E8E5] p-5 flex flex-col"
    >
      {/* Header & Composite Score */}
      <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#EFEFE9]">
        <div className="min-w-0">
          <h2 className="font-display text-[15px] font-semibold tracking-[-0.01em] text-[#17233B]">
            Performance Summary
          </h2>
          <p className="font-support mt-0.5 text-xs text-[#68738A]">
            Week 5 competency evaluation · Mentor reviewed
          </p>
        </div>

        <div className="text-right shrink-0 tabular-nums">
          <div className="flex items-baseline justify-end gap-1">
            <span className="font-display text-[26px] leading-none font-semibold tracking-[-0.02em] text-[#17233B]">
              {compositeScore}
            </span>
            <span className="text-xs font-mono text-[#68738A]">/ 100</span>
          </div>
          <p className="mt-1 text-[11px] font-mono font-semibold text-[#168568]">
            {deltaLabel} vs Wk 4
          </p>
        </div>
      </div>

      {/* Competency Breakdown List */}
      <div className="divide-y divide-[#EFEFE9]">
        {competencies.map((comp) => {
          const pct = Math.round((comp.score / comp.maxScore) * 100);
          const isHighBand = pct >= 90;
          return (
            <div key={comp.id} className="py-3 first:pt-3.5 last:pb-3">
              <div className="flex items-center justify-between gap-2 text-[13px]">
                <span className="font-medium text-[#17233B] truncate">{comp.label}</span>
                <span className="font-mono tabular-nums text-xs font-semibold text-[#17233B] shrink-0">
                  {comp.score}
                  <span className="text-[#68738A] font-normal"> / {comp.maxScore}</span>
                </span>
              </div>
              <div className="mt-1.5 w-full h-1.5 bg-[#F5F4F0] rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full ${
                    isHighBand ? 'bg-[#3157C8]' : 'bg-[#8B78D8]'
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>
              <p className="font-support mt-1 text-[11.5px] text-[#68738A] line-clamp-1">
                {comp.summary}
              </p>
            </div>
          );
        })}
      </div>

      {/* Mentor Reviewer Footer */}
      <div className="pt-3.5 border-t border-[#EFEFE9] flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <UserAvatar
            src={profile.mentorAvatarUrl}
            name={profile.mentorName}
            sizeClass="w-8 h-8"
            roundedClass="rounded-md"
          />
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#17233B] truncate">{profile.mentorName}</p>
            <p className="font-support text-[11px] text-[#68738A] truncate">{profile.mentorRole}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onViewPerformance('performance')}
          className="inline-flex items-center gap-1 text-xs font-medium text-[#3157C8] hover:text-[#2646A8] cursor-pointer whitespace-nowrap shrink-0"
        >
          <span>Full breakdown</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </section>
  );
};
