import React, { useEffect, useState } from 'react';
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
import { useAuth } from '../../context/AuthContext';
import { usePortalState } from '../../context/PortalStateContext';
import { authService } from '../../services/authService';
import { InternProfile } from '../../types/portal';
import { isValidHttpUrl, isValidPhone } from '../../utils/validation';
import { DemoNoticeBanner } from '../common/DemoNoticeBanner';
import { StatusText } from '../common/StatusText';
import { UserAvatar } from '../common/UserAvatar';
import { PageHeader } from '../layout/PageHeader';

interface ProfileViewProps {
  profile: InternProfile;
  onUpdateProfile: (updated: Partial<InternProfile>) => void;
  onResetProfile: () => void;
  onNavigateDashboard: () => void;
}

interface ProfileFieldErrors {
  phone?: string;
  university?: string;
  location?: string;
  githubUrl?: string;
  linkedinUrl?: string;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  profile,
  onUpdateProfile,
  onResetProfile,
  onNavigateDashboard,
}) => {
  const { changePassword } = useAuth();
  const { isAccountDeactivated, showToast, requestConfirm } = usePortalState();

  const accountStatusTone =
    profile.accountStatus === 'Deactivated'
      ? 'danger'
      : profile.accountStatus === 'Completed'
        ? 'info'
        : 'success';

  const [phone, setPhone] = useState(profile.phone);
  const [university, setUniversity] = useState(profile.university);
  const [location, setLocation] = useState(profile.location);
  const [githubUrl, setGithubUrl] = useState(profile.githubUrl);
  const [linkedinUrl, setLinkedinUrl] = useState(profile.linkedinUrl);
  const [fieldErrors, setFieldErrors] = useState<ProfileFieldErrors>({});
  const [isSaving, setIsSaving] = useState(false);
  const [personalSavedNotice, setPersonalSavedNotice] = useState<string | null>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState<{
    tone: 'error' | 'success';
    text: string;
  } | null>(null);

  useEffect(() => {
    setPhone(profile.phone);
    setUniversity(profile.university);
    setLocation(profile.location);
    setGithubUrl(profile.githubUrl);
    setLinkedinUrl(profile.linkedinUrl);
  }, [profile]);

  const handleSavePersonal = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;

    const errors: ProfileFieldErrors = {};
    if (!isValidPhone(phone)) {
      errors.phone = 'Enter a valid phone number (7–15 digits).';
    }
    if (university.trim().length < 3) {
      errors.university = 'University / Institute name is required.';
    }
    if (location.trim().length < 2) {
      errors.location = 'City / Location is required.';
    }
    if (!isValidHttpUrl(githubUrl)) {
      errors.githubUrl = 'Enter a valid HTTP/HTTPS GitHub URL.';
    }
    if (!isValidHttpUrl(linkedinUrl)) {
      errors.linkedinUrl = 'Enter a valid HTTP/HTTPS LinkedIn URL.';
    }

    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      showToast('error', 'Please resolve highlighted profile field errors before saving.');
      return;
    }

    setIsSaving(true);
    onUpdateProfile({
      phone: phone.trim(),
      university: university.trim(),
      location: location.trim(),
      githubUrl: githubUrl.trim(),
      linkedinUrl: linkedinUrl.trim(),
    });
    setPersonalSavedNotice(
      'Permitted personal details updated in local frontend demonstration storage (not saved to a server).'
    );
    showToast('success', 'Personal profile details updated in local demo state.');
    window.setTimeout(() => setIsSaving(false), 350);
  };

  const handleResetDemo = () => {
    requestConfirm({
      title: 'Reset Profile Details?',
      description:
        'Restore phone, university, location, GitHub, and LinkedIn fields back to the default sample profile?',
      confirmLabel: 'Reset Sample',
      tone: 'primary',
      onConfirm: () => {
        onResetProfile();
        setFieldErrors({});
        setPersonalSavedNotice('Profile fields restored to sample defaults.');
        showToast('info', 'Profile fields restored to sample defaults.');
      },
    });
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isUpdatingPassword) return;

    const result = authService.validatePasswordChange(
      currentPassword,
      newPassword,
      confirmPassword
    );
    if (!result.valid) {
      const msg = result.error ?? 'Password validation failed.';
      setPasswordMessage({ tone: 'error', text: msg });
      showToast('error', msg);
      return;
    }

    setIsUpdatingPassword(true);
    setPasswordMessage(null);
    const response = await changePassword(currentPassword, newPassword);
    setIsUpdatingPassword(false);

    if (!response.ok) {
      const msg = response.error ?? 'Unable to update password.';
      setPasswordMessage({ tone: 'error', text: msg });
      showToast('error', msg);
      return;
    }

    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    const successText =
      response.message ?? 'Password updated and prior sessions revoked.';
    setPasswordMessage({ tone: 'success', text: successText });
    showToast('success', successText);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Profile"
        subtitle="Manage permitted personal contact details while reviewing admin-controlled cohort records."
        breadcrumbSection="My Profile"
        onNavigateDashboard={onNavigateDashboard}
      />

      <DemoNoticeBanner message="Profile edits persist only in local browser demonstration storage. Password validation runs client-side without storing credentials or connecting to an authentication server." />

      {/* Identity Overview Card */}
      <section className="bg-white rounded-xl border border-[#E8E8E5] p-5 sm:p-6 shadow-[0_1px_2px_rgba(16,28,54,0.03)]">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-5">
          <div className="flex items-start sm:items-center gap-4">
            <UserAvatar
              src={profile.avatarUrl}
              name={profile.fullName}
              sizeClass="w-16 h-16 sm:w-20 sm:h-20"
              roundedClass="rounded-xl"
              textSizeClass="text-lg"
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <h2 className="font-display text-lg sm:text-xl font-semibold text-[#17233B]">
                  {profile.fullName}
                </h2>
                <StatusText label={profile.accountStatus} tone={accountStatusTone} />
              </div>
              <p className="font-support text-sm text-[#68738A] mt-0.5">
                {profile.roleTitle} · {profile.department}
              </p>
              <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#68738A]">
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-[#3157C8]" aria-hidden="true" />
                  <span>{profile.email}</span>
                </span>
                <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                  <Phone className="w-3.5 h-3.5 text-[#3157C8]" aria-hidden="true" />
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
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[#E8E8E5] bg-white hover:bg-[#FAF9F6] text-xs font-medium text-[#17233B] transition-colors whitespace-nowrap"
            >
              <Github className="w-4 h-4 text-[#17233B]" aria-hidden="true" />
              <span>GitHub Profile</span>
              <ExternalLink className="w-3 h-3 text-[#68738A]" aria-hidden="true" />
            </a>
            <a
              href={profile.linkedinUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[#E8E8E5] bg-white hover:bg-[#FAF9F6] text-xs font-medium text-[#17233B] transition-colors whitespace-nowrap"
            >
              <Linkedin className="w-4 h-4 text-[#3157C8]" aria-hidden="true" />
              <span>LinkedIn Profile</span>
              <ExternalLink className="w-3 h-3 text-[#68738A]" aria-hidden="true" />
            </a>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Editable Personal Details */}
        <section className="xl:col-span-7 bg-white rounded-xl border border-[#E8E8E5] p-5 sm:p-6 shadow-[0_1px_2px_rgba(16,28,54,0.03)]">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#EFEFE9]">
            <div>
              <h3 className="font-display text-base font-semibold text-[#17233B]">
                Permitted Personal Details
              </h3>
              <p className="font-support text-xs text-[#68738A] mt-0.5">
                Fields interns are permitted to keep updated in the portal
              </p>
            </div>
            <button
              type="button"
              disabled={isAccountDeactivated}
              onClick={handleResetDemo}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E8E8E5] bg-white text-xs font-medium text-[#68738A] hover:text-[#17233B] hover:bg-[#FAF9F6] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset Sample</span>
            </button>
          </div>

          <form onSubmit={handleSavePersonal} noValidate className="mt-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="profile-fullname" className="block text-xs font-medium text-[#68738A] mb-1.5">
                  Full Name (Primary Record)
                </label>
                <input
                  id="profile-fullname"
                  type="text"
                  value={profile.fullName}
                  disabled
                  className="w-full h-10 px-3 text-sm rounded-lg border border-[#E8E8E5] bg-[#FAF9F6] text-[#68738A] cursor-not-allowed"
                />
              </div>

              <div>
                <label htmlFor="profile-email" className="block text-xs font-medium text-[#68738A] mb-1.5">
                  Cohort Email (Primary Record)
                </label>
                <input
                  id="profile-email"
                  type="email"
                  value={profile.email}
                  disabled
                  className="w-full h-10 px-3 text-sm rounded-lg border border-[#E8E8E5] bg-[#FAF9F6] text-[#68738A] cursor-not-allowed"
                />
              </div>

              <div>
                <label htmlFor="profile-phone" className="block text-xs font-medium text-[#17233B] mb-1.5">
                  Phone Number *
                </label>
                <input
                  id="profile-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    setFieldErrors((prev) => ({ ...prev, phone: undefined }));
                  }}
                  className={`w-full h-10 px-3 text-sm rounded-lg border bg-white text-[#17233B] font-mono tabular-nums focus:outline-none focus:ring-2 ${
                    fieldErrors.phone
                      ? 'border-[#C44F55] focus:border-[#C44F55] focus:ring-[#C44F55]/15'
                      : 'border-[#E8E8E5] focus:border-[#3157C8] focus:ring-[#3157C8]/12'
                  }`}
                />
                {fieldErrors.phone && (
                  <p className="text-[11px] text-[#B54147] mt-1">{fieldErrors.phone}</p>
                )}
              </div>

              <div>
                <label htmlFor="profile-university" className="block text-xs font-medium text-[#17233B] mb-1.5">
                  University / Institute *
                </label>
                <input
                  id="profile-university"
                  type="text"
                  value={university}
                  onChange={(e) => {
                    setUniversity(e.target.value);
                    setFieldErrors((prev) => ({ ...prev, university: undefined }));
                  }}
                  className={`w-full h-10 px-3 text-sm rounded-lg border bg-white text-[#17233B] focus:outline-none focus:ring-2 ${
                    fieldErrors.university
                      ? 'border-[#C44F55] focus:border-[#C44F55] focus:ring-[#C44F55]/15'
                      : 'border-[#E8E8E5] focus:border-[#3157C8] focus:ring-[#3157C8]/12'
                  }`}
                />
                {fieldErrors.university && (
                  <p className="text-[11px] text-[#B54147] mt-1">{fieldErrors.university}</p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="profile-location" className="block text-xs font-medium text-[#17233B] mb-1.5">
                  City / Location *
                </label>
                <input
                  id="profile-location"
                  type="text"
                  value={location}
                  onChange={(e) => {
                    setLocation(e.target.value);
                    setFieldErrors((prev) => ({ ...prev, location: undefined }));
                  }}
                  className={`w-full h-10 px-3 text-sm rounded-lg border bg-white text-[#17233B] focus:outline-none focus:ring-2 ${
                    fieldErrors.location
                      ? 'border-[#C44F55] focus:border-[#C44F55] focus:ring-[#C44F55]/15'
                      : 'border-[#E8E8E5] focus:border-[#3157C8] focus:ring-[#3157C8]/12'
                  }`}
                />
                {fieldErrors.location && (
                  <p className="text-[11px] text-[#B54147] mt-1">{fieldErrors.location}</p>
                )}
              </div>

              <div>
                <label htmlFor="profile-github" className="block text-xs font-medium text-[#17233B] mb-1.5">
                  GitHub Profile URL *
                </label>
                <input
                  id="profile-github"
                  type="url"
                  value={githubUrl}
                  onChange={(e) => {
                    setGithubUrl(e.target.value);
                    setFieldErrors((prev) => ({ ...prev, githubUrl: undefined }));
                  }}
                  className={`w-full h-10 px-3 text-sm rounded-lg border bg-white text-[#17233B] focus:outline-none focus:ring-2 ${
                    fieldErrors.githubUrl
                      ? 'border-[#C44F55] focus:border-[#C44F55] focus:ring-[#C44F55]/15'
                      : 'border-[#E8E8E5] focus:border-[#3157C8] focus:ring-[#3157C8]/12'
                  }`}
                />
                {fieldErrors.githubUrl && (
                  <p className="text-[11px] text-[#B54147] mt-1">{fieldErrors.githubUrl}</p>
                )}
              </div>

              <div>
                <label htmlFor="profile-linkedin" className="block text-xs font-medium text-[#17233B] mb-1.5">
                  LinkedIn Profile URL *
                </label>
                <input
                  id="profile-linkedin"
                  type="url"
                  value={linkedinUrl}
                  onChange={(e) => {
                    setLinkedinUrl(e.target.value);
                    setFieldErrors((prev) => ({ ...prev, linkedinUrl: undefined }));
                  }}
                  className={`w-full h-10 px-3 text-sm rounded-lg border bg-white text-[#17233B] focus:outline-none focus:ring-2 ${
                    fieldErrors.linkedinUrl
                      ? 'border-[#C44F55] focus:border-[#C44F55] focus:ring-[#C44F55]/15'
                      : 'border-[#E8E8E5] focus:border-[#3157C8] focus:ring-[#3157C8]/12'
                  }`}
                />
                {fieldErrors.linkedinUrl && (
                  <p className="text-[11px] text-[#B54147] mt-1">{fieldErrors.linkedinUrl}</p>
                )}
              </div>
            </div>

            {personalSavedNotice && (
              <div className="rounded-lg bg-[#168568]/[0.07] border border-[#168568]/20 px-3.5 py-2.5 text-xs text-[#17233B] flex items-center gap-2">
                <Check className="w-4 h-4 text-[#168568] shrink-0" aria-hidden="true" />
                <span>{personalSavedNotice}</span>
              </div>
            )}

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={isSaving || isAccountDeactivated}
                className="px-4 py-2 rounded-lg bg-[#3157C8] hover:bg-[#2646A8] disabled:opacity-60 disabled:cursor-not-allowed text-white text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
              >
                {isAccountDeactivated
                  ? 'Account Deactivated'
                  : isSaving
                    ? 'Updating...'
                    : 'Update Preview Details'}
              </button>
            </div>
          </form>
        </section>

        {/* Right Column: Admin-Controlled Info & Password Change UI */}
        <div className="xl:col-span-5 space-y-5">
          {/* Admin-Controlled Information */}
          <section className="bg-white rounded-xl border border-[#E8E8E5] p-5 sm:p-6 shadow-[0_1px_2px_rgba(16,28,54,0.03)]">
            <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#EFEFE9]">
              <div>
                <h3 className="font-display text-base font-semibold text-[#17233B]">
                  Admin-Controlled Information
                </h3>
                <p className="font-support text-xs text-[#68738A] mt-0.5">
                  Managed by VIRELEO Program Administration (Read-Only)
                </p>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-[#68738A] shrink-0">
                <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Locked</span>
              </span>
            </div>

            <dl className="mt-3 divide-y divide-[#EFEFE9] text-sm">
              <div className="py-3 flex items-center justify-between gap-3">
                <dt className="text-xs text-[#68738A]">Department</dt>
                <dd className="font-medium text-[#17233B] text-right">{profile.department}</dd>
              </div>
              <div className="py-3 flex items-center justify-between gap-3">
                <dt className="text-xs text-[#68738A]">Internship Role</dt>
                <dd className="font-medium text-[#17233B] text-right">{profile.roleTitle}</dd>
              </div>
              <div className="py-3 flex items-center justify-between gap-3">
                <dt className="text-xs text-[#68738A]">Assigned Batch</dt>
                <dd className="font-mono text-xs font-medium text-[#17233B] text-right">
                  {profile.batchCode} · {profile.cohortName}
                </dd>
              </div>
              <div className="py-3 flex items-center justify-between gap-3">
                <dt className="text-xs text-[#68738A]">Supervisor / Mentor</dt>
                <dd className="font-medium text-[#17233B] text-right">{profile.mentorName}</dd>
              </div>
              <div className="py-3 flex items-center justify-between gap-3">
                <dt className="text-xs text-[#68738A]">Internship Start Date</dt>
                <dd className="font-mono text-xs font-medium text-[#17233B] tabular-nums">
                  {profile.startDate}
                </dd>
              </div>
              <div className="py-3 flex items-center justify-between gap-3">
                <dt className="text-xs text-[#68738A]">Internship End Date</dt>
                <dd className="font-mono text-xs font-medium text-[#17233B] tabular-nums">
                  {profile.endDate}
                </dd>
              </div>
              <div className="py-3 flex items-center justify-between gap-3">
                <dt className="text-xs text-[#68738A]">Account Status</dt>
                <dd>
                  <StatusText label={profile.accountStatus} tone={accountStatusTone} />
                </dd>
              </div>
            </dl>
          </section>

          {/* Password Change Interface */}
          <section className="bg-white rounded-xl border border-[#E8E8E5] p-5 sm:p-6 shadow-[0_1px_2px_rgba(16,28,54,0.03)]">
            <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#EFEFE9]">
              <div>
                <h3 className="font-display text-base font-semibold text-[#17233B]">
                  Change Account Password
                </h3>
                <p className="font-support text-xs text-[#68738A] mt-0.5">
                  Re-authenticates current password and revokes prior sessions
                </p>
              </div>
              <ShieldCheck className="w-4 h-4 text-[#8B78D8] shrink-0" aria-hidden="true" />
            </div>

            <form onSubmit={handlePasswordSubmit} noValidate className="mt-4 space-y-3.5">
              <div>
                <label htmlFor="pw-current" className="block text-xs font-medium text-[#17233B] mb-1">
                  Current Password
                </label>
                <input
                  id="pw-current"
                  type="password"
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter current password"
                  className="w-full h-9 px-3 text-sm rounded-lg border border-[#E8E8E5] bg-white text-[#17233B] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12"
                />
              </div>

              <div>
                <label htmlFor="pw-new" className="block text-xs font-medium text-[#17233B] mb-1">
                  New Password
                </label>
                <input
                  id="pw-new"
                  type="password"
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Min 8 chars, 1 uppercase, 1 number"
                  className="w-full h-9 px-3 text-sm rounded-lg border border-[#E8E8E5] bg-white text-[#17233B] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12"
                />
              </div>

              <div>
                <label htmlFor="pw-confirm" className="block text-xs font-medium text-[#17233B] mb-1">
                  Confirm New Password
                </label>
                <input
                  id="pw-confirm"
                  type="password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  className="w-full h-9 px-3 text-sm rounded-lg border border-[#E8E8E5] bg-white text-[#17233B] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12"
                />
              </div>

              {passwordMessage && (
                <div
                  className={`rounded-lg px-3 py-2 text-xs border ${
                    passwordMessage.tone === 'error'
                      ? 'bg-[#C44F55]/[0.07] border-[#C44F55]/20 text-[#B54147]'
                      : 'bg-[#168568]/[0.07] border-[#168568]/20 text-[#168568]'
                  }`}
                >
                  {passwordMessage.text}
                </div>
              )}

              <button
                type="submit"
                disabled={isAccountDeactivated || isUpdatingPassword}
                className="w-full py-2 px-4 rounded-lg bg-[#101C36] hover:bg-[#19284C] disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-medium transition-colors cursor-pointer"
              >
                {isUpdatingPassword ? 'Updating Password...' : 'Update Password'}
              </button>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
};
