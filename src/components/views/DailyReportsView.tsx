import React, { useMemo, useState } from 'react';
import { Edit3, ExternalLink, FilePlus2, Github, Globe, History, X } from 'lucide-react';
import { usePortalState } from '../../context/PortalStateContext';
import { DailyReportItem, DailyReportStatus } from '../../types/portal';
import { isValidHttpUrl, toIsoDateString } from '../../utils/validation';
import { DemoNoticeBanner } from '../common/DemoNoticeBanner';
import { StatusText, StatusTone } from '../common/StatusText';
import { PageHeader } from '../layout/PageHeader';

interface DailyReportsViewProps {
  onNavigateDashboard: () => void;
}

type ReportStatusFilter = 'All' | DailyReportStatus;

const STATUS_TONE: Record<DailyReportStatus, StatusTone> = {
  Draft: 'neutral',
  Submitted: 'info',
  'In Review': 'info',
  Accepted: 'success',
  'Needs Revision': 'warning',
  Rejected: 'danger',
};

const FILTER_TABS: ReportStatusFilter[] = [
  'All',
  'Draft',
  'Submitted',
  'In Review',
  'Accepted',
  'Needs Revision',
  'Rejected',
];

export const DailyReportsView: React.FC<DailyReportsViewProps> = ({ onNavigateDashboard }) => {
  const { internDailyReports, saveInternDailyReport, isAccountDeactivated, showToast } =
    usePortalState();

  const [statusFilter, setStatusFilter] = useState<ReportStatusFilter>('All');
  const [selectedId, setSelectedId] = useState<string>(internDailyReports[0]?.id ?? '');
  const [composerOpen, setComposerOpen] = useState(false);
  const [editingReportId, setEditingReportId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Composer Form State
  const [reportDate, setReportDate] = useState('2026-12-01');
  const [assignedTask, setAssignedTask] = useState('');
  const [workCompleted, setWorkCompleted] = useState('');
  const [workInProgress, setWorkInProgress] = useState('');
  const [skillsLearned, setSkillsLearned] = useState('');
  const [blockers, setBlockers] = useState('');
  const [nextSteps, setNextSteps] = useState('');
  const [githubUrl, setGithubUrl] = useState('');
  const [liveUrl, setLiveUrl] = useState('');
  const [evidenceNote, setEvidenceNote] = useState('');
  const [additionalNotes, setAdditionalNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const filteredReports = useMemo(() => {
    if (statusFilter === 'All') return internDailyReports;
    return internDailyReports.filter((r) => r.reviewStatus === statusFilter);
  }, [internDailyReports, statusFilter]);

  const activeReport =
    filteredReports.find((r) => r.id === selectedId) ?? filteredReports[0] ?? null;

  const resetFormFields = () => {
    setEditingReportId(null);
    setReportDate('2026-12-01');
    setAssignedTask('');
    setWorkCompleted('');
    setWorkInProgress('');
    setSkillsLearned('');
    setBlockers('');
    setNextSteps('');
    setGithubUrl('');
    setLiveUrl('');
    setEvidenceNote('');
    setAdditionalNotes('');
    setFormError(null);
  };

  const handleOpenNewComposer = () => {
    if (isAccountDeactivated) {
      showToast('error', 'Account is deactivated. Reactivate in Admin to compose reports.');
      return;
    }
    if (composerOpen) {
      setComposerOpen(false);
      resetFormFields();
    } else {
      resetFormFields();
      setComposerOpen(true);
    }
  };

  const handleEditReport = (rep: DailyReportItem) => {
    if (isAccountDeactivated) {
      showToast('error', 'Account is deactivated. Editing is disabled.');
      return;
    }
    setEditingReportId(rep.id);
    setReportDate(toIsoDateString(rep.isoDate ?? rep.date, '2026-12-01'));
    setAssignedTask(rep.assignedTask);
    setWorkCompleted(rep.summary);
    setWorkInProgress(rep.workInProgress);
    setSkillsLearned(rep.skillsLearned.join(', '));
    setBlockers(rep.blockers);
    setNextSteps(rep.nextSteps);
    setGithubUrl(rep.githubUrl);
    setLiveUrl(rep.liveUrl);
    setEvidenceNote(rep.evidenceNote);
    setAdditionalNotes(rep.additionalNotes);
    setFormError(null);
    setComposerOpen(true);
  };

  const handleCreateOrUpdateReport = (targetStatus: 'Draft' | 'Submitted') => {
    if (isSaving || isAccountDeactivated) return;

    if (!reportDate) {
      const msg = 'Please select a Report Date.';
      setFormError(msg);
      showToast('error', msg);
      return;
    }
    if (assignedTask.trim().length < 4) {
      const msg = 'Assigned Task must be at least 4 characters.';
      setFormError(msg);
      showToast('error', msg);
      return;
    }
    if (workCompleted.trim().length < 15) {
      const msg = 'Work Completed summary must be at least 15 characters.';
      setFormError(msg);
      showToast('error', msg);
      return;
    }
    if (githubUrl.trim() && !isValidHttpUrl(githubUrl)) {
      const msg = 'GitHub URL must start with http:// or https://.';
      setFormError(msg);
      showToast('error', msg);
      return;
    }
    if (liveUrl.trim() && !isValidHttpUrl(liveUrl)) {
      const msg = 'Live Project URL must start with http:// or https://.';
      setFormError(msg);
      showToast('error', msg);
      return;
    }
    if (targetStatus === 'Submitted' && !githubUrl.trim() && !evidenceNote.trim()) {
      const msg = 'Submitted reports require a GitHub URL or Evidence Note.';
      setFormError(msg);
      showToast('error', msg);
      return;
    }

    const duplicateSameDateTask = internDailyReports.some(
      (r) =>
        r.id !== editingReportId &&
        toIsoDateString(r.isoDate ?? r.date) === reportDate &&
        r.assignedTask.trim().toLowerCase() === assignedTask.trim().toLowerCase()
    );
    if (duplicateSameDateTask) {
      const msg = `A report for "${assignedTask.trim()}" on ${reportDate} already exists.`;
      setFormError(msg);
      showToast('error', msg);
      return;
    }

    setIsSaving(true);
    setFormError(null);

    const existingReport = editingReportId
      ? internDailyReports.find((r) => r.id === editingReportId)
      : undefined;

    const newItem: DailyReportItem = {
      id: editingReportId ?? `rep-demo-${Date.now()}`,
      internId: existingReport?.internId ?? 'int-101',
      date: reportDate,
      isoDate: reportDate,
      weekNumber: existingReport?.weekNumber ?? 6,
      version: existingReport?.version ?? 'v1.0',
      previousVersions: existingReport?.previousVersions ?? [],
      reviewerFeedback: existingReport?.reviewerFeedback,
      title: assignedTask.trim(),
      assignedTask: assignedTask.trim(),
      summary: workCompleted.trim(),
      workInProgress: workInProgress.trim() || 'None listed',
      skillsLearned: skillsLearned
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      deliverables: [workCompleted.trim()],
      blockers: blockers.trim() || 'None reported',
      nextSteps: nextSteps.trim() || 'Continue Week 6 deliverables',
      githubUrl: githubUrl.trim(),
      liveUrl: liveUrl.trim(),
      evidenceNote: evidenceNote.trim() || 'Demo entry created in browser state',
      additionalNotes: additionalNotes.trim() || 'Frontend demonstration report entry',
      reviewStatus: targetStatus,
    };

    saveInternDailyReport(newItem, Boolean(editingReportId));
    setSelectedId(newItem.id);
    setStatusFilter('All');
    setComposerOpen(false);
    resetFormFields();

    showToast(
      'success',
      targetStatus === 'Submitted'
        ? 'Daily report submitted in demo state and synced with Admin Daily Report Reviews.'
        : 'Daily report draft saved in local browser storage.'
    );
    window.setTimeout(() => setIsSaving(false), 350);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Daily Reports"
        subtitle="Structured engineering reports covering completed work, skills learned, links, evidence, and review states."
        breadcrumbSection="Daily Reports"
        onNavigateDashboard={onNavigateDashboard}
        actions={
          <button
            type="button"
            disabled={isAccountDeactivated}
            onClick={handleOpenNewComposer}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#3157C8] hover:bg-[#2646A8] disabled:bg-[#E8E8E5] disabled:text-[#68738A] text-white text-xs sm:text-sm font-medium transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
          >
            {composerOpen ? (
              <>
                <X className="w-4 h-4" aria-hidden="true" />
                <span>Close Composer</span>
              </>
            ) : (
              <>
                <FilePlus2 className="w-4 h-4" aria-hidden="true" />
                <span>New Daily Report (Demo)</span>
              </>
            )}
          </button>
        }
      />

      <DemoNoticeBanner message="Daily report drafts and submissions persist locally in browser demo storage. Submitted reports appear in Admin Daily Report Reviews for demonstration." />

      {composerOpen && (
        <section className="bg-white rounded-xl border border-[#E8E8E5] p-5 sm:p-6 shadow-[0_1px_2px_rgba(16,28,54,0.03)]">
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#EFEFE9]">
            <div>
              <h2 className="font-display text-base font-semibold text-[#17233B]">
                {editingReportId
                  ? 'Update Daily Report (Demo)'
                  : 'Daily Engineering Report Composer (Demo)'}
              </h2>
              <p className="font-support text-xs text-[#68738A] mt-0.5">
                Fill out daily task outcomes, valid URLs, and evidence notes before saving or submitting
              </p>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="dr-date" className="block text-xs font-medium text-[#17233B] mb-1">
                Report Date *
              </label>
              <input
                id="dr-date"
                type="date"
                value={reportDate}
                onChange={(e) => {
                  setReportDate(e.target.value);
                  setFormError(null);
                }}
                className="w-full h-9 px-3 text-sm rounded-lg border border-[#E8E8E5] bg-white text-[#17233B] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12"
              />
            </div>

            <div>
              <label htmlFor="dr-task" className="block text-xs font-medium text-[#17233B] mb-1">
                Assigned Task *
              </label>
              <input
                id="dr-task"
                type="text"
                value={assignedTask}
                onChange={(e) => {
                  setAssignedTask(e.target.value);
                  setFormError(null);
                }}
                placeholder="e.g., Implement Attendance Calendar & Correction Form"
                className="w-full h-9 px-3 text-sm rounded-lg border border-[#E8E8E5] bg-white text-[#17233B] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12"
              />
            </div>

            <div className="md:col-span-2">
              <label htmlFor="dr-completed" className="block text-xs font-medium text-[#17233B] mb-1">
                Work Completed (min. 15 characters) *
              </label>
              <textarea
                id="dr-completed"
                rows={2}
                value={workCompleted}
                onChange={(e) => {
                  setWorkCompleted(e.target.value);
                  setFormError(null);
                }}
                placeholder="Summarize completed deliverables and pull requests..."
                className="w-full p-3 text-sm rounded-lg border border-[#E8E8E5] bg-white text-[#17233B] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12"
              />
            </div>

            <div>
              <label htmlFor="dr-wip" className="block text-xs font-medium text-[#17233B] mb-1">
                Work In Progress
              </label>
              <input
                id="dr-wip"
                type="text"
                value={workInProgress}
                onChange={(e) => setWorkInProgress(e.target.value)}
                placeholder="Ongoing implementation items..."
                className="w-full h-9 px-3 text-sm rounded-lg border border-[#E8E8E5] bg-white text-[#17233B] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12"
              />
            </div>

            <div>
              <label htmlFor="dr-skills" className="block text-xs font-medium text-[#17233B] mb-1">
                Skills Learned (comma-separated)
              </label>
              <input
                id="dr-skills"
                type="text"
                value={skillsLearned}
                onChange={(e) => setSkillsLearned(e.target.value)}
                placeholder="e.g., TypeScript Unions, WCAG Contrast"
                className="w-full h-9 px-3 text-sm rounded-lg border border-[#E8E8E5] bg-white text-[#17233B] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12"
              />
            </div>

            <div>
              <label htmlFor="dr-blockers" className="block text-xs font-medium text-[#17233B] mb-1">
                Challenges or Blockers
              </label>
              <input
                id="dr-blockers"
                type="text"
                value={blockers}
                onChange={(e) => setBlockers(e.target.value)}
                placeholder="Any dependencies or technical blockers..."
                className="w-full h-9 px-3 text-sm rounded-lg border border-[#E8E8E5] bg-white text-[#17233B] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12"
              />
            </div>

            <div>
              <label htmlFor="dr-next" className="block text-xs font-medium text-[#17233B] mb-1">
                Next Steps
              </label>
              <input
                id="dr-next"
                type="text"
                value={nextSteps}
                onChange={(e) => setNextSteps(e.target.value)}
                placeholder="Planned focus for next workday..."
                className="w-full h-9 px-3 text-sm rounded-lg border border-[#E8E8E5] bg-white text-[#17233B] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12"
              />
            </div>

            <div>
              <label htmlFor="dr-github" className="block text-xs font-medium text-[#17233B] mb-1">
                GitHub URL
              </label>
              <input
                id="dr-github"
                type="url"
                value={githubUrl}
                onChange={(e) => {
                  setGithubUrl(e.target.value);
                  setFormError(null);
                }}
                placeholder="https://github.com/..."
                className="w-full h-9 px-3 text-sm rounded-lg border border-[#E8E8E5] bg-white text-[#17233B] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12"
              />
            </div>

            <div>
              <label htmlFor="dr-live" className="block text-xs font-medium text-[#17233B] mb-1">
                Live Project URL
              </label>
              <input
                id="dr-live"
                type="url"
                value={liveUrl}
                onChange={(e) => {
                  setLiveUrl(e.target.value);
                  setFormError(null);
                }}
                placeholder="https://preview..."
                className="w-full h-9 px-3 text-sm rounded-lg border border-[#E8E8E5] bg-white text-[#17233B] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12"
              />
            </div>

            <div>
              <label htmlFor="dr-evidence" className="block text-xs font-medium text-[#17233B] mb-1">
                Evidence Section
              </label>
              <input
                id="dr-evidence"
                type="text"
                value={evidenceNote}
                onChange={(e) => {
                  setEvidenceNote(e.target.value);
                  setFormError(null);
                }}
                placeholder="Screenshot notes, test run, or PR check summary..."
                className="w-full h-9 px-3 text-sm rounded-lg border border-[#E8E8E5] bg-white text-[#17233B] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12"
              />
            </div>

            <div>
              <label htmlFor="dr-notes" className="block text-xs font-medium text-[#17233B] mb-1">
                Additional Notes
              </label>
              <input
                id="dr-notes"
                type="text"
                value={additionalNotes}
                onChange={(e) => setAdditionalNotes(e.target.value)}
                placeholder="Optional context for mentor review..."
                className="w-full h-9 px-3 text-sm rounded-lg border border-[#E8E8E5] bg-white text-[#17233B] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12"
              />
            </div>
          </div>

          {formError && <p className="mt-3 text-xs text-[#B54147] font-medium">{formError}</p>}

          <div className="mt-5 pt-4 border-t border-[#EFEFE9] flex flex-wrap justify-end gap-3">
            <button
              type="button"
              onClick={() => handleCreateOrUpdateReport('Draft')}
              disabled={isSaving}
              className="px-4 py-2 rounded-lg border border-[#E8E8E5] bg-white hover:bg-[#FAF9F6] disabled:opacity-50 text-xs font-medium text-[#17233B] cursor-pointer"
            >
              Save Local Draft (Demo)
            </button>
            <button
              type="button"
              onClick={() => handleCreateOrUpdateReport('Submitted')}
              disabled={isSaving}
              className="px-4 py-2 rounded-lg bg-[#3157C8] hover:bg-[#2646A8] disabled:opacity-50 text-white text-xs font-medium cursor-pointer"
            >
              Submit Daily Report (Demo)
            </button>
          </div>
        </section>
      )}

      {/* Status Filter Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap items-center p-1 bg-white rounded-lg border border-[#E8E8E5]">
          {FILTER_TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                statusFilter === tab
                  ? 'bg-[#101C36] text-white'
                  : 'text-[#68738A] hover:text-[#17233B]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
        <span className="text-xs text-[#68738A] font-mono tabular-nums">
          {filteredReports.length} report{filteredReports.length === 1 ? '' : 's'} shown
        </span>
      </div>

      {/* Master-Detail Split */}
      {filteredReports.length > 0 ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-5 bg-white rounded-xl border border-[#E8E8E5] shadow-[0_1px_2px_rgba(16,28,54,0.03)] divide-y divide-[#EFEFE9] overflow-hidden">
            {filteredReports.map((report) => {
              const isSelected = activeReport?.id === report.id;
              return (
                <button
                  key={report.id}
                  type="button"
                  onClick={() => setSelectedId(report.id)}
                  className={`w-full p-4 sm:p-5 text-left transition-colors cursor-pointer ${
                    isSelected ? 'bg-[#3157C8]/[0.05]' : 'hover:bg-[#FAF9F6]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-[#68738A] tabular-nums">
                    <span>
                      Week {report.weekNumber} · {report.date}
                    </span>
                    <StatusText
                      label={report.reviewStatus}
                      tone={STATUS_TONE[report.reviewStatus]}
                      variant="inline"
                    />
                  </div>
                  <h2 className="text-sm font-semibold text-[#17233B] mt-1.5">{report.title}</h2>
                  <p className="font-support text-xs text-[#68738A] mt-1 line-clamp-2 leading-relaxed">
                    {report.summary}
                  </p>
                </button>
              );
            })}
          </div>

          {activeReport && (
            <section className="lg:col-span-7 bg-white rounded-xl border border-[#E8E8E5] p-5 sm:p-6 shadow-[0_1px_2px_rgba(16,28,54,0.03)] space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#EFEFE9]">
                <div>
                  <div className="text-xs text-[#68738A] tabular-nums">
                    Report Date: {activeReport.date} · Week {activeReport.weekNumber} ·{' '}
                    {activeReport.version ?? 'v1.0'}
                  </div>
                  <h2 className="font-display text-lg font-semibold text-[#17233B] mt-1">
                    {activeReport.title}
                  </h2>
                  <p className="text-xs text-[#68738A] mt-1">
                    Assigned Task:{' '}
                    <span className="text-[#17233B] font-medium">{activeReport.assignedTask}</span>
                  </p>
                </div>
                <div className="flex items-center gap-2.5">
                  {(activeReport.reviewStatus === 'Draft' ||
                    activeReport.reviewStatus === 'Needs Revision' ||
                    activeReport.reviewStatus === 'Rejected') && (
                    <button
                      type="button"
                      disabled={isAccountDeactivated}
                      onClick={() => handleEditReport(activeReport)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E8E8E5] bg-white hover:bg-[#FAF9F6] disabled:opacity-50 text-xs font-medium text-[#17233B] cursor-pointer disabled:cursor-not-allowed"
                    >
                      <Edit3 className="w-3.5 h-3.5 text-[#3157C8]" />
                      <span>
                        {activeReport.reviewStatus === 'Draft'
                          ? 'Edit & Submit'
                          : 'Edit & Resubmit'}
                      </span>
                    </button>
                  )}
                  <StatusText
                    label={activeReport.reviewStatus}
                    tone={STATUS_TONE[activeReport.reviewStatus]}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-sm">
                <div className="md:col-span-2">
                  <h3 className="text-xs font-semibold text-[#68738A]">Work Completed</h3>
                  <p className="mt-1.5 text-[#17233B] leading-relaxed">{activeReport.summary}</p>
                  {activeReport.deliverables.length > 0 && (
                    <ul className="mt-2.5 space-y-1.5">
                      {activeReport.deliverables.map((item, idx) => (
                        <li
                          key={`${activeReport.id}-del-${idx}-${item.slice(0, 16)}`}
                          className="text-xs text-[#17233B] flex items-start gap-2"
                        >
                          <span className="font-mono text-[#3157C8] tabular-nums">
                            {String(idx + 1).padStart(2, '0')}.
                          </span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div>
                  <h3 className="text-xs font-semibold text-[#68738A]">Work In Progress</h3>
                  <p className="mt-1.5 text-[#4D5870] text-xs leading-relaxed">
                    {activeReport.workInProgress}
                  </p>
                </div>

                <div>
                  <h3 className="text-xs font-semibold text-[#68738A]">Skills Learned</h3>
                  <p className="mt-1.5 text-[#4D5870] text-xs leading-relaxed">
                    {activeReport.skillsLearned.length > 0
                      ? activeReport.skillsLearned.join(' · ')
                      : 'None listed'}
                  </p>
                </div>

                <div>
                  <h3 className="text-xs font-semibold text-[#68738A]">Challenges or Blockers</h3>
                  <p className="mt-1.5 text-[#4D5870] text-xs leading-relaxed">
                    {activeReport.blockers}
                  </p>
                </div>

                <div>
                  <h3 className="text-xs font-semibold text-[#68738A]">Next Steps</h3>
                  <p className="mt-1.5 text-[#4D5870] text-xs leading-relaxed">
                    {activeReport.nextSteps}
                  </p>
                </div>

                <div className="md:col-span-2 pt-4 border-t border-[#EFEFE9] grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-lg bg-[#FAF9F6] border border-[#E8E8E5] p-3">
                    <div className="text-[11px] font-medium text-[#68738A] flex items-center gap-1.5">
                      <Github className="w-3.5 h-3.5 text-[#17233B]" aria-hidden="true" />
                      <span>GitHub URL</span>
                    </div>
                    {activeReport.githubUrl ? (
                      <a
                        href={activeReport.githubUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-1 text-xs font-medium text-[#3157C8] hover:underline inline-flex items-center gap-1 break-all"
                      >
                        <span>{activeReport.githubUrl}</span>
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                    ) : (
                      <p className="mt-1 text-xs text-[#68738A]">Not attached</p>
                    )}
                  </div>

                  <div className="rounded-lg bg-[#FAF9F6] border border-[#E8E8E5] p-3">
                    <div className="text-[11px] font-medium text-[#68738A] flex items-center gap-1.5">
                      <Globe className="w-3.5 h-3.5 text-[#3157C8]" aria-hidden="true" />
                      <span>Live Project URL</span>
                    </div>
                    {activeReport.liveUrl ? (
                      <a
                        href={activeReport.liveUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-1 text-xs font-medium text-[#3157C8] hover:underline inline-flex items-center gap-1 break-all"
                      >
                        <span>{activeReport.liveUrl}</span>
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                    ) : (
                      <p className="mt-1 text-xs text-[#68738A]">Not attached</p>
                    )}
                  </div>
                </div>

                <div className="md:col-span-2">
                  <h3 className="text-xs font-semibold text-[#68738A]">Evidence Section</h3>
                  <p className="mt-1 text-xs text-[#4D5870] leading-relaxed">
                    {activeReport.evidenceNote}
                  </p>
                </div>

                <div className="md:col-span-2">
                  <h3 className="text-xs font-semibold text-[#68738A]">Additional Notes</h3>
                  <p className="mt-1 text-xs text-[#4D5870] leading-relaxed">
                    {activeReport.additionalNotes}
                  </p>
                </div>

                {activeReport.reviewerFeedback && (
                  <div className="md:col-span-2 rounded-lg bg-[#FAF9F6] border border-[#E8E8E5] p-4">
                    <h3 className="text-xs font-semibold text-[#17233B]">Reviewer Feedback</h3>
                    <p className="mt-1 text-xs text-[#4D5870] leading-relaxed">
                      {activeReport.reviewerFeedback}
                    </p>
                  </div>
                )}

                {activeReport.previousVersions && activeReport.previousVersions.length > 0 && (
                  <div className="md:col-span-2 pt-3 border-t border-[#EFEFE9]">
                    <h3 className="text-xs font-semibold text-[#68738A] flex items-center gap-1.5 mb-2">
                      <History className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Previous Submission Versions ({activeReport.previousVersions.length})</span>
                    </h3>
                    <div className="space-y-2">
                      {activeReport.previousVersions.map((ver) => (
                        <div
                          key={`${activeReport.id}-${ver.version}-${ver.date}`}
                          className="rounded-lg bg-[#FAF9F6] border border-[#E8E8E5] p-3 text-xs space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono font-semibold text-[#17233B]">
                              {ver.version} · {ver.date}
                            </span>
                            {ver.reviewStatus && (
                              <StatusText
                                label={ver.reviewStatus}
                                tone={STATUS_TONE[ver.reviewStatus]}
                                variant="inline"
                              />
                            )}
                          </div>
                          <p className="text-[#17233B]">{ver.summary}</p>
                          {ver.reviewerFeedback && (
                            <p className="text-[#68738A]">Feedback: {ver.reviewerFeedback}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </section>
          )}
        </div>
      ) : (
        <section className="bg-white rounded-xl border border-[#E8E8E5] p-10 text-center">
          <p className="text-sm font-semibold text-[#17233B]">
            No reports with &ldquo;{statusFilter}&rdquo; status
          </p>
          <p className="font-support text-xs text-[#68738A] mt-1">
            Select another filter tab or compose a new daily report draft.
          </p>
        </section>
      )}
    </div>
  );
};
