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
      className="rounded-xl bg-[#101C36] text-white border border-[#1E2E52] shadow-[0_10px_28px_-10px_rgba(16,28,54,0.32)] overflow-hidden bg-[radial-gradient(ellipse_at_top_right,rgba(49,87,200,0.28),transparent_58%),radial-gradient(ellipse_at_bottom_left,rgba(139,120,216,0.18),transparent_55%)]"
    >
      <div className="p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        {/* Primary Executive Context Column */}
        <div className="max-w-2xl min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#B3BDD1] mb-2.5">
            <span className="font-display font-semibold tracking-[0.06em] text-[#8EA9FF]">
              VIRELEO
            </span>
            <span className="text-white/25" aria-hidden="true">·</span>
            <span>{profile.cohortName}</span>
            <span className="text-white/25 hidden sm:inline" aria-hidden="true">·</span>
            <span className="hidden sm:inline text-[#C2B6F2] font-medium">{profile.workMode}</span>
          </div>

          <h2 className="font-display text-[22px] sm:text-[27px] font-semibold tracking-[-0.025em] leading-tight text-white text-balance">
            Welcome back, {profile.fullName}
          </h2>

          <p className="font-support text-sm text-[#CDD5E5] mt-2 leading-relaxed max-w-xl">
            {profile.roleTitle} · {profile.department}. Mid-term engineering review opens this Thursday with{' '}
            <span className="text-white font-semibold">{profile.mentorName}</span>.
          </p>

          <div className="mt-5 pt-4 border-t border-white/[0.12] flex flex-wrap items-center gap-x-6 gap-y-2.5 text-xs text-[#B3BDD1] tabular-nums">
            <div className="flex items-center gap-3">
              <span>Cohort Timeline</span>
              <span className="font-mono text-white font-semibold">
                Wk {String(profile.currentWeek).padStart(2, '0')}/{profile.totalWeeks}
              </span>
              <div className="w-20 h-1.5 rounded-full bg-white/[0.14] overflow-hidden hidden sm:block">
                <div
                  className="h-full rounded-full bg-[#3157C8]"
                  style={{ width: `${weekPercent}%` }}
                />
              </div>
              <span className="text-[#95AFFC] font-mono font-medium">{weekPercent}%</span>
            </div>
            <span className="text-white/25 hidden sm:inline" aria-hidden="true">·</span>
            <span>
              Program Term:{' '}
              <span className="text-white font-medium">{profile.startDate} – {profile.endDate}</span>
            </span>
          </div>
        </div>

        {/* Right Action Rail */}
        <div className="lg:pl-7 lg:border-l lg:border-white/[0.12] flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end justify-between gap-3 shrink-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => onNavigate('weekly-tasks')}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-white hover:bg-[#F5F4F0] text-[#101C36] text-xs sm:text-sm font-semibold transition-colors duration-150 cursor-pointer whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <CheckSquare className="w-4 h-4 text-[#3157C8] shrink-0" aria-hidden="true" />
              <span>Weekly Tasks</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('attendance')}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-white/[0.08] hover:bg-white/[0.14] border border-white/[0.16] text-white text-xs sm:text-sm font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <Calendar className="w-4 h-4 text-[#C2B6F2] shrink-0" aria-hidden="true" />
              <span>Attendance Log</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs text-[#C2CBE0] pt-1">
            <button
              type="button"
              onClick={() => onNavigate('daily-reports')}
              className="inline-flex items-center gap-1.5 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              <FileText className="w-3.5 h-3.5 text-[#A897EA]" aria-hidden="true" />
              <span>Submit Daily Report</span>
            </button>
            <span className="text-white/25" aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => onNavigate('submissions')}
              className="inline-flex items-center gap-1.5 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              <FolderCheck className="w-3.5 h-3.5 text-[#8EA9FF]" aria-hidden="true" />
              <span>My Submissions</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
