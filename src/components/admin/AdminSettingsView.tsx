import React, { useEffect, useState } from 'react';
import { Plus, RotateCcw, Trash2 } from 'lucide-react';
import { usePortalState } from '../../context/PortalStateContext';
import { isValidDomain } from '../../utils/validation';
import { DemoNoticeBanner } from '../common/DemoNoticeBanner';
import { PageHeader } from '../layout/PageHeader';

interface AdminSettingsViewProps {
  onNavigateDashboard: () => void;
}

export const AdminSettingsView: React.FC<AdminSettingsViewProps> = ({
  onNavigateDashboard,
}) => {
  const {
    adminSettings,
    updateAdminSettings,
    resetAllDemoWorkspace,
    showToast,
    requestConfirm,
  } = usePortalState();

  const [orgName, setOrgName] = useState(adminSettings.orgName);
  const [orgDomain, setOrgDomain] = useState(adminSettings.orgDomain);
  const [orgTimezone, setOrgTimezone] = useState(adminSettings.orgTimezone);
  const [newDepartment, setNewDepartment] = useState('');
  const [newBatch, setNewBatch] = useState('');

  const [lateThresholdMins, setLateThresholdMins] = useState(adminSettings.lateThresholdMins);
  const [coreStart, setCoreStart] = useState(adminSettings.coreStart);
  const [coreEnd, setCoreEnd] = useState(adminSettings.coreEnd);
  const [newHoliday, setNewHoliday] = useState('');

  const [notifyLate, setNotifyLate] = useState(adminSettings.notifyLate);
  const [notifyTrialDue, setNotifyTrialDue] = useState(adminSettings.notifyTrialDue);
  const [notifyDailyDigest, setNotifyDailyDigest] = useState(adminSettings.notifyDailyDigest);

  const [offerTemplateTitle, setOfferTemplateTitle] = useState(adminSettings.offerTemplateTitle);
  const [certTemplateTitle, setCertTemplateTitle] = useState(adminSettings.certTemplateTitle);

  const [errors, setErrors] = useState<Record<string, string>>({});

  // Sync local draft fields if global workspace is reset
  useEffect(() => {
    setOrgName(adminSettings.orgName);
    setOrgDomain(adminSettings.orgDomain);
    setOrgTimezone(adminSettings.orgTimezone);
    setLateThresholdMins(adminSettings.lateThresholdMins);
    setCoreStart(adminSettings.coreStart);
    setCoreEnd(adminSettings.coreEnd);
    setNotifyLate(adminSettings.notifyLate);
    setNotifyTrialDue(adminSettings.notifyTrialDue);
    setNotifyDailyDigest(adminSettings.notifyDailyDigest);
    setOfferTemplateTitle(adminSettings.offerTemplateTitle);
    setCertTemplateTitle(adminSettings.certTemplateTitle);
  }, [adminSettings]);

  const handleSaveOrganization = () => {
    const nextErrors: Record<string, string> = {};
    if (orgName.trim().length < 2) {
      nextErrors.orgName = 'Organization name must be at least 2 characters.';
    }
    if (!isValidDomain(orgDomain)) {
      nextErrors.orgDomain = 'Enter a valid domain (e.g., vireleo.example).';
    }
    if (orgTimezone.trim().length < 2) {
      nextErrors.orgTimezone = 'Specify a valid timezone label.';
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors((prev) => ({ ...prev, ...nextErrors }));
      showToast('error', 'Fix highlighted organization fields.');
      return;
    }
    updateAdminSettings({
      orgName: orgName.trim(),
      orgDomain: orgDomain.trim(),
      orgTimezone: orgTimezone.trim(),
    });
    showToast('success', 'Organization profile saved to browser demo storage.');
  };

  const handleSaveAttendanceRules = () => {
    const nextErrors: Record<string, string> = {};
    if (lateThresholdMins < 0 || lateThresholdMins > 120 || Number.isNaN(lateThresholdMins)) {
      nextErrors.lateThreshold = 'Late threshold must be between 0 and 120 minutes.';
    }
    if (!coreStart || !coreEnd || coreStart >= coreEnd) {
      nextErrors.coreHours = 'Core end time must be later than core start time.';
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors((prev) => ({ ...prev, ...nextErrors }));
      showToast('error', 'Fix highlighted attendance rule fields.');
      return;
    }
    updateAdminSettings({
      lateThresholdMins,
      coreStart,
      coreEnd,
    });
    showToast('success', 'Attendance rules updated in browser demo storage.');
  };

  const handleAddDepartment = () => {
    const trimmed = newDepartment.trim();
    if (trimmed.length < 2) {
      showToast('error', 'Department name must be at least 2 characters.');
      return;
    }
    if (adminSettings.departments.some((d) => d.toLowerCase() === trimmed.toLowerCase())) {
      showToast('error', `"${trimmed}" already exists in departments.`);
      return;
    }
    updateAdminSettings({ departments: [...adminSettings.departments, trimmed] });
    setNewDepartment('');
    showToast('success', `Added department "${trimmed}" (synced across dropdowns).`);
  };

  const handleRemoveDepartment = (dept: string) => {
    if (adminSettings.departments.length <= 1) {
      showToast('error', 'At least one department must remain configured.');
      return;
    }
    updateAdminSettings({
      departments: adminSettings.departments.filter((item) => item !== dept),
    });
    showToast('info', `Removed department "${dept}".`);
  };

  const handleAddBatch = () => {
    const trimmed = newBatch.trim().toUpperCase();
    if (trimmed.length < 3) {
      showToast('error', 'Batch code must be at least 3 characters.');
      return;
    }
    if (adminSettings.batches.some((b) => b.toLowerCase() === trimmed.toLowerCase())) {
      showToast('error', `Batch "${trimmed}" already exists.`);
      return;
    }
    updateAdminSettings({ batches: [...adminSettings.batches, trimmed] });
    setNewBatch('');
    showToast('success', `Added batch "${trimmed}" (synced across dropdowns).`);
  };

  const handleRemoveBatch = (batch: string) => {
    if (adminSettings.batches.length <= 1) {
      showToast('error', 'At least one cohort batch must remain active.');
      return;
    }
    updateAdminSettings({
      batches: adminSettings.batches.filter((item) => item !== batch),
    });
    showToast('info', `Removed batch "${batch}".`);
  };

  const handleAddHoliday = () => {
    const trimmed = newHoliday.trim();
    if (trimmed.length < 4) {
      showToast('error', 'Enter a holiday date and label (e.g., 2027-01-01 · New Year).');
      return;
    }
    if (adminSettings.holidays.some((h) => h.toLowerCase() === trimmed.toLowerCase())) {
      showToast('error', 'This holiday entry already exists.');
      return;
    }
    updateAdminSettings({ holidays: [...adminSettings.holidays, trimmed] });
    setNewHoliday('');
    showToast('success', `Added holiday "${trimmed}".`);
  };

  const handleSaveTemplates = () => {
    if (offerTemplateTitle.trim().length < 4 || certTemplateTitle.trim().length < 4) {
      showToast('error', 'Template headers must be at least 4 characters.');
      return;
    }
    updateAdminSettings({
      notifyLate,
      notifyTrialDue,
      notifyDailyDigest,
      offerTemplateTitle: offerTemplateTitle.trim(),
      certTemplateTitle: certTemplateTitle.trim(),
    });
    showToast('success', 'Notification preferences & document templates saved (Demo).');
  };

  const handleResetWorkspace = () => {
    requestConfirm({
      title: 'Reset All VIRELEO Demo Data?',
      description:
        'This restores every Intern and Admin record (interns, attendance, reports, task packs, trials, documents, audit logs, and settings) to initial sample defaults.',
      confirmLabel: 'Reset Demo Data',
      tone: 'danger',
      onConfirm: () => {
        resetAllDemoWorkspace();
      },
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Admin Settings"
        subtitle="Configure organization profile, departments, batches, attendance policies, holidays, notifications, and document templates."
        breadcrumbRoot="VIRELEO Admin"
        breadcrumbSection="Settings"
        onNavigateDashboard={onNavigateDashboard}
        actions={
          <button
            type="button"
            onClick={handleResetWorkspace}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#C44F55]/25 bg-[#C44F55]/[0.08] hover:bg-[#C44F55]/[0.14] text-xs font-medium text-[#B54147] cursor-pointer whitespace-nowrap transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset Demo Workspace</span>
          </button>
        }
      />

      <DemoNoticeBanner message="Departments and cohort batches configured here immediately populate Intern Management and Weekly Task Builder dropdowns in local browser storage." />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Organization Information */}
        <section className="lg:col-span-6 bg-white rounded-xl border border-[#E8E8E5] p-5 sm:p-6 shadow-[0_1px_2px_rgba(16,28,54,0.03)] space-y-4">
          <h2 className="font-display text-base font-semibold text-[#17233B] pb-3 border-b border-[#EFEFE9]">
            Organization Information
          </h2>
          <div className="space-y-3 text-xs">
            <div>
              <label htmlFor="org-name" className="block font-medium text-[#17233B] mb-1">
                Organization Name
              </label>
              <input
                id="org-name"
                type="text"
                value={orgName}
                onChange={(e) => {
                  setOrgName(e.target.value);
                  setErrors((prev) => ({ ...prev, orgName: '' }));
                }}
                className="w-full h-9 px-3 rounded-lg border border-[#E8E8E5] bg-white text-[#17233B] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12 transition-colors"
              />
              {errors.orgName && <p className="text-[11px] text-[#B54147] mt-1">{errors.orgName}</p>}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="org-dom" className="block font-medium text-[#17233B] mb-1">
                  Portal Domain
                </label>
                <input
                  id="org-dom"
                  type="text"
                  value={orgDomain}
                  onChange={(e) => {
                    setOrgDomain(e.target.value);
                    setErrors((prev) => ({ ...prev, orgDomain: '' }));
                  }}
                  className="w-full h-9 px-3 rounded-lg border border-[#E8E8E5] bg-white text-[#17233B] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12 transition-colors"
                />
                {errors.orgDomain && (
                  <p className="text-[11px] text-[#B54147] mt-1">{errors.orgDomain}</p>
                )}
              </div>
              <div>
                <label htmlFor="org-tz" className="block font-medium text-[#17233B] mb-1">
                  Default Timezone
                </label>
                <input
                  id="org-tz"
                  type="text"
                  value={orgTimezone}
                  onChange={(e) => {
                    setOrgTimezone(e.target.value);
                    setErrors((prev) => ({ ...prev, orgTimezone: '' }));
                  }}
                  className="w-full h-9 px-3 rounded-lg border border-[#E8E8E5] bg-white text-[#17233B] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12 transition-colors"
                />
                {errors.orgTimezone && (
                  <p className="text-[11px] text-[#B54147] mt-1">{errors.orgTimezone}</p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={handleSaveOrganization}
              className="px-4 py-2 rounded-lg bg-[#101C36] hover:bg-[#192A4F] text-white font-medium cursor-pointer transition-colors whitespace-nowrap"
            >
              Save Organization (Demo)
            </button>
          </div>
        </section>

        {/* Attendance Rules, Late Thresholds & Working Hours */}
        <section className="lg:col-span-6 bg-white rounded-xl border border-[#E8E8E5] p-5 sm:p-6 shadow-[0_1px_2px_rgba(16,28,54,0.03)] space-y-4">
          <h2 className="font-display text-base font-semibold text-[#17233B] pb-3 border-b border-[#EFEFE9]">
            Attendance Rules &amp; Working Hours
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div>
              <label htmlFor="att-late" className="block font-medium text-[#17233B] mb-1">
                Late Threshold (mins)
              </label>
              <input
                id="att-late"
                type="number"
                min={0}
                max={120}
                value={lateThresholdMins}
                onChange={(e) => {
                  setLateThresholdMins(Number(e.target.value));
                  setErrors((prev) => ({ ...prev, lateThreshold: '' }));
                }}
                className="w-full h-9 px-3 font-mono tabular-nums rounded-lg border border-[#E8E8E5] bg-white text-[#17233B] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12 transition-colors"
              />
            </div>
            <div>
              <label htmlFor="att-start" className="block font-medium text-[#17233B] mb-1">
                Core Start Time
              </label>
              <input
                id="att-start"
                type="time"
                value={coreStart}
                onChange={(e) => {
                  setCoreStart(e.target.value);
                  setErrors((prev) => ({ ...prev, coreHours: '' }));
                }}
                className="w-full h-9 px-2.5 font-mono tabular-nums rounded-lg border border-[#E8E8E5] bg-white text-[#17233B] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12 transition-colors"
              />
            </div>
            <div>
              <label htmlFor="att-end" className="block font-medium text-[#17233B] mb-1">
                Core End Time
              </label>
              <input
                id="att-end"
                type="time"
                value={coreEnd}
                onChange={(e) => {
                  setCoreEnd(e.target.value);
                  setErrors((prev) => ({ ...prev, coreHours: '' }));
                }}
                className="w-full h-9 px-2.5 font-mono tabular-nums rounded-lg border border-[#E8E8E5] bg-white text-[#17233B] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12 transition-colors"
              />
            </div>
          </div>
          {errors.lateThreshold && (
            <p className="text-[11px] text-[#B54147]">{errors.lateThreshold}</p>
          )}
          {errors.coreHours && <p className="text-[11px] text-[#B54147]">{errors.coreHours}</p>}
          <button
            type="button"
            onClick={handleSaveAttendanceRules}
            className="px-4 py-2 rounded-lg bg-[#101C36] hover:bg-[#192A4F] text-white text-xs font-medium cursor-pointer transition-colors whitespace-nowrap"
          >
            Apply Attendance Rules (Demo)
          </button>
        </section>

        {/* Departments & Batches */}
        <section className="lg:col-span-6 bg-white rounded-xl border border-[#E8E8E5] p-5 sm:p-6 shadow-[0_1px_2px_rgba(16,28,54,0.03)] space-y-4">
          <h2 className="font-display text-base font-semibold text-[#17233B] pb-3 border-b border-[#EFEFE9]">
            Departments &amp; Cohort Batches
          </h2>

          <div className="space-y-3 text-xs">
            <div>
              <span className="font-semibold text-[#68738A]">Departments</span>
              <div className="mt-2 space-y-1.5">
                {adminSettings.departments.map((d) => (
                  <div
                    key={d}
                    className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#FAF9F6] border border-[#E8E8E5]"
                  >
                    <span className="font-medium text-[#17233B]">{d}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveDepartment(d)}
                      className="text-[#B54147] hover:opacity-80 cursor-pointer"
                      aria-label={`Remove ${d}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
              <div className="mt-2 flex gap-2">
                <input
                  type="text"
                  value={newDepartment}
                  onChange={(e) => setNewDepartment(e.target.value)}
                  placeholder="Add department..."
                  className="flex-1 min-w-0 h-8 px-2.5 rounded-lg border border-[#E8E8E5] bg-white text-[#17233B] placeholder:text-[#68738A] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12 transition-colors"
                />
                <button
                  type="button"
                  onClick={handleAddDepartment}
                  className="px-3 h-8 rounded-lg bg-[#101C36] hover:bg-[#192A4F] text-white inline-flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Add</span>
                </button>
              </div>
            </div>

            <div className="pt-3 border-t border-[#EFEFE9]">
              <span className="font-semibold text-[#68738A]">Active Batches</span>
              <div className="mt-2 space-y-1.5">
                {adminSettings.batches.map((b) => (
                  <div
                    key={b}
                    className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#FAF9F6] border border-[#E8E8E5]"
                  >
                    <span className="font-mono tabular-nums font-medium text-[#17233B]">{b}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveBatch(b)}
                      className="text-[#B54147] hover:opacity-80 cursor-pointer"
                      aria-label={`Remove ${b}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
              <div className="mt-2 flex gap-2">
                <input
                  type="text"
                  value={newBatch}
                  onChange={(e) => setNewBatch(e.target.value)}
                  placeholder="e.g., BATCH-W27-ENG-01"
                  className="flex-1 min-w-0 h-8 px-2.5 font-mono rounded-lg border border-[#E8E8E5] bg-white text-[#17233B] placeholder:text-[#68738A] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12 transition-colors"
                />
                <button
                  type="button"
                  onClick={handleAddBatch}
                  className="px-3 h-8 rounded-lg bg-[#101C36] hover:bg-[#192A4F] text-white inline-flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Add</span>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Holidays, Notification Preferences & Document Templates */}
        <div className="lg:col-span-6 space-y-5">
          <section className="bg-white rounded-xl border border-[#E8E8E5] p-5 sm:p-6 shadow-[0_1px_2px_rgba(16,28,54,0.03)] space-y-3 text-xs">
            <h2 className="font-display text-base font-semibold text-[#17233B] pb-3 border-b border-[#EFEFE9]">
              Observed Holidays
            </h2>
            <div className="space-y-1.5">
              {adminSettings.holidays.map((h) => (
                <div
                  key={h}
                  className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#FAF9F6] border border-[#E8E8E5]"
                >
                  <span className="font-mono tabular-nums text-[#17233B]">{h}</span>
                  <button
                    type="button"
                    onClick={() => {
                      updateAdminSettings({
                        holidays: adminSettings.holidays.filter((item) => item !== h),
                      });
                      showToast('info', `Removed holiday "${h}".`);
                    }}
                    className="text-[#B54147] hover:opacity-80 cursor-pointer"
                    aria-label={`Remove ${h}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={newHoliday}
                onChange={(e) => setNewHoliday(e.target.value)}
                placeholder="YYYY-MM-DD · Holiday Name"
                className="flex-1 min-w-0 h-8 px-2.5 rounded-lg border border-[#E8E8E5] bg-white text-[#17233B] placeholder:text-[#68738A] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12 transition-colors"
              />
              <button
                type="button"
                onClick={handleAddHoliday}
                className="px-3 h-8 rounded-lg bg-[#101C36] hover:bg-[#192A4F] text-white cursor-pointer transition-colors whitespace-nowrap"
              >
                Add
              </button>
            </div>
          </section>

          <section className="bg-white rounded-xl border border-[#E8E8E5] p-5 sm:p-6 shadow-[0_1px_2px_rgba(16,28,54,0.03)] space-y-3 text-xs">
            <h2 className="font-display text-base font-semibold text-[#17233B] pb-3 border-b border-[#EFEFE9]">
              Notification Preferences &amp; Document Templates
            </h2>

            <div className="space-y-2">
              {[
                {
                  label: 'Alert admins when attendance late threshold is exceeded',
                  checked: notifyLate,
                  set: setNotifyLate,
                },
                {
                  label: 'Remind supervisors 48h before trial end dates',
                  checked: notifyTrialDue,
                  set: setNotifyTrialDue,
                },
                {
                  label: 'Daily cohort summary digest email',
                  checked: notifyDailyDigest,
                  set: setNotifyDailyDigest,
                },
              ].map((pref) => (
                <label key={pref.label} className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={pref.checked}
                    onChange={(e) => pref.set(e.target.checked)}
                    className="rounded border-[#D5D5CF] text-[#3157C8] focus:ring-[#3157C8]/20"
                  />
                  <span className="font-support text-[#4D5870]">{pref.label}</span>
                </label>
              ))}
            </div>

            <div className="pt-3 border-t border-[#EFEFE9] space-y-2.5">
              <div>
                <label htmlFor="tpl-offer" className="block font-medium text-[#17233B] mb-1">
                  Offer Letter Template Header
                </label>
                <input
                  id="tpl-offer"
                  type="text"
                  value={offerTemplateTitle}
                  onChange={(e) => setOfferTemplateTitle(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-[#E8E8E5] bg-white text-[#17233B] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12 transition-colors"
                />
              </div>
              <div>
                <label htmlFor="tpl-cert" className="block font-medium text-[#17233B] mb-1">
                  Certificate Template Header
                </label>
                <input
                  id="tpl-cert"
                  type="text"
                  value={certTemplateTitle}
                  onChange={(e) => setCertTemplateTitle(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-[#E8E8E5] bg-white text-[#17233B] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12 transition-colors"
                />
              </div>
              <button
                type="button"
                onClick={handleSaveTemplates}
                className="px-4 py-2 rounded-lg bg-[#3157C8] hover:bg-[#2646A8] text-white font-medium cursor-pointer transition-colors whitespace-nowrap"
              >
                Save Template &amp; Preferences (Demo)
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
