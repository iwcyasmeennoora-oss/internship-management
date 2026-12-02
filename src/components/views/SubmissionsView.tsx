import React, { useEffect, useMemo, useState } from 'react';
import { ExternalLink, Github, Globe, History, Linkedin, RotateCw, Video } from 'lucide-react';
import { usePortalState } from '../../context/PortalStateContext';
import { SubmissionItem } from '../../types/portal';
import { incrementVersion, isValidHttpUrl } from '../../utils/validation';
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

export const SubmissionsView: React.FC<SubmissionsViewProps> = ({ onNavigateDashboard }) => {
  const { internSubmissions, resubmitInternSubmission, isAccountDeactivated, showToast } =
    usePortalState();

  const [typeFilter, setTypeFilter] = useState<TypeFilter>('All');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All');
  const [selectedId, setSelectedId] = useState<string>(internSubmissions[0]?.id ?? '');

  // Resubmission Form State
  const [resubmitNotes, setResubmitNotes] = useState('');
  const [resubmitGithub, setResubmitGithub] = useState('');
  const [resubmitLive, setResubmitLive] = useState('');
  const [resubmitVideo, setResubmitVideo] = useState('');
  const [resubmitLinkedIn, setResubmitLinkedIn] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const filteredSubmissions = useMemo(() => {
    return internSubmissions.filter((item) => {
      const matchesType = typeFilter === 'All' || item.submissionType === typeFilter;
      const matchesStatus = statusFilter === 'All' || item.status === statusFilter;
      return matchesType && matchesStatus;
    });
  }, [internSubmissions, typeFilter, statusFilter]);

  const selectedSubmission =
    filteredSubmissions.find((s) => s.id === selectedId) ?? filteredSubmissions[0] ?? null;

  useEffect(() => {
    if (!selectedSubmission) return;
    setResubmitGithub(selectedSubmission.githubUrl);
    setResubmitLive(selectedSubmission.liveUrl);
    setResubmitVideo(selectedSubmission.fridayVideoUrl ?? '');
    setResubmitLinkedIn(selectedSubmission.linkedInProofUrl ?? '');
  }, [selectedSubmission]);

  const canResubmit =
    selectedSubmission?.status === 'Needs Revision' ||
    selectedSubmission?.status === 'Rejected';

  const handleSelectRow = (item: SubmissionItem) => {
    setSelectedId(item.id);
    setResubmitGithub(item.githubUrl);
    setResubmitLive(item.liveUrl);
    setResubmitVideo(item.fridayVideoUrl ?? '');
    setResubmitLinkedIn(item.linkedInProofUrl ?? '');
    setResubmitNotes('');
    setFormError(null);
  };

  const handleResubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSubmission || isSubmitting || isAccountDeactivated) return;

    if (resubmitGithub.trim() && !isValidHttpUrl(resubmitGithub)) {
      const msg = 'Updated GitHub URL must start with http:// or https://.';
      setFormError(msg);
      showToast('error', msg);
      return;
    }
    if (resubmitLive.trim() && !isValidHttpUrl(resubmitLive)) {
      const msg = 'Updated Live Project URL must start with http:// or https://.';
      setFormError(msg);
      showToast('error', msg);
      return;
    }
    if (resubmitVideo.trim() && !isValidHttpUrl(resubmitVideo)) {
      const msg = 'Updated Friday Video URL must start with http:// or https://.';
      setFormError(msg);
      showToast('error', msg);
      return;
    }
    if (resubmitLinkedIn.trim() && !isValidHttpUrl(resubmitLinkedIn)) {
      const msg = 'Updated LinkedIn Proof URL must start with http:// or https://.';
      setFormError(msg);
      showToast('error', msg);
      return;
    }
    if (!resubmitGithub.trim() && !selectedSubmission.githubUrl) {
      const msg = 'Please attach a GitHub URL before resubmitting.';
      setFormError(msg);
      showToast('error', msg);
      return;
    }
    if (resubmitNotes.trim().length < 10) {
      const msg = 'Revision summary notes must be at least 10 characters.';
      setFormError(msg);
      showToast('error', msg);
      return;
    }

    setIsSubmitting(true);
    setFormError(null);
    const nextVersion = incrementVersion(selectedSubmission.version);
    resubmitInternSubmission(
      selectedSubmission.id,
      resubmitGithub.trim(),
      resubmitLive.trim(),
      resubmitNotes.trim(),
      {
        fridayVideoUrl: resubmitVideo.trim() || undefined,
        linkedInProofUrl: resubmitLinkedIn.trim() || undefined,
      }
    );
    setResubmitNotes('');
    showToast(
      'success',
      `Resubmitted "${selectedSubmission.title}" as ${nextVersion} and synced to Admin review queue.`
    );
    window.setTimeout(() => setIsSubmitting(false), 350);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Submissions"
        subtitle="All submitted daily reports and weekly deliverables with version history, feedback, and resubmission."
        breadcrumbSection="My Submissions"
        onNavigateDashboard={onNavigateDashboard}
      />

      <DemoNoticeBanner message="Resubmitting a returned deliverable validates URLs, increments the version, and persists to local browser demo storage only." />

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap items-center p-1 bg-white rounded-lg border border-[#E8E8E5]">
          {(['All', 'Daily Report', 'Weekly Deliverable'] as TypeFilter[]).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setTypeFilter(tab)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                typeFilter === tab
                  ? 'bg-[#101C36] text-white'
                  : 'text-[#68738A] hover:text-[#17233B]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="inline-flex flex-wrap items-center p-1 bg-[#F5F4F0] rounded-lg border border-[#E8E8E5]">
          {(['All', 'Accepted', 'Under Review', 'Needs Revision', 'Rejected'] as StatusFilter[]).map(
            (tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  statusFilter === tab
                    ? 'bg-white text-[#17233B] shadow-xs'
                    : 'text-[#68738A] hover:text-[#17233B]'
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
          <section className="xl:col-span-7 bg-white rounded-xl border border-[#E8E8E5] shadow-[0_1px_2px_rgba(16,28,54,0.03)] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E8E8E5] bg-[#FAF9F6] text-xs font-semibold text-[#68738A]">
                    <th className="py-3 px-5">Submission</th>
                    <th className="py-3 px-3">Ver.</th>
                    <th className="py-3 px-4">Submitted</th>
                    <th className="py-3 px-3 text-right">Score</th>
                    <th className="py-3 px-5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFEFE9] text-sm">
                  {filteredSubmissions.map((item) => {
                    const isSelected = item.id === selectedSubmission?.id;
                    return (
                      <tr
                        key={item.id}
                        onClick={() => handleSelectRow(item)}
                        className={`cursor-pointer transition-colors ${
                          isSelected ? 'bg-[#3157C8]/[0.05]' : 'hover:bg-[#FAF9F6]'
                        }`}
                      >
                        <td className="py-3.5 px-5">
                          <div className="font-medium text-[#17233B]">{item.title}</div>
                          <div className="text-xs text-[#68738A] mt-0.5">
                            {item.submissionType} · Week {item.weekNumber}
                          </div>
                        </td>
                        <td className="py-3.5 px-3 font-mono text-xs tabular-nums text-[#17233B] whitespace-nowrap">
                          {item.version}
                        </td>
                        <td className="py-3.5 px-4 font-mono text-xs tabular-nums text-[#68738A] whitespace-nowrap">
                          {item.submittedAt}
                        </td>
                        <td className="py-3.5 px-3 text-right font-mono text-xs tabular-nums font-semibold text-[#17233B] whitespace-nowrap">
                          {item.score !== null ? `${item.score}/100` : '—'}
                        </td>
                        <td className="py-3.5 px-5 whitespace-nowrap">
                          <StatusText
                            label={item.status}
                            tone={STATUS_TONE[item.status]}
                            variant="inline"
                          />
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
            <section className="xl:col-span-5 bg-white rounded-xl border border-[#E8E8E5] p-5 sm:p-6 shadow-[0_1px_2px_rgba(16,28,54,0.03)] space-y-5">
              <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#EFEFE9]">
                <span className="text-xs font-medium text-[#68738A] tabular-nums">
                  {selectedSubmission.submissionType} · {selectedSubmission.version}
                </span>
                <StatusText
                  label={selectedSubmission.status}
                  tone={STATUS_TONE[selectedSubmission.status]}
                />
              </div>

              <div>
                <h2 className="font-display text-base font-semibold text-[#17233B]">
                  {selectedSubmission.title}
                </h2>
                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#68738A] tabular-nums">
                  <span>Submitted: {selectedSubmission.submittedAt}</span>
                  <span>Reviewer: {selectedSubmission.reviewer}</span>
                </div>
              </div>

              <div className="rounded-lg bg-[#FAF9F6] border border-[#E8E8E5] p-4">
                <h3 className="text-xs font-semibold text-[#17233B]">Reviewer Feedback</h3>
                <p className="font-support mt-1 text-xs text-[#4D5870] leading-relaxed">
                  {selectedSubmission.feedback}
                </p>
              </div>

              <div className="flex flex-wrap gap-3 text-xs">
                {selectedSubmission.githubUrl && (
                  <a
                    href={selectedSubmission.githubUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-[#3157C8] hover:underline"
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
                    className="inline-flex items-center gap-1.5 text-[#3157C8] hover:underline"
                  >
                    <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Live Preview Link</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
                {selectedSubmission.fridayVideoUrl && (
                  <a
                    href={selectedSubmission.fridayVideoUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-[#8B78D8] hover:underline"
                  >
                    <Video className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Friday Demo Video</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
                {selectedSubmission.linkedInProofUrl && (
                  <a
                    href={selectedSubmission.linkedInProofUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-[#3157C8] hover:underline"
                  >
                    <Linkedin className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>LinkedIn Proof</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>

              {/* Resubmission Interface for Returned Submissions */}
              {canResubmit && (
                <form
                  onSubmit={handleResubmit}
                  noValidate
                  className="pt-4 border-t border-[#EFEFE9] space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-semibold text-[#17233B] flex items-center gap-1.5">
                      <RotateCw className="w-3.5 h-3.5 text-[#3157C8]" aria-hidden="true" />
                      <span>
                        Resubmit Deliverable ({selectedSubmission.version} &rarr;{' '}
                        {incrementVersion(selectedSubmission.version)})
                      </span>
                    </h3>
                  </div>

                  <div>
                    <label htmlFor="resub-gh" className="block text-[11px] font-medium text-[#68738A] mb-1">
                      Updated GitHub URL
                    </label>
                    <input
                      id="resub-gh"
                      type="url"
                      value={resubmitGithub}
                      onChange={(e) => {
                        setResubmitGithub(e.target.value);
                        setFormError(null);
                      }}
                      placeholder="https://github.com/..."
                      className="w-full h-9 px-3 text-xs rounded-lg border border-[#E8E8E5] bg-white text-[#17233B] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12"
                    />
                  </div>

                  <div>
                    <label htmlFor="resub-live" className="block text-[11px] font-medium text-[#68738A] mb-1">
                      Updated Live Project URL
                    </label>
                    <input
                      id="resub-live"
                      type="url"
                      value={resubmitLive}
                      onChange={(e) => {
                        setResubmitLive(e.target.value);
                        setFormError(null);
                      }}
                      placeholder="https://preview..."
                      className="w-full h-9 px-3 text-xs rounded-lg border border-[#E8E8E5] bg-white text-[#17233B] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12"
                    />
                  </div>

                  {selectedSubmission.submissionType === 'Weekly Deliverable' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="resub-video" className="block text-[11px] font-medium text-[#68738A] mb-1">
                          Friday Demo Video URL
                        </label>
                        <input
                          id="resub-video"
                          type="url"
                          value={resubmitVideo}
                          onChange={(e) => {
                            setResubmitVideo(e.target.value);
                            setFormError(null);
                          }}
                          placeholder="https://video-demo.example/..."
                          className="w-full h-9 px-3 text-xs rounded-lg border border-[#E8E8E5] bg-white text-[#17233B] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12"
                        />
                      </div>
                      <div>
                        <label htmlFor="resub-linkedin" className="block text-[11px] font-medium text-[#68738A] mb-1">
                          LinkedIn Proof URL
                        </label>
                        <input
                          id="resub-linkedin"
                          type="url"
                          value={resubmitLinkedIn}
                          onChange={(e) => {
                            setResubmitLinkedIn(e.target.value);
                            setFormError(null);
                          }}
                          placeholder="https://linkedin.com/posts/..."
                          className="w-full h-9 px-3 text-xs rounded-lg border border-[#E8E8E5] bg-white text-[#17233B] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12"
                        />
                      </div>
                    </div>
                  )}

                  <div>
                    <label htmlFor="resub-notes" className="block text-[11px] font-medium text-[#68738A] mb-1">
                      Revision Summary Notes (min. 10 characters) *
                    </label>
                    <textarea
                      id="resub-notes"
                      rows={2}
                      value={resubmitNotes}
                      onChange={(e) => {
                        setResubmitNotes(e.target.value);
                        setFormError(null);
                      }}
                      placeholder="Describe what was fixed in response to reviewer feedback..."
                      className="w-full p-2.5 text-xs rounded-lg border border-[#E8E8E5] bg-white text-[#17233B] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12"
                    />
                  </div>

                  {formError && (
                    <p className="text-[11px] text-[#B54147] font-medium">{formError}</p>
                  )}

                  <button
                    type="submit"
                    disabled={isSubmitting || isAccountDeactivated}
                    className="w-full py-2 px-4 rounded-lg bg-[#3157C8] hover:bg-[#2646A8] disabled:opacity-50 text-white text-xs font-medium transition-colors cursor-pointer disabled:cursor-not-allowed"
                  >
                    {isSubmitting ? 'Resubmitting...' : 'Resubmit Deliverable (Demo)'}
                  </button>
                </form>
              )}

              {/* Previous Submission History */}
              <div className="pt-4 border-t border-[#EFEFE9]">
                <h3 className="text-xs font-semibold text-[#68738A] flex items-center gap-1.5 mb-3">
                  <History className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Version &amp; Submission History</span>
                </h3>
                <ol className="space-y-3">
                  {selectedSubmission.history.map((hist) => (
                    <li
                      key={`${selectedSubmission.id}-${hist.version}`}
                      className="rounded-lg bg-[#FAF9F6] border border-[#E8E8E5] p-3 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono font-semibold text-[#17233B] tabular-nums">
                          {hist.version}
                        </span>
                        <StatusText
                          label={hist.reviewerStatus}
                          tone={STATUS_TONE[hist.reviewerStatus]}
                          variant="inline"
                        />
                      </div>
                      <div className="text-[11px] font-mono text-[#68738A] mt-1 tabular-nums">
                        {hist.submittedAt}
                      </div>
                      <p className="text-[#17233B] mt-1.5">{hist.notes}</p>
                      <p className="text-[#68738A] mt-1">Reviewer: {hist.reviewerComment}</p>
                    </li>
                  ))}
                </ol>
              </div>
            </section>
          )}
        </div>
      ) : (
        <section className="bg-white rounded-xl border border-[#E8E8E5] p-10 text-center">
          <p className="text-sm font-semibold text-[#17233B]">No submissions match these filters</p>
          <p className="font-support text-xs text-[#68738A] mt-1">
            Adjust the submission type or status filters to inspect your deliverables.
          </p>
        </section>
      )}
    </div>
  );
};
