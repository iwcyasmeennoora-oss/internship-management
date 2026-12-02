import React, { useMemo, useState } from 'react';
import { ExternalLink, Github, Globe, History, RotateCw } from 'lucide-react';
import { SAMPLE_SUBMISSIONS } from '../../data/samplePortalData';
import { SubmissionItem } from '../../types/portal';
import { DemoNoticeBanner } from '../common/DemoNoticeBanner';
import { StatusText, StatusTone } from '../common/StatusText';
import { PageHeader } from '../layout/PageHeader';

interface SubmissionsViewProps {
  onNavigateDashboard: () => void;
}

type TypeFilter = 'All' | SubmissionItem['submissionType'];
type StatusFilter = 'All' | SubmissionItem['status'];

const STATUS_TONE: Record<SubmissionItem['status'], StatusTone> = {
  Accepted: 'success',
  'Under Review': 'info',
  'Needs Revision': 'warning',
  Rejected: 'danger',
};

function incrementVersion(version: string): string {
  const match = version.match(/^v(\d+)\.(\d+)$/i);
  if (!match) return 'v1.1';
  const major = Number(match[1]);
  const minor = Number(match[2]) + 1;
  return `v${major}.${minor}`;
}

export const SubmissionsView: React.FC<SubmissionsViewProps> = ({ onNavigateDashboard }) => {
  const [submissions, setSubmissions] = useState<SubmissionItem[]>(SAMPLE_SUBMISSIONS);
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('All');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All');
  const [selectedId, setSelectedId] = useState<string>(SAMPLE_SUBMISSIONS[0].id);

  // Resubmission Form State
  const [resubmitNotes, setResubmitNotes] = useState('');
  const [resubmitGithub, setResubmitGithub] = useState('');
  const [resubmitLive, setResubmitLive] = useState('');

  const filteredSubmissions = useMemo(() => {
    return submissions.filter((item) => {
      const matchesType = typeFilter === 'All' || item.submissionType === typeFilter;
      const matchesStatus = statusFilter === 'All' || item.status === statusFilter;
      return matchesType && matchesStatus;
    });
  }, [submissions, typeFilter, statusFilter]);

  const selectedSubmission =
    filteredSubmissions.find((s) => s.id === selectedId) ?? filteredSubmissions[0] ?? null;

  const canResubmit =
    selectedSubmission?.status === 'Needs Revision' ||
    selectedSubmission?.status === 'Rejected';

  const handleSelectRow = (item: SubmissionItem) => {
    setSelectedId(item.id);
    setResubmitGithub(item.githubUrl);
    setResubmitLive(item.liveUrl);
    setResubmitNotes('');
  };

  const handleResubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSubmission || !resubmitNotes.trim()) return;

    const nextVersion = incrementVersion(selectedSubmission.version);
    const timestamp = 'Dec 01, 2026 · Demo Update';

    setSubmissions((prev) =>
      prev.map((item) => {
        if (item.id !== selectedSubmission.id) return item;
        return {
          ...item,
          version: nextVersion,
          submittedAt: 'Dec 01, 2026',
          status: 'Under Review',
          githubUrl: resubmitGithub.trim() || item.githubUrl,
          liveUrl: resubmitLive.trim() || item.liveUrl,
          feedback: 'Resubmitted in local frontend demo preview. Awaiting reviewer check.',
          history: [
            {
              version: nextVersion,
              submittedAt: timestamp,
              notes: resubmitNotes.trim(),
              reviewerStatus: 'Under Review',
              reviewerComment: 'Queued for updated evaluation (Demo Preview).',
            },
            ...item.history,
          ],
        };
      })
    );

    setResubmitNotes('');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Submissions"
        subtitle="All submitted daily reports and weekly deliverables with version history, feedback, and resubmission."
        breadcrumbSection="My Submissions"
        onNavigateDashboard={onNavigateDashboard}
      />

      <DemoNoticeBanner message="Resubmitting a returned deliverable increments the version and appends to the submission history in local frontend state only." />

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap items-center p-1 bg-white rounded-lg border border-slate-200">
          {(['All', 'Daily Report', 'Weekly Deliverable'] as TypeFilter[]).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setTypeFilter(tab)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                typeFilter === tab
                  ? 'bg-[#0B1530] text-white'
                  : 'text-[#64748B] hover:text-[#0B1530]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="inline-flex flex-wrap items-center p-1 bg-white rounded-lg border border-slate-200">
          {(['All', 'Accepted', 'Under Review', 'Needs Revision', 'Rejected'] as StatusFilter[]).map(
            (tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  statusFilter === tab
                    ? 'bg-[#6D43E8] text-white'
                    : 'text-[#64748B] hover:text-[#0B1530]'
                }`}
              >
                {tab}
              </button>
            )
          )}
        </div>
      </div>

      {filteredSubmissions.length > 0 ? (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Submissions Table */}
          <section className="xl:col-span-7 bg-white rounded-xl border border-slate-200/90 shadow-[0_1px_2px_rgba(11,21,48,0.04)] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-[#F5F7FC]/70 text-xs font-semibold text-[#64748B]">
                    <th className="py-3 px-5">Submission</th>
                    <th className="py-3 px-3">Ver.</th>
                    <th className="py-3 px-4">Submitted</th>
                    <th className="py-3 px-3 text-right">Score</th>
                    <th className="py-3 px-5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredSubmissions.map((item) => {
                    const isSelected = item.id === selectedSubmission?.id;
                    return (
                      <tr
                        key={item.id}
                        onClick={() => handleSelectRow(item)}
                        className={`cursor-pointer transition-colors ${
                          isSelected ? 'bg-[#2563EB]/[0.05]' : 'hover:bg-[#F5F7FC]/60'
                        }`}
                      >
                        <td className="py-3.5 px-5">
                          <div className="font-medium text-[#0B1530]">{item.title}</div>
                          <div className="text-xs text-[#64748B] mt-0.5">
                            {item.submissionType} · Week {item.weekNumber}
                          </div>
                        </td>
                        <td className="py-3.5 px-3 font-mono text-xs tabular-nums text-[#0B1530] whitespace-nowrap">
                          {item.version}
                        </td>
                        <td className="py-3.5 px-4 text-xs tabular-nums text-[#64748B] whitespace-nowrap">
                          {item.submittedAt}
                        </td>
                        <td className="py-3.5 px-3 text-right font-mono text-xs tabular-nums font-semibold text-[#0B1530] whitespace-nowrap">
                          {item.score !== null ? `${item.score}/100` : '—'}
                        </td>
                        <td className="py-3.5 px-5 whitespace-nowrap">
                          <StatusText label={item.status} tone={STATUS_TONE[item.status]} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* Submission Details, Resubmission & Version History */}
          {selectedSubmission && (
            <section className="xl:col-span-5 bg-white rounded-xl border border-slate-200/90 p-5 sm:p-6 shadow-[0_1px_2px_rgba(11,21,48,0.04)] space-y-5">
              <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-100">
                <span className="text-xs font-medium text-[#64748B] tabular-nums">
                  {selectedSubmission.submissionType} · {selectedSubmission.version}
                </span>
                <StatusText
                  label={selectedSubmission.status}
                  tone={STATUS_TONE[selectedSubmission.status]}
                />
              </div>

              <div>
                <h2 className="text-base font-semibold text-[#0B1530]">
                  {selectedSubmission.title}
                </h2>
                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#64748B] tabular-nums">
                  <span>Submitted: {selectedSubmission.submittedAt}</span>
                  <span>Reviewer: {selectedSubmission.reviewer}</span>
                </div>
              </div>

              <div className="rounded-lg bg-[#F5F7FC] border border-slate-200/70 p-4">
                <h3 className="text-xs font-semibold text-[#0B1530]">Reviewer Feedback</h3>
                <p className="mt-1 text-xs text-[#64748B] leading-relaxed">
                  {selectedSubmission.feedback}
                </p>
              </div>

              <div className="flex flex-wrap gap-3 text-xs">
                {selectedSubmission.githubUrl && (
                  <a
                    href={selectedSubmission.githubUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-[#2563EB] hover:underline"
                  >
                    <Github className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>GitHub Link</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
                {selectedSubmission.liveUrl && (
                  <a
                    href={selectedSubmission.liveUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-[#2563EB] hover:underline"
                  >
                    <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Live Preview Link</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>

              {/* Resubmission Interface for Returned Submissions */}
              {canResubmit && (
                <form
                  onSubmit={handleResubmit}
                  className="pt-4 border-t border-slate-100 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-semibold text-[#0B1530] flex items-center gap-1.5">
                      <RotateCw className="w-3.5 h-3.5 text-[#2563EB]" aria-hidden="true" />
                      <span>
                        Resubmit Deliverable ({selectedSubmission.version} &rarr;{' '}
                        {incrementVersion(selectedSubmission.version)})
                      </span>
                    </h3>
                  </div>

                  <div>
                    <label htmlFor="resub-gh" className="block text-[11px] font-medium text-[#64748B] mb-1">
                      Updated GitHub URL
                    </label>
                    <input
                      id="resub-gh"
                      type="url"
                      value={resubmitGithub}
                      onChange={(e) => setResubmitGithub(e.target.value)}
                      placeholder="https://github.com/..."
                      className="w-full h-9 px-3 text-xs rounded-lg border border-slate-200 text-[#0B1530] focus:outline-none focus:border-[#2563EB]"
                    />
                  </div>

                  <div>
                    <label htmlFor="resub-live" className="block text-[11px] font-medium text-[#64748B] mb-1">
                      Updated Live Project URL
                    </label>
                    <input
                      id="resub-live"
                      type="url"
                      value={resubmitLive}
                      onChange={(e) => setResubmitLive(e.target.value)}
                      placeholder="https://preview..."
                      className="w-full h-9 px-3 text-xs rounded-lg border border-slate-200 text-[#0B1530] focus:outline-none focus:border-[#2563EB]"
                    />
                  </div>

                  <div>
                    <label htmlFor="resub-notes" className="block text-[11px] font-medium text-[#64748B] mb-1">
                      Revision Summary Notes *
                    </label>
                    <textarea
                      id="resub-notes"
                      rows={2}
                      value={resubmitNotes}
                      onChange={(e) => setResubmitNotes(e.target.value)}
                      placeholder="Describe what was fixed in response to reviewer feedback..."
                      className="w-full p-2.5 text-xs rounded-lg border border-slate-200 text-[#0B1530] focus:outline-none focus:border-[#2563EB]"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={!resubmitNotes.trim()}
                    className="w-full py-2 px-4 rounded-lg bg-[#2563EB] hover:bg-[#1d4ed8] disabled:opacity-50 text-white text-xs font-medium transition-colors cursor-pointer disabled:cursor-not-allowed"
                  >
                    Stage Resubmission (Demo Only)
                  </button>
                </form>
              )}

              {/* Previous Submission History */}
              <div className="pt-4 border-t border-slate-100">
                <h3 className="text-xs font-semibold text-[#64748B] flex items-center gap-1.5 mb-3">
                  <History className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Version &amp; Submission History</span>
                </h3>
                <ol className="space-y-3">
                  {selectedSubmission.history.map((hist) => (
                    <li
                      key={`${selectedSubmission.id}-${hist.version}`}
                      className="rounded-lg border border-slate-200/80 p-3 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono font-semibold text-[#0B1530] tabular-nums">
                          {hist.version}
                        </span>
                        <StatusText
                          label={hist.reviewerStatus}
                          tone={STATUS_TONE[hist.reviewerStatus]}
                        />
                      </div>
                      <div className="text-[11px] text-[#64748B] mt-1 tabular-nums">
                        {hist.submittedAt}
                      </div>
                      <p className="text-[#0B1530] mt-1.5">{hist.notes}</p>
                      <p className="text-[#64748B] mt-1">
                        Reviewer: {hist.reviewerComment}
                      </p>
                    </li>
                  ))}
                </ol>
              </div>
            </section>
          )}
        </div>
      ) : (
        <section className="bg-white rounded-xl border border-slate-200/90 p-10 text-center">
          <p className="text-sm font-semibold text-[#0B1530]">No submissions match these filters</p>
          <p className="text-xs text-[#64748B] mt-1">
            Adjust the submission type or status filters to inspect your deliverables.
          </p>
        </section>
      )}
    </div>
  );
};
