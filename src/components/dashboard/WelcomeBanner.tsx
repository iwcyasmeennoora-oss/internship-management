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
      className="rounded-xl bg-white border border-[#E2E6EE] shadow-[0_1px_3px_rgba(15,23,40,0.03)] overflow-hidden bg-[radial-gradient(ellipse_at_top_left,rgba(37,84,199,0.055),transparent_55%),radial-gradient(ellipse_at_bottom_right,rgba(109,84,207,0.045),transparent_55%)]"
    >
      <div className="p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        {/* Primary Context Column */}
        <div className="max-w-2xl min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#667085] mb-2.5">
            <span className="font-display font-semibold tracking-[0.06em] text-[#2554C7]">
              VIRELEO
            </span>
            <span className="text-[#CBD3E1]" aria-hidden="true">·</span>
            <span>{profile.cohortName}</span>
            <span className="text-[#CBD3E1] hidden sm:inline" aria-hidden="true">·</span>
            <span className="hidden sm:inline text-[#6D54CF] font-medium">{profile.workMode}</span>
          </div>

          <h2 className="font-display text-[22px] sm:text-[26px] font-semibold tracking-[-0.025em] leading-tight text-[#0F1728]">
            Welcome back, {profile.fullName}
          </h2>

          <p className="text-sm text-[#344054] mt-2 leading-relaxed max-w-xl">
            {profile.roleTitle} · {profile.department}. Mid-term engineering review opens this Thursday with{' '}
            <span className="text-[#0F1728] font-semibold">{profile.mentorName}</span>.
          </p>

          <div className="mt-5 pt-4 border-t border-[#EEF1F6] flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#667085] tabular-nums">
            <div className="flex items-center gap-2.5">
              <span>Cohort Timeline</span>
              <span className="font-mono text-[#0F1728] font-semibold">
                Wk {String(profile.currentWeek).padStart(2, '0')}/{profile.totalWeeks}
              </span>
              <span className="text-[#2554C7] font-mono font-medium">({weekPercent}%)</span>
            </div>
            <span className="text-[#CBD3E1] hidden sm:inline" aria-hidden="true">|</span>
            <span>
              <span>Program Term:</span>{' '}
              <span className="text-[#0F1728] font-medium">{profile.startDate} – {profile.endDate}</span>
            </span>
          </div>
        </div>

        {/* Right Action Rail */}
        <div className="lg:pl-7 lg:border-l lg:border-[#E2E6EE] flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end justify-between gap-3 shrink-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => onNavigate('weekly-tasks')}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#0F1B38] hover:bg-[#1A2B52] text-white text-xs sm:text-sm font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2554C7]"
            >
              <CheckSquare className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Weekly Tasks</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('attendance')}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-white hover:bg-[#F7F8FA] border border-[#E2E6EE] text-[#0F1728] text-xs sm:text-sm font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2554C7]"
            >
              <Calendar className="w-4 h-4 text-[#667085] shrink-0" aria-hidden="true" />
              <span>Attendance Log</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs text-[#667085] pt-1">
            <button
              type="button"
              onClick={() => onNavigate('daily-reports')}
              className="inline-flex items-center gap-1.5 hover:text-[#0F1728] transition-colors cursor-pointer whitespace-nowrap"
            >
              <FileText className="w-3.5 h-3.5 text-[#6D54CF]" aria-hidden="true" />
              <span>Submit Daily Report</span>
            </button>
            <span className="text-[#CBD3E1]" aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => onNavigate('submissions')}
              className="inline-flex items-center gap-1.5 hover:text-[#0F1728] transition-colors cursor-pointer whitespace-nowrap"
            >
              <FolderCheck className="w-3.5 h-3.5 text-[#2554C7]" aria-hidden="true" />
              <span>My Submissions</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
