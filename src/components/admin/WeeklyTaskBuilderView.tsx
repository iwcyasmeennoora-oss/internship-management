import React, { useMemo, useState } from 'react';
import { Eye, FilePlus2, Send } from 'lucide-react';
import { usePortalState } from '../../context/PortalStateContext';
import { AdminDepartment, AdminInternRecord, AdminTaskPack } from '../../types/admin';
import { isDateRangeValid } from '../../utils/validation';
import { DemoNoticeBanner } from '../common/DemoNoticeBanner';
import { StatusText } from '../common/StatusText';
import { PageHeader } from '../layout/PageHeader';

interface WeeklyTaskBuilderViewProps {
  interns: AdminInternRecord[];
  taskPacks: AdminTaskPack[];
  onPublishPack: (pack: AdminTaskPack) => void;
  onNavigateDashboard: () => void;
}

const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'] as const;

export const WeeklyTaskBuilderView: React.FC<WeeklyTaskBuilderViewProps> = ({
  interns,
  taskPacks,
  onPublishPack,
  onNavigateDashboard,
}) => {
  const { adminSettings, showToast } = usePortalState();
  const departmentOptions = useMemo(
    () => ['All Departments', ...adminSettings.departments],
    [adminSettings.departments]
  );
  const batchOptions = adminSettings.batches;

  const [title, setTitle] = useState('Week 7 — API Contracts & Error Boundary Hardening');
  const [description, setDescription] = useState(
    'Design resilient client-side state transitions, document edge cases, and present a Friday live walkthrough.'
  );
  const [department, setDepartment] = useState<string>(
    adminSettings.departments[1] ?? 'Frontend Engineering'
  );
  const [batch, setBatch] = useState<string>(batchOptions[0] ?? 'BATCH-F26-ENG-04');
  const [selectedInterns, setSelectedInterns] = useState<string[]>(['Daniel Mercer', 'Priya Nair']);
  const [weekNumber, setWeekNumber] = useState(7);
  const [startDate, setStartDate] = useState('2026-12-07');
  const [endDate, setEndDate] = useState('2026-12-11');

  const [dailyInstructions, setDailyInstructions] = useState<
    AdminTaskPack['dailyInstructions']
  >(
    WEEKDAYS.map((day, idx) => ({
      day,
      instruction:
        idx === 4
          ? 'Deliver Friday live demonstration & attach video walkthrough'
          : `Complete ${day} sprint deliverable and update daily log`,
      deadline: idx === 4 ? '03:00 PM' : '06:00 PM',
      mandatory: true,
    }))
  );

  const [requireGithub, setRequireGithub] = useState(true);
  const [requireLiveUrl, setRequireLiveUrl] = useState(true);
  const [requireFridayDemo, setRequireFridayDemo] = useState(true);
  const [requireLinkedIn, setRequireLinkedIn] = useState(false);
  const [rubric, setRubric] = useState(
    'Architecture clarity (35%), Responsive & accessible UI (35%), Evidence & demo delivery (30%).'
  );
  const [previewMode, setPreviewMode] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const toggleIntern = (name: string) => {
    setSelectedInterns((prev) =>
      prev.includes(name) ? prev.filter((n) => n !== name) : [...prev, name]
    );
  };

  const updateDailyRow = (
    index: number,
    patch: Partial<AdminTaskPack['dailyInstructions'][number]>
  ) => {
    setDailyInstructions((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, ...patch } : row))
    );
  };

  const validatePack = (): Record<string, string> => {
    const next: Record<string, string> = {};
    if (title.trim().length < 4) {
      next.title = 'Task pack title must be at least 4 characters.';
    }
    if (description.trim().length < 10) {
      next.description = 'Description must be at least 10 characters.';
    }
    if (weekNumber < 1 || weekNumber > 24 || Number.isNaN(weekNumber)) {
      next.weekNumber = 'Week number must be between 1 and 24.';
    }
    if (!isDateRangeValid(startDate, endDate)) {
      next.dates = 'End date must be on or after the start date.';
    }
    if (dailyInstructions.some((row) => row.instruction.trim().length < 4)) {
      next.daily = 'Each weekday instruction must be at least 4 characters.';
    }
    if (rubric.trim().length < 5) {
      next.rubric = 'Evaluation rubric must be at least 5 characters.';
    }
    const duplicate = taskPacks.some(
      (p) =>
        p.title.toLowerCase() === title.trim().toLowerCase() &&
        p.weekNumber === weekNumber &&
        p.batch === batch
    );
    if (duplicate) {
      next.title = 'A task pack with this title already exists for this week and batch.';
    }
    return next;
  };

  const buildDraftPack = (published = true): AdminTaskPack => {
    const selectedInternIds = interns
      .filter((i) => selectedInterns.includes(i.name))
      .map((i) => i.id);

    return {
      id: `pack-demo-${Date.now()}`,
      title: title.trim() || `Week ${weekNumber} Task Pack`,
      description: description.trim(),
      department: department as AdminDepartment | 'All Departments',
      batch: batch.trim(),
      selectedInternIds,
      selectedInterns,
      weekNumber,
      startDate,
      endDate,
      dailyInstructions,
      requireGithub,
      requireLiveUrl,
      requireFridayDemo,
      requireLinkedIn,
      rubric: rubric.trim(),
      published,
      publishedLabel: published
        ? `Published · Week ${weekNumber}`
        : `Unpublished Draft · Week ${weekNumber}`,
    };
  };

  const handleTogglePreview = () => {
    if (!previewMode) {
      const nextErrors = validatePack();
      if (Object.keys(nextErrors).length > 0) {
        setErrors(nextErrors);
        showToast('error', 'Fix highlighted task pack fields before previewing.');
        return;
      }
      setErrors({});
    }
    setPreviewMode((prev) => !prev);
  };

  const handlePublish = (published = true) => {
    const nextErrors = validatePack();
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setPreviewMode(false);
      showToast('error', 'Resolve task pack validation errors before saving.');
      return;
    }

    const newPack = buildDraftPack(published);
    onPublishPack(newPack);
    setPreviewMode(false);
    setErrors({});
    showToast(
      published ? 'success' : 'info',
      published
        ? `Published "${newPack.title}" to assigned Intern Weekly Tasks (Demo).`
        : `Saved "${newPack.title}" as an unpublished draft (not visible to interns).`
    );
  };

  const draftPreview = buildDraftPack();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Weekly Task Builder"
        subtitle="Configure Monday–Friday instructions, deadlines, deliverable requirements, and rubric before publishing."
        breadcrumbRoot="VIRELEO Admin"
        breadcrumbSection="Weekly Task Builder"
        onNavigateDashboard={onNavigateDashboard}
        actions={
          <button
            type="button"
            onClick={handleTogglePreview}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#E8E8E5] bg-white hover:bg-[#FAF9F6] text-xs sm:text-sm font-medium text-[#17233B] cursor-pointer whitespace-nowrap transition-colors"
          >
            <Eye className="w-4 h-4 text-[#3157C8]" />
            <span>{previewMode ? 'Back to Builder' : 'Preview Task Pack'}</span>
          </button>
        }
      />

      <DemoNoticeBanner message="Task pack previews and publishing validate locally and persist to browser demonstration state only." />

      {previewMode ? (
        <section className="bg-white rounded-xl border border-[#E8E8E5] p-5 sm:p-6 shadow-[0_1px_2px_rgba(16,28,54,0.03)] space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#EFEFE9]">
            <div>
              <div className="text-xs font-medium text-[#6F5CC4]">
                Task Pack Preview · Week {draftPreview.weekNumber}
              </div>
              <h2 className="font-display text-lg font-semibold text-[#17233B] mt-1">
                {draftPreview.title}
              </h2>
              <p className="text-xs text-[#68738A] mt-1 tabular-nums">
                {draftPreview.department} · <span className="font-mono">{draftPreview.batch}</span> ·{' '}
                <span className="font-mono">
                  {draftPreview.startDate} → {draftPreview.endDate}
                </span>
              </p>
            </div>
            <StatusText label="Preview Ready" tone="info" />
          </div>

          <p className="font-support text-sm text-[#4D5870] leading-relaxed">{draftPreview.description}</p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="rounded-lg bg-[#FAF9F6] border border-[#E8E8E5] p-4">
              <div className="font-semibold text-[#17233B] mb-1">Assigned Interns</div>
              <p className="font-support text-[#68738A]">
                {draftPreview.selectedInterns.length > 0
                  ? draftPreview.selectedInterns.join(', ')
                  : 'All interns in selected batch'}
              </p>
            </div>
            <div className="rounded-lg bg-[#FAF9F6] border border-[#E8E8E5] p-4">
              <div className="font-semibold text-[#17233B] mb-1">Required Deliverable Links</div>
              <p className="font-support text-[#68738A]">
                {[
                  draftPreview.requireGithub && 'GitHub Repo',
                  draftPreview.requireLiveUrl && 'Live Project URL',
                  draftPreview.requireFridayDemo && 'Friday Demo',
                  draftPreview.requireLinkedIn && 'LinkedIn Post Proof',
                ]
                  .filter(Boolean)
                  .join(' · ') || 'None specified'}
              </p>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold text-[#68738A] mb-2">
              Monday–Friday Schedule
            </h3>
            <div className="divide-y divide-[#EFEFE9] border border-[#E8E8E5] rounded-lg">
              {draftPreview.dailyInstructions.map((row) => (
                <div
                  key={row.day}
                  className="p-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs"
                >
                  <div>
                    <span className="font-semibold text-[#17233B]">{row.day}: </span>
                    <span className="font-support text-[#4D5870]">{row.instruction}</span>
                  </div>
                  <div className="flex items-center gap-3 shrink-0 tabular-nums">
                    <span className={row.mandatory ? 'text-[#6F5CC4] font-medium' : 'text-[#68738A]'}>
                      {row.mandatory ? 'Mandatory' : 'Optional'}
                    </span>
                    <span className="font-mono text-[#17233B]">{row.deadline}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-lg bg-[#FAF9F6] border border-[#E8E8E5] p-4 text-xs">
            <span className="font-semibold text-[#17233B]">Evaluation Rubric: </span>
            <span className="font-support text-[#4D5870]">{draftPreview.rubric}</span>
          </div>

          <div className="flex flex-wrap justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setPreviewMode(false)}
              className="px-4 py-2 rounded-lg border border-[#E8E8E5] bg-white hover:bg-[#FAF9F6] text-xs font-medium text-[#17233B] cursor-pointer transition-colors whitespace-nowrap"
            >
              Edit Fields
            </button>
            <button
              type="button"
              onClick={() => handlePublish(false)}
              className="px-4 py-2 rounded-lg border border-[#E8E8E5] bg-[#FAF9F6] hover:bg-[#EFEFE9] text-xs font-medium text-[#17233B] cursor-pointer transition-colors whitespace-nowrap"
            >
              Save Unpublished Draft
            </button>
            <button
              type="button"
              onClick={() => handlePublish(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#101C36] hover:bg-[#192A4F] text-white text-xs font-medium cursor-pointer transition-colors whitespace-nowrap"
            >
              <Send className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Publish Task Pack (Demo)</span>
            </button>
          </div>
        </section>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Builder Form */}
          <section className="xl:col-span-8 bg-white rounded-xl border border-[#E8E8E5] p-5 sm:p-6 shadow-[0_1px_2px_rgba(16,28,54,0.03)] space-y-5">
            <div className="flex items-center gap-2 pb-4 border-b border-[#EFEFE9]">
              <FilePlus2 className="w-4 h-4 text-[#3157C8]" aria-hidden="true" />
              <h2 className="font-display text-base font-semibold text-[#17233B]">
                Task Pack Configuration
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label htmlFor="tb-title" className="block text-xs font-medium text-[#17233B] mb-1">
                  Task Pack Title *
                </label>
                <input
                  id="tb-title"
                  type="text"
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    setErrors((prev) => ({ ...prev, title: '' }));
                  }}
                  className="w-full h-9 px-3 text-sm rounded-lg border border-[#E8E8E5] bg-white text-[#17233B] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12 transition-colors"
                />
                {errors.title && <p className="text-[11px] text-[#B54147] mt-1">{errors.title}</p>}
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="tb-desc" className="block text-xs font-medium text-[#17233B] mb-1">
                  Description *
                </label>
                <textarea
                  id="tb-desc"
                  rows={2}
                  value={description}
                  onChange={(e) => {
                    setDescription(e.target.value);
                    setErrors((prev) => ({ ...prev, description: '' }));
                  }}
                  className="w-full p-2.5 text-sm rounded-lg border border-[#E8E8E5] bg-white text-[#17233B] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12 transition-colors"
                />
                {errors.description && (
                  <p className="text-[11px] text-[#B54147] mt-1">{errors.description}</p>
                )}
              </div>

              <div>
                <label htmlFor="tb-dept" className="block text-xs font-medium text-[#17233B] mb-1">
                  Department
                </label>
                <select
                  id="tb-dept"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="w-full h-9 px-2.5 text-xs rounded-lg border border-[#E8E8E5] bg-white text-[#17233B] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12 transition-colors"
                >
                  {departmentOptions.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="tb-batch" className="block text-xs font-medium text-[#17233B] mb-1">
                  Batch
                </label>
                <select
                  id="tb-batch"
                  value={batch}
                  onChange={(e) => setBatch(e.target.value)}
                  className="w-full h-9 px-2.5 text-xs font-mono rounded-lg border border-[#E8E8E5] bg-white text-[#17233B] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12 transition-colors"
                >
                  {batchOptions.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:col-span-2">
                <div>
                  <label htmlFor="tb-week" className="block text-xs font-medium text-[#17233B] mb-1">
                    Week # (1–24)
                  </label>
                  <input
                    id="tb-week"
                    type="number"
                    min={1}
                    max={24}
                    value={weekNumber}
                    onChange={(e) => {
                      setWeekNumber(Number(e.target.value) || 0);
                      setErrors((prev) => ({ ...prev, weekNumber: '' }));
                    }}
                    className="w-full h-9 px-3 text-xs font-mono tabular-nums rounded-lg border border-[#E8E8E5] bg-white text-[#17233B] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12 transition-colors"
                  />
                  {errors.weekNumber && (
                    <p className="text-[11px] text-[#B54147] mt-1">{errors.weekNumber}</p>
                  )}
                </div>
                <div>
                  <label htmlFor="tb-start" className="block text-xs font-medium text-[#17233B] mb-1">
                    Start Date
                  </label>
                  <input
                    id="tb-start"
                    type="date"
                    value={startDate}
                    onChange={(e) => {
                      setStartDate(e.target.value);
                      setErrors((prev) => ({ ...prev, dates: '' }));
                    }}
                    className="w-full h-9 px-2.5 text-xs font-mono tabular-nums rounded-lg border border-[#E8E8E5] bg-white text-[#17233B] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12 transition-colors"
                  />
                </div>
                <div>
                  <label htmlFor="tb-end" className="block text-xs font-medium text-[#17233B] mb-1">
                    End Date
                  </label>
                  <input
                    id="tb-end"
                    type="date"
                    value={endDate}
                    onChange={(e) => {
                      setEndDate(e.target.value);
                      setErrors((prev) => ({ ...prev, dates: '' }));
                    }}
                    className="w-full h-9 px-2.5 text-xs font-mono tabular-nums rounded-lg border border-[#E8E8E5] bg-white text-[#17233B] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12 transition-colors"
                  />
                  {errors.dates && <p className="text-[11px] text-[#B54147] mt-1">{errors.dates}</p>}
                </div>
              </div>
            </div>

            {/* Selected Interns */}
            <div>
              <span className="block text-xs font-medium text-[#17233B] mb-2">
                Selected Interns
              </span>
              <div className="flex flex-wrap gap-2">
                {interns.map((int) => {
                  const checked = selectedInterns.includes(int.name);
                  return (
                    <button
                      key={int.id}
                      type="button"
                      onClick={() => toggleIntern(int.name)}
                      className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        checked
                          ? 'bg-[#3157C8]/[0.08] border-[#3157C8]/35 text-[#3157C8]'
                          : 'bg-[#FAF9F6] border-[#E8E8E5] text-[#68738A] hover:text-[#17233B]'
                      }`}
                    >
                      {int.name}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Monday-Friday Instructions */}
            <div>
              <span className="block text-xs font-medium text-[#17233B] mb-2">
                Monday to Friday Instructions &amp; Deadlines
              </span>
              <div className="space-y-2.5">
                {dailyInstructions.map((row, idx) => (
                  <div
                    key={row.day}
                    className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center bg-[#FAF9F6] p-2.5 rounded-lg border border-[#E8E8E5]"
                  >
                    <span className="sm:col-span-2 text-xs font-semibold text-[#17233B]">
                      {row.day}
                    </span>
                    <input
                      type="text"
                      aria-label={`${row.day} instruction`}
                      value={row.instruction}
                      onChange={(e) => {
                        updateDailyRow(idx, { instruction: e.target.value });
                        setErrors((prev) => ({ ...prev, daily: '' }));
                      }}
                      className="sm:col-span-6 h-8 px-2.5 text-xs rounded border border-[#E8E8E5] bg-white text-[#17233B] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12 transition-colors"
                    />
                    <input
                      type="text"
                      aria-label={`${row.day} deadline`}
                      value={row.deadline}
                      onChange={(e) => updateDailyRow(idx, { deadline: e.target.value })}
                      className="sm:col-span-2 h-8 px-2 text-xs font-mono tabular-nums rounded border border-[#E8E8E5] bg-white text-[#17233B] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12 transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => updateDailyRow(idx, { mandatory: !row.mandatory })}
                      className={`sm:col-span-2 h-8 px-2 text-xs font-medium rounded border cursor-pointer transition-colors whitespace-nowrap ${
                        row.mandatory
                          ? 'bg-white border-[#8B78D8]/40 text-[#6F5CC4]'
                          : 'bg-white border-[#E8E8E5] text-[#68738A]'
                      }`}
                    >
                      {row.mandatory ? 'Mandatory' : 'Optional'}
                    </button>
                  </div>
                ))}
              </div>
              {errors.daily && <p className="text-[11px] text-[#B54147] mt-1">{errors.daily}</p>}
            </div>

            {/* Deliverable Requirements Toggles */}
            <div>
              <span className="block text-xs font-medium text-[#17233B] mb-2">
                Deliverable Artifact Requirements
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                {[
                  { label: 'GitHub Repository Requirement', checked: requireGithub, set: setRequireGithub },
                  { label: 'Live Project URL Requirement', checked: requireLiveUrl, set: setRequireLiveUrl },
                  { label: 'Friday Demonstration Requirement', checked: requireFridayDemo, set: setRequireFridayDemo },
                  { label: 'LinkedIn Share Proof Requirement', checked: requireLinkedIn, set: setRequireLinkedIn },
                ].map((opt) => (
                  <label
                    key={opt.label}
                    className="flex items-center gap-2.5 p-2.5 rounded-lg border border-[#E8E8E5] cursor-pointer hover:bg-[#FAF9F6] transition-colors"
                  >
                    <input
                      type="checkbox"
                      checked={opt.checked}
                      onChange={(e) => opt.set(e.target.checked)}
                      className="rounded border-[#D5D5CF] text-[#3157C8] focus:ring-[#3157C8]/20"
                    />
                    <span className="text-[#17233B] font-medium">{opt.label}</span>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="tb-rubric" className="block text-xs font-medium text-[#17233B] mb-1">
                Evaluation Rubric *
              </label>
              <textarea
                id="tb-rubric"
                rows={2}
                value={rubric}
                onChange={(e) => {
                  setRubric(e.target.value);
                  setErrors((prev) => ({ ...prev, rubric: '' }));
                }}
                className="w-full p-2.5 text-xs rounded-lg border border-[#E8E8E5] bg-white text-[#17233B] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12 transition-colors"
              />
              {errors.rubric && <p className="text-[11px] text-[#B54147] mt-1">{errors.rubric}</p>}
            </div>

            <div className="pt-2 flex flex-wrap justify-end gap-3">
              <button
                type="button"
                onClick={handleTogglePreview}
                className="px-4 py-2 rounded-lg border border-[#E8E8E5] bg-white hover:bg-[#FAF9F6] text-xs font-medium text-[#17233B] cursor-pointer transition-colors whitespace-nowrap"
              >
                Preview Before Publishing
              </button>
              <button
                type="button"
                onClick={() => handlePublish(false)}
                className="px-4 py-2 rounded-lg border border-[#E8E8E5] bg-[#FAF9F6] hover:bg-[#EFEFE9] text-xs font-medium text-[#17233B] cursor-pointer transition-colors whitespace-nowrap"
              >
                Save Unpublished Draft
              </button>
              <button
                type="button"
                onClick={() => handlePublish(true)}
                className="px-4 py-2 rounded-lg bg-[#101C36] hover:bg-[#192A4F] text-white text-xs font-medium cursor-pointer transition-colors whitespace-nowrap"
              >
                Publish Task Pack (Demo)
              </button>
            </div>
          </section>

          {/* Existing Published & Draft Packs */}
          <section className="xl:col-span-4 bg-white rounded-xl border border-[#E8E8E5] p-5 shadow-[0_1px_2px_rgba(16,28,54,0.03)] space-y-4">
            <h2 className="font-display text-base font-semibold text-[#17233B] pb-3 border-b border-[#EFEFE9]">
              Task Pack Catalog ({taskPacks.length})
            </h2>
            <div className="space-y-3">
              {taskPacks.map((pack) => (
                <article
                  key={pack.id}
                  className="rounded-lg border border-[#E8E8E5] hover:border-[#D5D5CF] p-4 space-y-1.5 text-xs transition-colors"
                >
                  <div className="flex justify-between gap-2 font-medium">
                    <span className="text-[#6F5CC4] font-mono tabular-nums">Week {pack.weekNumber}</span>
                    <StatusText
                      variant="inline"
                      label={pack.published === false ? 'Unpublished Draft' : pack.publishedLabel}
                      tone={pack.published === false ? 'neutral' : 'success'}
                    />
                  </div>
                  <h3 className="font-display text-sm font-semibold text-[#17233B]">{pack.title}</h3>
                  <p className="text-[#68738A]">
                    {pack.department} · <span className="font-mono">{pack.batch}</span>
                  </p>
                  <p className="text-[#68738A] font-mono tabular-nums">
                    {pack.startDate} → {pack.endDate} ·{' '}
                    <span className="font-sans">{pack.selectedInterns.length} interns</span>
                  </p>
                </article>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
