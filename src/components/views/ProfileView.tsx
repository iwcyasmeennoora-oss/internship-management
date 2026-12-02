import React, { useState } from 'react';
import {
  Check,
  ExternalLink,
  Github,
  Linkedin,
  Lock,
  Mail,
  Phone,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { InternProfile } from '../../types/portal';
import { DemoNoticeBanner } from '../common/DemoNoticeBanner';
import { StatusText } from '../common/StatusText';
import { PageHeader } from '../layout/PageHeader';

interface ProfileViewProps {
  profile: InternProfile;
  onUpdateProfile: (updated: Partial<InternProfile>) => void;
  onResetProfile: () => void;
  onNavigateDashboard: () => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  profile,
  onUpdateProfile,
  onResetProfile,
  onNavigateDashboard,
}) => {
  const [phone, setPhone] = useState(profile.phone);
  const [university, setUniversity] = useState(profile.university);
  const [location, setLocation] = useState(profile.location);
  const [githubUrl, setGithubUrl] = useState(profile.githubUrl);
  const [linkedinUrl, setLinkedinUrl] = useState(profile.linkedinUrl);
  const [personalSavedNotice, setPersonalSavedNotice] = useState<string | null>(null);

  // Password Change Demo UI State (no backend auth)
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordMessage, setPasswordMessage] = useState<{
    tone: 'error' | 'success';
    text: string;
  } | null>(null);

  const handleSavePersonal = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProfile({
      phone: phone.trim() || profile.phone,
      university: university.trim() || profile.university,
      location: location.trim() || profile.location,
      githubUrl: githubUrl.trim() || profile.githubUrl,
      linkedinUrl: linkedinUrl.trim() || profile.linkedinUrl,
    });
    setPersonalSavedNotice(
      'Permitted personal details updated in local frontend preview state (not saved to a server).'
    );
  };

  const handleResetDemo = () => {
    onResetProfile();
    setPhone('+1 (415) 555-0148');
    setUniversity('Pacific Institute of Technology');
    setLocation('San Francisco, CA');
    setGithubUrl('https://github.com/example-intern/vireleo-sample');
    setLinkedinUrl('https://linkedin.com/in/example-intern-sample');
    setPersonalSavedNotice('Profile fields restored to sample defaults.');
  };

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword || !newPassword || !confirmPassword) {
      setPasswordMessage({
        tone: 'error',
        text: 'Please complete all password fields to test validation.',
      });
      return;
    }
    if (newPassword.length < 8) {
      setPasswordMessage({
        tone: 'error',
        text: 'New password must be at least 8 characters long.',
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordMessage({
        tone: 'error',
        text: 'New password and confirmation password do not match.',
      });
      return;
    }
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setPasswordMessage({
      tone: 'success',
      text: 'Password format validated (Frontend UI preview only — no authentication server connected).',
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Profile"
        subtitle="Manage permitted personal contact details while reviewing admin-controlled cohort records."
        breadcrumbSection="My Profile"
        onNavigateDashboard={onNavigateDashboard}
      />

      <DemoNoticeBanner message="Profile edits and password validation run strictly in local browser state for Phase 2 UI review. No real credentials or server persistence are used." />

      {/* Identity Overview Card */}
      <section className="bg-white rounded-xl border border-slate-200/90 p-5 sm:p-6 shadow-[0_1px_2px_rgba(11,21,48,0.04)]">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-5">
          <div className="flex items-center gap-4">
            <img
              src={profile.avatarUrl}
              alt={profile.fullName}
              referrerPolicy="no-referrer"
              className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl object-cover border border-slate-200 bg-slate-100 shrink-0"
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <h2 className="text-lg sm:text-xl font-semibold text-[#0B1530]">
                  {profile.fullName}
                </h2>
                <StatusText label={profile.accountStatus} tone="success" />
              </div>
              <p className="text-sm text-[#64748B] mt-0.5">
                {profile.roleTitle} · {profile.department}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#64748B]">
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-[#2563EB]" aria-hidden="true" />
                  <span>{profile.email}</span>
                </span>
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  <Phone className="w-3.5 h-3.5 text-[#2563EB]" aria-hidden="true" />
                  <span>{profile.phone}</span>
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <a
              href={profile.githubUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-[#F5F7FC] text-xs font-medium text-[#0B1530] transition-colors whitespace-nowrap"
            >
              <Github className="w-4 h-4 text-[#0B1530]" aria-hidden="true" />
              <span>GitHub Profile</span>
              <ExternalLink className="w-3 h-3 text-[#64748B]" aria-hidden="true" />
            </a>
            <a
              href={profile.linkedinUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-[#F5F7FC] text-xs font-medium text-[#0B1530] transition-colors whitespace-nowrap"
            >
              <Linkedin className="w-4 h-4 text-[#2563EB]" aria-hidden="true" />
              <span>LinkedIn Profile</span>
              <ExternalLink className="w-3 h-3 text-[#64748B]" aria-hidden="true" />
            </a>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Editable Personal Details */}
        <section className="xl:col-span-7 bg-white rounded-xl border border-slate-200/90 p-5 sm:p-6 shadow-[0_1px_2px_rgba(11,21,48,0.04)]">
          <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <h3 className="text-base font-semibold text-[#0B1530]">
                Permitted Personal Details
              </h3>
              <p className="text-xs text-[#64748B] mt-0.5">
                Fields interns are permitted to keep updated in the portal
              </p>
            </div>
            <button
              type="button"
              onClick={handleResetDemo}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-[#64748B] hover:text-[#0B1530] hover:bg-slate-50 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset Sample</span>
            </button>
          </div>

          <form onSubmit={handleSavePersonal} className="mt-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="profile-fullname" className="block text-xs font-medium text-[#64748B] mb-1.5">
                  Full Name (Primary Record)
                </label>
                <input
                  id="profile-fullname"
                  type="text"
                  value={profile.fullName}
                  disabled
                  className="w-full h-10 px-3 text-sm rounded-lg border border-slate-200 bg-[#F5F7FC] text-[#64748B] cursor-not-allowed"
                />
              </div>

              <div>
                <label htmlFor="profile-email" className="block text-xs font-medium text-[#64748B] mb-1.5">
                  Cohort Email (Primary Record)
                </label>
                <input
                  id="profile-email"
                  type="email"
                  value={profile.email}
                  disabled
                  className="w-full h-10 px-3 text-sm rounded-lg border border-slate-200 bg-[#F5F7FC] text-[#64748B] cursor-not-allowed"
                />
              </div>

              <div>
                <label htmlFor="profile-phone" className="block text-xs font-medium text-[#0B1530] mb-1.5">
                  Phone Number
                </label>
                <input
                  id="profile-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full h-10 px-3 text-sm rounded-lg border border-slate-200 bg-white text-[#0B1530] tabular-nums focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15"
                />
              </div>

              <div>
                <label htmlFor="profile-university" className="block text-xs font-medium text-[#0B1530] mb-1.5">
                  University / Institute
                </label>
                <input
                  id="profile-university"
                  type="text"
                  value={university}
                  onChange={(e) => setUniversity(e.target.value)}
                  className="w-full h-10 px-3 text-sm rounded-lg border border-slate-200 bg-white text-[#0B1530] focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="profile-location" className="block text-xs font-medium text-[#0B1530] mb-1.5">
                  City / Location
                </label>
                <input
                  id="profile-location"
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full h-10 px-3 text-sm rounded-lg border border-slate-200 bg-white text-[#0B1530] focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15"
                />
              </div>

              <div>
                <label htmlFor="profile-github" className="block text-xs font-medium text-[#0B1530] mb-1.5">
                  GitHub Profile URL
                </label>
                <input
                  id="profile-github"
                  type="url"
                  value={githubUrl}
                  onChange={(e) => setGithubUrl(e.target.value)}
                  className="w-full h-10 px-3 text-sm rounded-lg border border-slate-200 bg-white text-[#0B1530] focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15"
                />
              </div>

              <div>
                <label htmlFor="profile-linkedin" className="block text-xs font-medium text-[#0B1530] mb-1.5">
                  LinkedIn Profile URL
                </label>
                <input
                  id="profile-linkedin"
                  type="url"
                  value={linkedinUrl}
                  onChange={(e) => setLinkedinUrl(e.target.value)}
                  className="w-full h-10 px-3 text-sm rounded-lg border border-slate-200 bg-white text-[#0B1530] focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15"
                />
              </div>
            </div>

            {personalSavedNotice && (
              <div className="rounded-lg bg-[#F5F7FC] border border-slate-200 px-3.5 py-2.5 text-xs text-[#0B1530] flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
                <span>{personalSavedNotice}</span>
              </div>
            )}

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1d4ed8] text-white text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
              >
                Update Preview Details
              </button>
            </div>
          </form>
        </section>

        {/* Right Column: Admin-Controlled Info & Password Change UI */}
        <div className="xl:col-span-5 space-y-5">
          {/* Admin-Controlled Information */}
          <section className="bg-white rounded-xl border border-slate-200/90 p-5 sm:p-6 shadow-[0_1px_2px_rgba(11,21,48,0.04)]">
            <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-100">
              <div>
                <h3 className="text-base font-semibold text-[#0B1530]">
                  Admin-Controlled Information
                </h3>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Managed by VIRELEO Program Administration (Read-Only)
                </p>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-[#64748B] shrink-0">
                <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Locked</span>
              </span>
            </div>

            <dl className="mt-4 divide-y divide-slate-100 text-sm">
              <div className="py-3 flex items-center justify-between gap-3">
                <dt className="text-xs text-[#64748B]">Department</dt>
                <dd className="font-medium text-[#0B1530] text-right">{profile.department}</dd>
              </div>
              <div className="py-3 flex items-center justify-between gap-3">
                <dt className="text-xs text-[#64748B]">Internship Role</dt>
                <dd className="font-medium text-[#0B1530] text-right">{profile.roleTitle}</dd>
              </div>
              <div className="py-3 flex items-center justify-between gap-3">
                <dt className="text-xs text-[#64748B]">Assigned Batch</dt>
                <dd className="font-mono text-xs font-medium text-[#0B1530] text-right">
                  {profile.batchCode} · {profile.cohortName}
                </dd>
              </div>
              <div className="py-3 flex items-center justify-between gap-3">
                <dt className="text-xs text-[#64748B]">Supervisor / Mentor</dt>
                <dd className="font-medium text-[#0B1530] text-right">
                  {profile.mentorName}
                </dd>
              </div>
              <div className="py-3 flex items-center justify-between gap-3">
                <dt className="text-xs text-[#64748B]">Internship Start Date</dt>
                <dd className="font-mono text-xs font-medium text-[#0B1530] tabular-nums">
                  {profile.startDate}
                </dd>
              </div>
              <div className="py-3 flex items-center justify-between gap-3">
                <dt className="text-xs text-[#64748B]">Internship End Date</dt>
                <dd className="font-mono text-xs font-medium text-[#0B1530] tabular-nums">
                  {profile.endDate}
                </dd>
              </div>
              <div className="py-3 flex items-center justify-between gap-3">
                <dt className="text-xs text-[#64748B]">Account Status</dt>
                <dd>
                  <StatusText label={profile.accountStatus} tone="success" />
                </dd>
              </div>
            </dl>
          </section>

          {/* Password Change Interface */}
          <section className="bg-white rounded-xl border border-slate-200/90 p-5 sm:p-6 shadow-[0_1px_2px_rgba(11,21,48,0.04)]">
            <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-100">
              <div>
                <h3 className="text-base font-semibold text-[#0B1530]">
                  Password Change Interface
                </h3>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Frontend validation preview (no authentication server)
                </p>
              </div>
              <ShieldCheck className="w-4 h-4 text-[#6D43E8] shrink-0" aria-hidden="true" />
            </div>

            <form onSubmit={handlePasswordSubmit} className="mt-4 space-y-3.5">
              <div>
                <label htmlFor="pw-current" className="block text-xs font-medium text-[#0B1530] mb-1">
                  Current Password
                </label>
                <input
                  id="pw-current"
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter current password"
                  className="w-full h-9 px-3 text-sm rounded-lg border border-slate-200 bg-white text-[#0B1530] focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15"
                />
              </div>

              <div>
                <label htmlFor="pw-new" className="block text-xs font-medium text-[#0B1530] mb-1">
                  New Password
                </label>
                <input
                  id="pw-new"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="w-full h-9 px-3 text-sm rounded-lg border border-slate-200 bg-white text-[#0B1530] focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15"
                />
              </div>

              <div>
                <label htmlFor="pw-confirm" className="block text-xs font-medium text-[#0B1530] mb-1">
                  Confirm New Password
                </label>
                <input
                  id="pw-confirm"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  className="w-full h-9 px-3 text-sm rounded-lg border border-slate-200 bg-white text-[#0B1530] focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15"
                />
              </div>

              {passwordMessage && (
                <div
                  className={`rounded-lg px-3 py-2 text-xs border ${
                    passwordMessage.tone === 'error'
                      ? 'bg-rose-50 border-rose-200 text-rose-800'
                      : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  }`}
                >
                  {passwordMessage.text}
                </div>
              )}

              <button
                type="submit"
                className="w-full py-2 px-4 rounded-lg bg-[#0B1530] hover:bg-[#111C36] text-white text-sm font-medium transition-colors cursor-pointer"
              >
                Validate Password Change (Demo)
              </button>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
};
