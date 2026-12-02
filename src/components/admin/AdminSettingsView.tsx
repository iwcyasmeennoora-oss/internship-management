import React, { useState } from 'react';
import { Check, Plus, Trash2 } from 'lucide-react';
import { DemoNoticeBanner } from '../common/DemoNoticeBanner';
import { PageHeader } from '../layout/PageHeader';

interface AdminSettingsViewProps {
  onNavigateDashboard: () => void;
}

export const AdminSettingsView: React.FC<AdminSettingsViewProps> = ({
  onNavigateDashboard,
}) => {
  const [orgName, setOrgName] = useState('VIRELEO Technology Labs');
  const [orgDomain, setOrgDomain] = useState('vireleo.example');
  const [orgTimezone, setOrgTimezone] = useState('America/Los_Angeles (PT)');

  const [departments, setDepartments] = useState([
    'Platform & Product Systems',
    'Frontend Engineering',
    'Data & Analytics',
    'Quality & Reliability',
  ]);
  const [newDepartment, setNewDepartment] = useState('');

  const [batches, setBatches] = useState([
    'BATCH-F26-ENG-04',
    'BATCH-F26-DATA-02',
    'BATCH-F26-QA-01',
    'BATCH-S26-ENG-03',
  ]);
  const [newBatch, setNewBatch] = useState('');

  const [lateThresholdMins, setLateThresholdMins] = useState(15);
  const [coreStart, setCoreStart] = useState('09:00');
  const [coreEnd, setCoreEnd] = useState('17:00');
  const [holidays, setHolidays] = useState([
    '2026-11-11 · Veterans Day',
    '2026-11-26 · Studio Thanksgiving Holiday',
    '2026-12-25 · Winter Studio Break',
  ]);
  const [newHoliday, setNewHoliday] = useState('');

  const [notifyLate, setNotifyLate] = useState(true);
  const [notifyTrialDue, setNotifyTrialDue] = useState(true);
  const [notifyDailyDigest, setNotifyDailyDigest] = useState(false);

  const [offerTemplateTitle, setOfferTemplateTitle] = useState(
    'VIRELEO Official Internship Offer Letter — Cohort Standard v2.4'
  );
  const [certTemplateTitle, setCertTemplateTitle] = useState(
    'VIRELEO Verified Completion Certificate — 12-Week Program'
  );
  const [savedBanner, setSavedBanner] = useState<string | null>(null);

  const handlePreviewSave = (sectionLabel: string) => {
    setSavedBanner(`${sectionLabel} updated in local Phase 3 preview state (not persisted to a server).`);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Admin Settings"
        subtitle="Configure organization profile, departments, batches, attendance policies, holidays, notifications, and document templates."
        breadcrumbRoot="VIRELEO Admin"
        breadcrumbSection="Settings"
        onNavigateDashboard={onNavigateDashboard}
      />

      <DemoNoticeBanner message="All configuration controls in Admin Settings demonstrate UI structure and local preview state without server persistence." />

      {savedBanner && (
        <div className="rounded-lg bg-white border border-emerald-200 px-4 py-2.5 text-xs text-emerald-900 flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>{savedBanner}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Organization Information */}
        <section className="lg:col-span-6 bg-white rounded-xl border border-slate-200/90 p-5 sm:p-6 shadow-[0_1px_2px_rgba(11,21,48,0.04)] space-y-4">
          <h2 className="text-base font-semibold text-[#0B1530] pb-3 border-b border-slate-100">
            Organization Information
          </h2>
          <div className="space-y-3 text-xs">
            <div>
              <label htmlFor="org-name" className="block font-medium text-[#0B1530] mb-1">
                Organization Name
              </label>
              <input
                id="org-name"
                type="text"
                value={orgName}
                onChange={(e) => setOrgName(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-slate-200 text-[#0B1530]"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="org-dom" className="block font-medium text-[#0B1530] mb-1">
                  Portal Domain
                </label>
                <input
                  id="org-dom"
                  type="text"
                  value={orgDomain}
                  onChange={(e) => setOrgDomain(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 text-[#0B1530]"
                />
              </div>
              <div>
                <label htmlFor="org-tz" className="block font-medium text-[#0B1530] mb-1">
                  Default Timezone
                </label>
                <input
                  id="org-tz"
                  type="text"
                  value={orgTimezone}
                  onChange={(e) => setOrgTimezone(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 text-[#0B1530]"
                />
              </div>
            </div>
            <button
              type="button"
              onClick={() => handlePreviewSave('Organization information')}
              className="px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1d4ed8] text-white font-medium cursor-pointer"
            >
              Update Preview
            </button>
          </div>
        </section>

        {/* Attendance Rules, Late Thresholds & Working Hours */}
        <section className="lg:col-span-6 bg-white rounded-xl border border-slate-200/90 p-5 sm:p-6 shadow-[0_1px_2px_rgba(11,21,48,0.04)] space-y-4">
          <h2 className="text-base font-semibold text-[#0B1530] pb-3 border-b border-slate-100">
            Attendance Rules &amp; Working Hours
          </h2>
          <div className="grid grid-cols-3 gap-3 text-xs">
            <div>
              <label htmlFor="att-late" className="block font-medium text-[#0B1530] mb-1">
                Late Threshold (mins)
              </label>
              <input
                id="att-late"
                type="number"
                value={lateThresholdMins}
                onChange={(e) => setLateThresholdMins(Number(e.target.value) || 0)}
                className="w-full h-9 px-3 font-mono rounded-lg border border-slate-200 text-[#0B1530]"
              />
            </div>
            <div>
              <label htmlFor="att-start" className="block font-medium text-[#0B1530] mb-1">
                Core Start Time
              </label>
              <input
                id="att-start"
                type="time"
                value={coreStart}
                onChange={(e) => setCoreStart(e.target.value)}
                className="w-full h-9 px-2.5 rounded-lg border border-slate-200 text-[#0B1530]"
              />
            </div>
            <div>
              <label htmlFor="att-end" className="block font-medium text-[#0B1530] mb-1">
                Core End Time
              </label>
              <input
                id="att-end"
                type="time"
                value={coreEnd}
                onChange={(e) => setCoreEnd(e.target.value)}
                className="w-full h-9 px-2.5 rounded-lg border border-slate-200 text-[#0B1530]"
              />
            </div>
          </div>
          <button
            type="button"
            onClick={() => handlePreviewSave('Attendance rules')}
            className="px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1d4ed8] text-white text-xs font-medium cursor-pointer"
          >
            Apply Attendance Rules (Demo)
          </button>
        </section>

        {/* Departments & Batches */}
        <section className="lg:col-span-6 bg-white rounded-xl border border-slate-200/90 p-5 sm:p-6 shadow-[0_1px_2px_rgba(11,21,48,0.04)] space-y-4">
          <h2 className="text-base font-semibold text-[#0B1530] pb-3 border-b border-slate-100">
            Departments &amp; Cohort Batches
          </h2>

          <div className="space-y-3 text-xs">
            <div>
              <span className="font-semibold text-[#64748B]">Departments</span>
              <div className="mt-2 space-y-1.5">
                {departments.map((d) => (
                  <div
                    key={d}
                    className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#F5F7FC] border border-slate-200/70"
                  >
                    <span className="font-medium text-[#0B1530]">{d}</span>
                    <button
                      type="button"
                      onClick={() => setDepartments((prev) => prev.filter((item) => item !== d))}
                      className="text-rose-600 hover:text-rose-800 cursor-pointer"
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
                  className="flex-1 h-8 px-2.5 rounded-lg border border-slate-200"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newDepartment.trim()) return;
                    setDepartments((prev) => [...prev, newDepartment.trim()]);
                    setNewDepartment('');
                  }}
                  className="px-3 h-8 rounded-lg bg-[#0B1530] text-white inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add</span>
                </button>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100">
              <span className="font-semibold text-[#64748B]">Active Batches</span>
              <div className="mt-2 space-y-1.5">
                {batches.map((b) => (
                  <div
                    key={b}
                    className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#F5F7FC] border border-slate-200/70"
                  >
                    <span className="font-mono font-medium text-[#0B1530]">{b}</span>
                    <button
                      type="button"
                      onClick={() => setBatches((prev) => prev.filter((item) => item !== b))}
                      className="text-rose-600 hover:text-rose-800 cursor-pointer"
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
                  className="flex-1 h-8 px-2.5 font-mono rounded-lg border border-slate-200"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newBatch.trim()) return;
                    setBatches((prev) => [...prev, newBatch.trim()]);
                    setNewBatch('');
                  }}
                  className="px-3 h-8 rounded-lg bg-[#0B1530] text-white inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add</span>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Holidays, Notification Preferences & Document Templates */}
        <div className="lg:col-span-6 space-y-5">
          <section className="bg-white rounded-xl border border-slate-200/90 p-5 sm:p-6 shadow-[0_1px_2px_rgba(11,21,48,0.04)] space-y-3 text-xs">
            <h2 className="text-base font-semibold text-[#0B1530] pb-3 border-b border-slate-100">
              Observed Holidays
            </h2>
            <div className="space-y-1.5">
              {holidays.map((h) => (
                <div
                  key={h}
                  className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#F5F7FC] border border-slate-200/70"
                >
                  <span className="font-mono text-[#0B1530]">{h}</span>
                  <button
                    type="button"
                    onClick={() => setHolidays((prev) => prev.filter((item) => item !== h))}
                    className="text-rose-600 cursor-pointer"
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
                className="flex-1 h-8 px-2.5 rounded-lg border border-slate-200"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newHoliday.trim()) return;
                  setHolidays((prev) => [...prev, newHoliday.trim()]);
                  setNewHoliday('');
                }}
                className="px-3 h-8 rounded-lg bg-[#0B1530] text-white cursor-pointer"
              >
                Add
              </button>
            </div>
          </section>

          <section className="bg-white rounded-xl border border-slate-200/90 p-5 sm:p-6 shadow-[0_1px_2px_rgba(11,21,48,0.04)] space-y-3 text-xs">
            <h2 className="text-base font-semibold text-[#0B1530] pb-3 border-b border-slate-100">
              Notification Preferences &amp; Document Templates
            </h2>

            <div className="space-y-2">
              {[
                { label: 'Alert admins when attendance late threshold is exceeded', checked: notifyLate, set: setNotifyLate },
                { label: 'Remind supervisors 48h before trial end dates', checked: notifyTrialDue, set: setNotifyTrialDue },
                { label: 'Daily cohort summary digest email', checked: notifyDailyDigest, set: setNotifyDailyDigest },
              ].map((pref) => (
                <label key={pref.label} className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={pref.checked}
                    onChange={(e) => pref.set(e.target.checked)}
                    className="rounded border-slate-300 text-[#2563EB]"
                  />
                  <span className="text-[#0B1530]">{pref.label}</span>
                </label>
              ))}
            </div>

            <div className="pt-3 border-t border-slate-100 space-y-2.5">
              <div>
                <label htmlFor="tpl-offer" className="block font-medium text-[#0B1530] mb-1">
                  Offer Letter Template Header
                </label>
                <input
                  id="tpl-offer"
                  type="text"
                  value={offerTemplateTitle}
                  onChange={(e) => setOfferTemplateTitle(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 text-[#0B1530]"
                />
              </div>
              <div>
                <label htmlFor="tpl-cert" className="block font-medium text-[#0B1530] mb-1">
                  Certificate Template Header
                </label>
                <input
                  id="tpl-cert"
                  type="text"
                  value={certTemplateTitle}
                  onChange={(e) => setCertTemplateTitle(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 text-[#0B1530]"
                />
              </div>
              <button
                type="button"
                onClick={() => handlePreviewSave('Templates & notification preferences')}
                className="px-4 py-2 rounded-lg bg-[#6D43E8] hover:bg-[#5b35cb] text-white font-medium cursor-pointer"
              >
                Save Template Preview
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
