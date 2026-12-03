import React from 'react';
import { ArrowRight, Calendar, CheckSquare, FileText, FolderCheck } from 'lucide-react';
import { InternProfile, PortalSectionId } from '../../types/portal';

interface WelcomeBannerProps {
  profile: InternProfile;
  onNavigate: (section: PortalSectionId) => void;
}

export const WelcomeBanner: React.FC<WelcomeBannerProps> = ({ profile, onNavigate }) => {
  const weekPercent = Math.min(
    100,
    Math.max(0, Math.round((profile.currentWeek / Math.max(1, profile.totalWeeks)) * 100))
  );

  return (
    <section
      aria-label="Internship welcome summary"
      className="rounded-lg bg-[#101C36] text-white border border-[#1E2E52]"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Left Asymmetric Zone: Identity, Role & Cohort Timeline */}
        <div className="lg:col-span-7 p-5 sm:p-6 lg:p-7 flex flex-col justify-between gap-5">
          <div>
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#9AA8C4]">
              <span className="font-medium text-[#C2B6F2]">{profile.department}</span>
              <span className="text-white/25" aria-hidden="true">·</span>
              <span>{profile.cohortName}</span>
              <span className="text-white/25" aria-hidden="true">·</span>
              <span>{profile.workMode}</span>
            </div>

            <h2 className="font-display text-xl sm:text-[26px] font-semibold tracking-[-0.025em] leading-[1.18] text-white mt-2 text-balance">
              Welcome back, {profile.fullName}
            </h2>

            <p className="font-support text-sm text-[#CBD5E8] mt-2 leading-relaxed max-w-xl">
              {profile.roleTitle}, working with{' '}
              <span className="text-white font-medium">{profile.mentorName}</span> ({profile.mentorRole}).
            </p>
          </div>

          {/* Compact Internship Progress Indicator */}
          <div className="pt-4 border-t border-white/10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="text-xs font-medium text-[#9AA8C4] whitespace-nowrap">
                Program Progress
              </span>
              <div
                className="flex items-center gap-1 flex-1 sm:w-28"
                aria-label={`Week ${profile.currentWeek} of ${profile.totalWeeks}`}
              >
                {Array.from({ length: profile.totalWeeks }, (_, idx) => {
                  const wk = idx + 1;
                  const isPast = wk < profile.currentWeek;
                  const isCurrent = wk === profile.currentWeek;
                  return (
                    <span
                      key={wk}
                      className={`h-1.5 flex-1 rounded-[1px] ${
                        isPast
                          ? 'bg-[#3157C8]'
                          : isCurrent
                            ? 'bg-[#8B78D8]'
                            : 'bg-white/15'
                      }`}
                    />
                  );
                })}
              </div>
              <span className="font-mono text-xs font-semibold text-white tabular-nums whitespace-nowrap">
                {weekPercent}%
              </span>
            </div>

            <span className="text-xs text-[#9AA8C4] font-mono tabular-nums whitespace-nowrap">
              {profile.startDate} – {profile.endDate}
            </span>
          </div>
        </div>

        {/* Right Asymmetric Zone: Primary Action & Secondary Links */}
        <div className="lg:col-span-5 bg-[#152342] border-t lg:border-t-0 lg:border-l border-white/10 p-5 sm:p-6 lg:p-7 flex flex-col justify-between gap-5 rounded-b-lg lg:rounded-b-none lg:rounded-r-lg">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.08em] uppercase text-[#9AA8C4]">
              Current Sprint Focus
            </p>
            <p className="font-support text-sm text-[#E2E8F4] mt-1.5 leading-relaxed">
              Review Week {profile.currentWeek} deliverables and verify required repository &amp; demo links before Friday review.
            </p>
          </div>

          <div className="space-y-3.5">
            <button
              type="button"
              onClick={() => onNavigate('weekly-tasks')}
              className="w-full inline-flex items-center justify-between gap-2 px-4 py-2.5 rounded-lg bg-[#3157C8] hover:bg-[#3B64DC] text-white text-xs sm:text-sm font-semibold transition-colors duration-150 cursor-pointer whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <span className="inline-flex items-center gap-2">
                <CheckSquare className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Open Week {profile.currentWeek} Tasks</span>
              </span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>

            <div className="pt-3 border-t border-white/10 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#C6D0E4]">
              <button
                type="button"
                onClick={() => onNavigate('attendance')}
                className="inline-flex items-center gap-1.5 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                <Calendar className="w-3.5 h-3.5 text-[#8EA9FF]" aria-hidden="true" />
                <span>Attendance Log</span>
              </button>
              <span className="text-white/20" aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => onNavigate('daily-reports')}
                className="inline-flex items-center gap-1.5 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                <FileText className="w-3.5 h-3.5 text-[#C2B6F2]" aria-hidden="true" />
                <span>Daily Report</span>
              </button>
              <span className="text-white/20" aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => onNavigate('submissions')}
                className="inline-flex items-center gap-1.5 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                <FolderCheck className="w-3.5 h-3.5 text-[#8EA9FF]" aria-hidden="true" />
                <span>Submissions</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
