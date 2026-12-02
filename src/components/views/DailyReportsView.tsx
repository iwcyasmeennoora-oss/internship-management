import React, { useMemo, useState } from 'react';
import { Edit3, ExternalLink, FilePlus2, Github, Globe, X } from 'lucide-react';
import { usePortalState } from '../../context/PortalStateContext';
import { DailyReportItem, DailyReportStatus } from '../../types/portal';
import { isValidHttpUrl } from '../../utils/validation';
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
  const { internDailyReports, saveInternDailyReport, showToast } = usePortalState();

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
    if (composerOpen) {
      setComposerOpen(false);
      resetFormFields();
    } else {
      resetFormFields();
      setComposerOpen(true);
    }
  };

  const handleEditReport = (rep: DailyReportItem) => {
    setEditingReportId(rep.id);
    setReportDate(rep.date.includes('-') ? rep.date : '2026-12-01');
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
    if (isSaving) return;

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
        r.date === reportDate &&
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

    const newItem: DailyReportItem = {
      id: editingReportId ?? `rep-demo-${Date.now()}`,
      date: reportDate,
      weekNumber: 6,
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
        ? 'Daily report submitted in demo state and queued in Admin Daily Report Reviews.'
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
            onClick={handleOpenNewComposer}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1d4ed8] text-white text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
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
        <section className="bg-white rounded-xl border border-slate-200/90 p-5 sm:p-6 shadow-[0_1px_2px_rgba(11,21,48,0.04)]">
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-base font-semibold text-[#0B1530]">
                {editingReportId
                  ? 'Update Daily Report (Demo)'
                  : 'Daily Engineering Report Composer (Demo)'}
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                Fill out daily task outcomes, valid URLs, and evidence notes before saving or submitting
              </p>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="dr-date" className="block text-xs font-medium text-[#0B1530] mb-1">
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
                className="w-full h-9 px-3 text-sm rounded-lg border border-slate-200 text-[#0B1530] focus:outline-none focus:border-[#2563EB]"
              />
            </div>

            <div>
              <label htmlFor="dr-task" className="block text-xs font-medium text-[#0B1530] mb-1">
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
                className="w-full h-9 px-3 text-sm rounded-lg border border-slate-200 text-[#0B1530] focus:outline-none focus:border-[#2563EB]"
              />
            </div>

            <div className="md:col-span-2">
              <label htmlFor="dr-completed" className="block text-xs font-medium text-[#0B1530] mb-1">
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
                className="w-full p-3 text-sm rounded-lg border border-slate-200 text-[#0B1530] focus:outline-none focus:border-[#2563EB]"
              />
            </div>

            <div>
              <label htmlFor="dr-wip" className="block text-xs font-medium text-[#0B1530] mb-1">
                Work In Progress
              </label>
              <input
                id="dr-wip"
                type="text"
                value={workInProgress}
                onChange={(e) => setWorkInProgress(e.target.value)}
                placeholder="Ongoing implementation items..."
                className="w-full h-9 px-3 text-sm rounded-lg border border-slate-200 text-[#0B1530] focus:outline-none focus:border-[#2563EB]"
              />
            </div>

            <div>
              <label htmlFor="dr-skills" className="block text-xs font-medium text-[#0B1530] mb-1">
                Skills Learned (comma-separated)
              </label>
              <input
                id="dr-skills"
                type="text"
                value={skillsLearned}
                onChange={(e) => setSkillsLearned(e.target.value)}
                placeholder="e.g., TypeScript Unions, WCAG Contrast"
                className="w-full h-9 px-3 text-sm rounded-lg border border-slate-200 text-[#0B1530] focus:outline-none focus:border-[#2563EB]"
              />
            </div>

            <div>
              <label htmlFor="dr-blockers" className="block text-xs font-medium text-[#0B1530] mb-1">
                Challenges or Blockers
              </label>
              <input
                id="dr-blockers"
                type="text"
                value={blockers}
                onChange={(e) => setBlockers(e.target.value)}
                placeholder="Any dependencies or technical blockers..."
                className="w-full h-9 px-3 text-sm rounded-lg border border-slate-200 text-[#0B1530] focus:outline-none focus:border-[#2563EB]"
              />
            </div>

            <div>
              <label htmlFor="dr-next" className="block text-xs font-medium text-[#0B1530] mb-1">
                Next Steps
              </label>
              <input
                id="dr-next"
                type="text"
                value={nextSteps}
                onChange={(e) => setNextSteps(e.target.value)}
                placeholder="Planned focus for next workday..."
                className="w-full h-9 px-3 text-sm rounded-lg border border-slate-200 text-[#0B1530] focus:outline-none focus:border-[#2563EB]"
              />
            </div>

            <div>
              <label htmlFor="dr-github" className="block text-xs font-medium text-[#0B1530] mb-1">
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
                className="w-full h-9 px-3 text-sm rounded-lg border border-slate-200 text-[#0B1530] focus:outline-none focus:border-[#2563EB]"
              />
            </div>

            <div>
              <label htmlFor="dr-live" className="block text-xs font-medium text-[#0B1530] mb-1">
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
                className="w-full h-9 px-3 text-sm rounded-lg border border-slate-200 text-[#0B1530] focus:outline-none focus:border-[#2563EB]"
              />
            </div>

            <div>
              <label htmlFor="dr-evidence" className="block text-xs font-medium text-[#0B1530] mb-1">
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
                className="w-full h-9 px-3 text-sm rounded-lg border border-slate-200 text-[#0B1530] focus:outline-none focus:border-[#2563EB]"
              />
            </div>

            <div>
              <label htmlFor="dr-notes" className="block text-xs font-medium text-[#0B1530] mb-1">
                Additional Notes
              </label>
              <input
                id="dr-notes"
                type="text"
                value={additionalNotes}
                onChange={(e) => setAdditionalNotes(e.target.value)}
                placeholder="Optional context for mentor review..."
                className="w-full h-9 px-3 text-sm rounded-lg border border-slate-200 text-[#0B1530] focus:outline-none focus:border-[#2563EB]"
              />
            </div>
          </div>

          {formError && <p className="mt-3 text-xs text-rose-700 font-medium">{formError}</p>}

          <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap justify-end gap-3">
            <button
              type="button"
              onClick={() => handleCreateOrUpdateReport('Draft')}
              disabled={isSaving}
              className="px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-50 text-xs font-medium text-[#0B1530] cursor-pointer"
            >
              Save Local Draft (Demo)
            </button>
            <button
              type="button"
              onClick={() => handleCreateOrUpdateReport('Submitted')}
              disabled={isSaving}
              className="px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1d4ed8] disabled:opacity-50 text-white text-xs font-medium cursor-pointer"
            >
              Submit Daily Report (Demo)
            </button>
          </div>
        </section>
      )}

      {/* Status Filter Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap items-center p-1 bg-white rounded-lg border border-slate-200">
          {FILTER_TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                statusFilter === tab
                  ? 'bg-[#0B1530] text-white'
                  : 'text-[#64748B] hover:text-[#0B1530]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
        <span className="text-xs text-[#64748B] tabular-nums">
          {filteredReports.length} report{filteredReports.length === 1 ? '' : 's'} shown
        </span>
      </div>

      {/* Master-Detail Split */}
      {filteredReports.length > 0 ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200/90 shadow-[0_1px_2px_rgba(11,21,48,0.04)] divide-y divide-slate-100 overflow-hidden">
            {filteredReports.map((report) => {
              const isSelected = activeReport?.id === report.id;
              return (
                <button
                  key={report.id}
                  type="button"
                  onClick={() => setSelectedId(report.id)}
                  className={`w-full p-4 sm:p-5 text-left transition-colors cursor-pointer ${
                    isSelected ? 'bg-[#2563EB]/[0.05]' : 'hover:bg-[#F5F7FC]/70'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-[#64748B] tabular-nums">
                    <span>
                      Week {report.weekNumber} · {report.date}
                    </span>
                    <StatusText
                      label={report.reviewStatus}
                      tone={STATUS_TONE[report.reviewStatus]}
                    />
                  </div>
                  <h2 className="text-sm font-semibold text-[#0B1530] mt-1.5">{report.title}</h2>
                  <p className="text-xs text-[#64748B] mt-1 line-clamp-2 leading-relaxed">
                    {report.summary}
                  </p>
                </button>
              );
            })}
          </div>

          {activeReport && (
            <section className="lg:col-span-7 bg-white rounded-xl border border-slate-200/90 p-5 sm:p-6 shadow-[0_1px_2px_rgba(11,21,48,0.04)] space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-100">
                <div>
                  <div className="text-xs text-[#64748B] tabular-nums">
                    Report Date: {activeReport.date} · Week {activeReport.weekNumber}
                  </div>
                  <h2 className="text-lg font-semibold text-[#0B1530] mt-1">
                    {activeReport.title}
                  </h2>
                  <p className="text-xs text-[#64748B] mt-1">
                    Assigned Task:{' '}
                    <span className="text-[#0B1530] font-medium">{activeReport.assignedTask}</span>
                  </p>
                </div>
                <div className="flex items-center gap-2.5">
                  {(activeReport.reviewStatus === 'Draft' ||
                    activeReport.reviewStatus === 'Needs Revision') && (
                    <button
                      type="button"
                      onClick={() => handleEditReport(activeReport)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-[#F5F7FC] text-xs font-medium text-[#0B1530] cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5 text-[#2563EB]" />
                      <span>Edit &amp; Submit</span>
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
                  <h3 className="text-xs font-semibold text-[#64748B]">Work Completed</h3>
                  <p className="mt-1.5 text-[#0B1530] leading-relaxed">{activeReport.summary}</p>
                  {activeReport.deliverables.length > 0 && (
                    <ul className="mt-2.5 space-y-1.5">
                      {activeReport.deliverables.map((item, idx) => (
                        <li key={idx} className="text-xs text-[#0B1530] flex items-start gap-2">
                          <span className="font-mono text-[#2563EB] tabular-nums">
                            {String(idx + 1).padStart(2, '0')}.
                          </span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div>
                  <h3 className="text-xs font-semibold text-[#64748B]">Work In Progress</h3>
                  <p className="mt-1.5 text-[#0B1530] text-xs leading-relaxed">
                    {activeReport.workInProgress}
                  </p>
                </div>

                <div>
                  <h3 className="text-xs font-semibold text-[#64748B]">Skills Learned</h3>
                  <p className="mt-1.5 text-[#0B1530] text-xs leading-relaxed">
                    {activeReport.skillsLearned.length > 0
                      ? activeReport.skillsLearned.join(' · ')
                      : 'None listed'}
                  </p>
                </div>

                <div>
                  <h3 className="text-xs font-semibold text-[#64748B]">Challenges or Blockers</h3>
                  <p className="mt-1.5 text-[#0B1530] text-xs leading-relaxed">
                    {activeReport.blockers}
                  </p>
                </div>

                <div>
                  <h3 className="text-xs font-semibold text-[#64748B]">Next Steps</h3>
                  <p className="mt-1.5 text-[#0B1530] text-xs leading-relaxed">
                    {activeReport.nextSteps}
                  </p>
                </div>

                <div className="md:col-span-2 pt-4 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-lg bg-[#F5F7FC] border border-slate-200/70 p-3">
                    <div className="text-[11px] font-medium text-[#64748B] flex items-center gap-1.5">
                      <Github className="w-3.5 h-3.5 text-[#0B1530]" aria-hidden="true" />
                      <span>GitHub URL</span>
                    </div>
                    {activeReport.githubUrl ? (
                      <a
                        href={activeReport.githubUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-1 text-xs font-medium text-[#2563EB] hover:underline inline-flex items-center gap-1 break-all"
                      >
                        <span>{activeReport.githubUrl}</span>
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                    ) : (
                      <p className="mt-1 text-xs text-[#64748B]">Not attached</p>
                    )}
                  </div>

                  <div className="rounded-lg bg-[#F5F7FC] border border-slate-200/70 p-3">
                    <div className="text-[11px] font-medium text-[#64748B] flex items-center gap-1.5">
                      <Globe className="w-3.5 h-3.5 text-[#2563EB]" aria-hidden="true" />
                      <span>Live Project URL</span>
                    </div>
                    {activeReport.liveUrl ? (
                      <a
                        href={activeReport.liveUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-1 text-xs font-medium text-[#2563EB] hover:underline inline-flex items-center gap-1 break-all"
                      >
                        <span>{activeReport.liveUrl}</span>
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                    ) : (
                      <p className="mt-1 text-xs text-[#64748B]">Not attached</p>
                    )}
                  </div>
                </div>

                <div className="md:col-span-2">
                  <h3 className="text-xs font-semibold text-[#64748B]">Evidence Section</h3>
                  <p className="mt-1 text-xs text-[#0B1530] leading-relaxed">
                    {activeReport.evidenceNote}
                  </p>
                </div>

                <div className="md:col-span-2">
                  <h3 className="text-xs font-semibold text-[#64748B]">Additional Notes</h3>
                  <p className="mt-1 text-xs text-[#0B1530] leading-relaxed">
                    {activeReport.additionalNotes}
                  </p>
                </div>

                {activeReport.reviewerFeedback && (
                  <div className="md:col-span-2 rounded-lg bg-[#F5F7FC] border border-slate-200 p-4">
                    <h3 className="text-xs font-semibold text-[#0B1530]">Reviewer Feedback</h3>
                    <p className="mt-1 text-xs text-[#64748B] leading-relaxed">
                      {activeReport.reviewerFeedback}
                    </p>
                  </div>
                )}
              </div>
            </section>
          )}
        </div>
      ) : (
        <section className="bg-white rounded-xl border border-slate-200/90 p-10 text-center">
          <p className="text-sm font-semibold text-[#0B1530]">
            No reports with &ldquo;{statusFilter}&rdquo; status
          </p>
          <p className="text-xs text-[#64748B] mt-1">
            Select another filter tab or compose a new daily report draft.
          </p>
        </section>
      )}
    </div>
  );
};
