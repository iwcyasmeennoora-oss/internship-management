import React from 'react';
import { ArrowRight, Calendar, CheckSquare } from 'lucide-react';
import { InternProfile, PortalSectionId } from '../../types/portal';

interface WelcomeBannerProps {
  profile: InternProfile;
  onNavigate: (section: PortalSectionId) => void;
}

export const WelcomeBanner: React.FC<WelcomeBannerProps> = ({ profile, onNavigate }) => {
  return (
    <section
      aria-label="Internship welcome summary"
      className="relative overflow-hidden rounded-xl bg-[#0B1530] text-white border border-[#111C36] shadow-[0_2px_10px_rgba(11,21,48,0.12)]"
    >
      {/* Subtle architectural geometric SVG background */}
      <svg
        className="absolute right-0 top-0 h-full w-1/2 pointer-events-none opacity-25 hidden md:block"
        viewBox="0 0 480 220"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <path d="M120 0V220M240 0V220M360 0V220" stroke="#2563EB" strokeOpacity="0.35" strokeWidth="1" />
        <path d="M0 72H480M0 148H480" stroke="#6D43E8" strokeOpacity="0.28" strokeWidth="1" />
        <rect x="240" y="72" width="120" height="76" fill="#111C36" fillOpacity="0.7" />
        <path d="M360 72L480 0" stroke="#2563EB" strokeOpacity="0.5" strokeWidth="1.25" />
      </svg>

      <div className="relative z-10 p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div className="max-w-2xl">
          <div className="flex items-center gap-2.5 text-xs font-medium text-slate-300 mb-2">
            <span className="font-[var(--font-display)] font-semibold tracking-[0.06em] text-white">
              VIRELEO
            </span>
            <span className="text-slate-500" aria-hidden="true">·</span>
            <span>{profile.cohortName}</span>
            <span className="text-slate-500 hidden sm:inline" aria-hidden="true">·</span>
            <span className="hidden sm:inline">{profile.workMode}</span>
          </div>

          <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-white">
            Welcome back, {profile.fullName}
          </h2>

          <p className="text-sm text-slate-300 mt-1.5 leading-relaxed">
            {profile.roleTitle} · {profile.department}. Mid-term engineering review opens this Thursday with{' '}
            <span className="text-white font-medium">{profile.mentorName}</span>.
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-300 tabular-nums">
            <span>Program Term: {profile.startDate} – {profile.endDate}</span>
            <span className="text-slate-500" aria-hidden="true">|</span>
            <span>Sample Demonstration Workspace (Phase 1)</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('weekly-tasks')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#2563EB] hover:bg-[#1d4ed8] text-white text-sm font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
          >
            <CheckSquare className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Weekly Tasks</span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('attendance')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#111C36] hover:bg-[#182647] border border-white/15 text-white text-sm font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
          >
            <Calendar className="w-4 h-4 text-slate-300 shrink-0" aria-hidden="true" />
            <span>Attendance Log</span>
          </button>
        </div>
      </div>
    </section>
  );
};
