import React from 'react';
import { RotateCcw, ShieldCheck } from 'lucide-react';
import { usePortalState } from '../../context/PortalStateContext';
import { InternProfile } from '../../types/portal';
import { UserAvatar } from '../common/UserAvatar';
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
        <section className="lg:col-span-7 bg-white rounded-xl border border-[#E8E8E5] p-5 sm:p-6 shadow-[0_1px_2px_rgba(16,28,54,0.03)]">
          <div className="flex items-center gap-4 pb-5 border-b border-[#EFEFE9]">
            <UserAvatar
              src={profile.avatarUrl}
              name={profile.fullName}
              sizeClass="w-14 h-14"
              roundedClass="rounded-xl"
              textSizeClass="text-sm"
            />
            <div>
              <h2 className="font-display text-lg font-semibold text-[#17233B] tracking-[-0.015em]">
                {profile.fullName}
              </h2>
              <p className="font-support text-sm text-[#68738A]">
                {profile.roleTitle} · {profile.department}
              </p>
            </div>
          </div>

          <dl className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <dt className="text-xs font-medium text-[#68738A]">Assigned Cohort</dt>
              <dd className="mt-1 font-medium text-[#17233B]">{profile.cohortName}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-[#68738A]">Assigned Mentor</dt>
              <dd className="mt-1 font-medium text-[#17233B]">
                {profile.mentorName} ({profile.mentorRole})
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-[#68738A]">Work Arrangement</dt>
              <dd className="mt-1 font-medium text-[#17233B]">{profile.workMode}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-[#68738A]">Cohort Dates</dt>
              <dd className="mt-1 font-mono text-xs font-medium text-[#17233B] tabular-nums">
                {profile.startDate} – {profile.endDate}
              </dd>
            </div>
          </dl>
        </section>

        <section className="lg:col-span-5 bg-white rounded-xl border border-[#E8E8E5] p-5 sm:p-6 shadow-[0_1px_2px_rgba(16,28,54,0.03)] flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-semibold text-[#17233B] tracking-[-0.015em]">
                Frontend Demo Workspace
              </h2>
              <ShieldCheck className="w-4 h-4 text-[#3157C8]" aria-hidden="true" />
            </div>
            <p className="font-support text-sm text-[#4D5870] mt-2 leading-relaxed">
              Interactive workflows run inside browser React state with temporary localStorage persistence for non-sensitive demo data only.
            </p>
            <ul className="mt-4 space-y-2.5 text-xs text-[#17233B]">
              <li className="pt-2.5 border-t border-[#EFEFE9] flex flex-wrap justify-between gap-2">
                <span className="text-[#68738A]">Data Persistence</span>
                <span className="font-medium">Browser localStorage (Demo)</span>
              </li>
              <li className="pt-2.5 border-t border-[#EFEFE9] flex flex-wrap justify-between gap-2">
                <span className="text-[#68738A]">Passwords &amp; Secrets</span>
                <span className="font-medium">Never Stored Locally</span>
              </li>
              <li className="pt-2.5 border-t border-[#EFEFE9] flex flex-wrap justify-between gap-2">
                <span className="text-[#68738A]">Backend API / DB</span>
                <span className="font-medium">Not Connected (Frontend Only)</span>
              </li>
            </ul>
          </div>

          <div className="pt-3 border-t border-[#EFEFE9]">
            <button
              type="button"
              onClick={handleResetDemo}
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg border border-[#C44F55]/25 bg-[#C44F55]/[0.06] hover:bg-[#C44F55]/[0.12] text-xs font-medium text-[#B54147] transition-colors cursor-pointer"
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
