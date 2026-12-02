import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { performanceService } from '../../services/performanceService';
import { InternProfile, PerformanceCompetency, PortalSectionId } from '../../types/portal';
import { SectionHeader, SurfaceCard } from '../common/SurfaceCard';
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
    <SurfaceCard className="flex flex-col flex-1">
      <SectionHeader
        title="Performance Summary"
        description="Week 5 competency evaluation · Mentor reviewed"
        action={
          <div className="flex items-baseline gap-2 tabular-nums">
            <span className="text-2xl leading-none font-semibold font-mono text-[#17233B]">
              {compositeScore}
            </span>
            <span className="text-xs font-mono text-[#68738A]">/ 100</span>
            <span className="text-xs font-mono font-semibold text-[#168568] ml-1">
              {deltaLabel}
            </span>
          </div>
        }
      />

      <div className="mt-4 space-y-4 flex-1">
        {competencies.map((comp) => {
          const pct = Math.round((comp.score / comp.maxScore) * 100);
          const isHighBand = pct >= 90;
          return (
            <div key={comp.id}>
              <div className="flex items-center justify-between gap-2 text-[13.5px]">
                <span className="font-medium text-[#17233B] truncate">{comp.label}</span>
                <span className="font-mono tabular-nums text-xs font-semibold text-[#17233B] shrink-0">
                  {comp.score}
                  <span className="text-[#68738A] font-normal"> / {comp.maxScore}</span>
                </span>
              </div>
              <div className="mt-1.5 w-full h-2 bg-[#F5F4F0] rounded-full overflow-hidden border border-[#E8E8E5]">
                <div
                  className={`h-full rounded-full ${
                    isHighBand ? 'bg-[#3157C8]' : 'bg-[#8B78D8]'
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>
              <p className="font-support mt-1 text-xs text-[#68738A] line-clamp-1">{comp.summary}</p>
            </div>
          );
        })}
      </div>

      <div className="mt-5 pt-4 border-t border-[#EFEFE9] flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <UserAvatar
            src={profile.mentorAvatarUrl}
            name={profile.mentorName}
            sizeClass="w-8 h-8"
            roundedClass="rounded-lg"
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
    </SurfaceCard>
  );
};
