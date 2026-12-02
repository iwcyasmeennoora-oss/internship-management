import React from 'react';
import { RotateCcw, ShieldCheck } from 'lucide-react';
import { usePortalState } from '../../context/PortalStateContext';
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
  const { requestConfirm, resetAllDemoWorkspace } = usePortalState();

  const handleResetDemo = () => {
    requestConfirm({
      title: 'Reset All Demo Workspace Data?',
      description:
        'This restores all Intern and Admin sample records (attendance sessions, daily reports, tasks, submissions, trials, and settings) back to defaults.',
      confirmLabel: 'Reset Demo Workspace',
      tone: 'danger',
      onConfirm: () => {
        resetAllDemoWorkspace();
      },
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings & Workspace"
        subtitle="Intern cohort overview and Phase 4 interactive frontend demonstration configuration."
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

        <section className="lg:col-span-5 bg-white rounded-xl border border-slate-200/90 p-5 sm:p-6 shadow-[0_1px_2px_rgba(11,21,48,0.04)] flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-[#0B1530]">
                Frontend Demo Workspace
              </h2>
              <ShieldCheck className="w-4 h-4 text-[#2563EB]" aria-hidden="true" />
            </div>
            <p className="text-sm text-[#64748B] mt-2 leading-relaxed">
              Interactive workflows run inside browser React state with temporary localStorage persistence for non-sensitive demo data only.
            </p>
            <ul className="mt-4 space-y-2.5 text-xs text-[#0B1530]">
              <li className="pt-2.5 border-t border-slate-100 flex justify-between">
                <span className="text-[#64748B]">Data Persistence</span>
                <span className="font-medium">Browser localStorage (Demo)</span>
              </li>
              <li className="pt-2.5 border-t border-slate-100 flex justify-between">
                <span className="text-[#64748B]">Passwords &amp; Secrets</span>
                <span className="font-medium">Never Stored Locally</span>
              </li>
              <li className="pt-2.5 border-t border-slate-100 flex justify-between">
                <span className="text-[#64748B]">Backend API / DB</span>
                <span className="font-medium">Not Connected (Frontend Only)</span>
              </li>
            </ul>
          </div>

          <div className="pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={handleResetDemo}
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-xs font-medium text-rose-800 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset All Demo Data</span>
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
