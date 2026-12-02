import React from 'react';
import { InternProfile } from '../../types/portal';
import { PageHeader } from '../layout/PageHeader';

interface SettingsViewProps {
  profile: InternProfile;
  onNavigateDashboard: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  profile,
  onNavigateDashboard,
}) => {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings & Profile"
        subtitle="Intern cohort overview and Phase 1 frontend workspace configuration."
        breadcrumbSection="Settings"
        onNavigateDashboard={onNavigateDashboard}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-7 bg-white rounded-xl border border-slate-200/90 p-5 sm:p-6 shadow-[0_1px_2px_rgba(11,21,48,0.04)]">
          <div className="flex items-center gap-4 pb-5 border-b border-slate-100">
            <img
              src={profile.avatarUrl}
              alt={profile.fullName}
              referrerPolicy="no-referrer"
              className="w-14 h-14 rounded-xl object-cover bg-slate-100 shrink-0"
            />
            <div>
              <h2 className="text-lg font-semibold text-[#0B1530]">{profile.fullName}</h2>
              <p className="text-sm text-[#64748B]">
                {profile.roleTitle} · {profile.department}
              </p>
            </div>
          </div>

          <dl className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <dt className="text-xs text-[#64748B]">Assigned Cohort</dt>
              <dd className="mt-1 font-medium text-[#0B1530]">{profile.cohortName}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#64748B]">Assigned Mentor</dt>
              <dd className="mt-1 font-medium text-[#0B1530]">
                {profile.mentorName} ({profile.mentorRole})
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#64748B]">Work Arrangement</dt>
              <dd className="mt-1 font-medium text-[#0B1530]">{profile.workMode}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#64748B]">Cohort Dates</dt>
              <dd className="mt-1 font-medium text-[#0B1530] tabular-nums">
                {profile.startDate} – {profile.endDate}
              </dd>
            </div>
          </dl>
        </section>

        <section className="lg:col-span-5 bg-white rounded-xl border border-slate-200/90 p-5 sm:p-6 shadow-[0_1px_2px_rgba(11,21,48,0.04)]">
          <h2 className="text-base font-semibold text-[#0B1530]">Phase 1 Frontend Scope</h2>
          <p className="text-sm text-[#64748B] mt-2 leading-relaxed">
            This portal currently runs as a frontend-only Phase 1 foundation using isolated visual demonstration records.
          </p>
          <ul className="mt-4 space-y-2.5 text-xs text-[#0B1530]">
            <li className="pt-2.5 border-t border-slate-100 flex justify-between">
              <span className="text-[#64748B]">Data Mode</span>
              <span className="font-medium">Static Sample Dataset</span>
            </li>
            <li className="pt-2.5 border-t border-slate-100 flex justify-between">
              <span className="text-[#64748B]">Authentication</span>
              <span className="font-medium">Deferred to Later Phase</span>
            </li>
            <li className="pt-2.5 border-t border-slate-100 flex justify-between">
              <span className="text-[#64748B]">Database Sync</span>
              <span className="font-medium">Not Connected (Frontend Only)</span>
            </li>
          </ul>
        </section>
      </div>
    </div>
  );
};
