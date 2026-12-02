import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  ExternalLink,
  Github,
  Globe,
  Linkedin,
  RotateCcw,
  Video,
  XCircle,
} from 'lucide-react';
import { usePortalState } from '../../context/PortalStateContext';
import { AdminWeeklySubmissionItem } from '../../types/admin';
import { DemoNoticeBanner } from '../common/DemoNoticeBanner';
import { StatusText, StatusTone } from '../common/StatusText';
import { PageHeader } from '../layout/PageHeader';

interface WeeklySubmissionReviewsViewProps {
  submissions: AdminWeeklySubmissionItem[];
  onUpdateSubmission: (updated: AdminWeeklySubmissionItem) => void;
  onNavigateDashboard: () => void;
}

type StatusFilter = 'All' | AdminWeeklySubmissionItem['status'];

const STATUS_TONE: Record<AdminWeeklySubmissionItem['status'], StatusTone> = {
  'Pending Review': 'warning',
  Accepted: 'success',
  'Needs Revision': 'info',
  Rejected: 'danger',
};

export const WeeklySubmissionReviewsView: React.FC<WeeklySubmissionReviewsViewProps> = ({
  submissions,
  onUpdateSubmission,
  onNavigateDashboard,
}) => {
  const { showToast, requestConfirm } = usePortalState();
  const [filter, setFilter] = useState<StatusFilter>('All');
  const [selectedId, setSelectedId] = useState<string>(submissions[0]?.id ?? '');
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    if (filter === 'All') return submissions;
    return submissions.filter((s) => s.status === filter);
  }, [submissions, filter]);

  const active = filtered.find((s) => s.id === selectedId) ?? filtered[0] ?? null;

  const missingMandatoryItems = useMemo(() => {
    if (!active) return [];
    const missing: string[] = [];
    active.checklist.forEach((item) => {
      if (item.mandatory && (!item.completed || !item.approved)) {
        missing.push(
          `${item.day}: ${item.taskTitle} (${!item.completed ? 'Incomplete' : 'Not Approved'})`
        );
      }
    });
    const githubReq = active.githubRequired !== false;
    const liveReq = active.liveRequired !== false;
    const fridayReq = active.fridayDemoRequired !== false;
    const linkedInReq = Boolean(active.linkedInRequired);

    if (githubReq && !active.githubUrl) missing.push('GitHub repository link missing');
    if (liveReq && !active.liveUrl) missing.push('Live project link missing');
    if (fridayReq && !active.fridayVideoUrl) missing.push('Friday demo video link missing');
    if (linkedInReq && !active.linkedInProofUrl) {
      missing.push('LinkedIn proof link missing (configured as required)');
    }
    return missing;
  }, [active]);

  const handleToggleChecklistApproval = (day: string) => {
    if (!active) return;
    const targetRow = active.checklist.find((c) => c.day === day);
    if (!targetRow) return;
    if (!targetRow.completed && !targetRow.approved) {
      showToast(
        'error',
        `Cannot approve ${day}: intern has not marked this task complete yet.`
      );
      return;
    }
    const nextApproved = !targetRow.approved;
    onUpdateSubmission({
      ...active,
      checklist: active.checklist.map((c) =>
        c.day === day ? { ...c, approved: nextApproved } : c
      ),
    });
    showToast(
      'info',
      `${day} checklist item ${nextApproved ? 'approved' : 'unapproved'} for ${active.internName}.`
    );
  };

  const applyDecision = (
    item: AdminWeeklySubmissionItem,
    nextStatus: 'Accepted' | 'Needs Revision' | 'Rejected',
    trimmed: string
  ) => {
    onUpdateSubmission({
      ...item,
      status: nextStatus,
      feedbackHistory: [
        {
          date: '2026-12-01',
          reviewer: 'Elena Rostova (Admin)',
          status: nextStatus,
          version: item.version ?? 'v1.0',
          comment:
            trimmed ||
            (nextStatus === 'Accepted'
              ? 'Weekly pack checklist and deliverable links verified.'
              : 'Updated status.'),
        },
        ...item.feedbackHistory,
      ],
    });
    setReason('');
    showToast(
      nextStatus === 'Accepted' ? 'success' : 'info',
      `Week ${item.weekNumber} submission for ${item.internName} marked "${nextStatus}" (Demo).`
    );
  };

  const handleDecision = (nextStatus: 'Accepted' | 'Needs Revision' | 'Rejected') => {
    if (!active) return;

    if (nextStatus === 'Accepted' && missingMandatoryItems.length > 0) {
      const msg = `Cannot accept Week ${active.weekNumber}: ${missingMandatoryItems.length} mandatory requirement${missingMandatoryItems.length === 1 ? ' is' : 's are'} incomplete or unapproved.`;
      setReasonError(msg);
      showToast('error', msg);
      return;
    }

    const trimmed = reason.trim();
    if ((nextStatus === 'Needs Revision' || nextStatus === 'Rejected') && trimmed.length < 10) {
      setReasonError(
        `Please provide a written reason (at least 10 characters) before selecting "${nextStatus}".`
      );
      showToast('error', 'Provide at least 10 characters of written review reason.');
      return;
    }
    setReasonError(null);

    if (nextStatus === 'Rejected') {
      requestConfirm({
        title: `Reject ${active.internName}'s Week ${active.weekNumber} Submission?`,
        description: `This marks the weekly submission pack as Rejected with reason: "${trimmed}".`,
        confirmLabel: 'Reject Weekly Pack',
        tone: 'danger',
        onConfirm: () => applyDecision(active, 'Rejected', trimmed),
      });
      return;
    }

    applyDecision(active, nextStatus, trimmed);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Weekly Submission Reviews"
        subtitle="Inspect Monday–Friday checklists, required artifact links, missing mandatory items, and record pack decisions."
        breadcrumbRoot="VIRELEO Admin"
        breadcrumbSection="Weekly Submission Reviews"
        onNavigateDashboard={onNavigateDashboard}
      />

      <DemoNoticeBanner message="Weekly submission approvals, revision requests, and rejections validate locally and persist to browser demonstration state." />

      <div className="inline-flex flex-wrap max-w-full items-center p-1 bg-white rounded-lg border border-[#E8E8E5]">
        {(['All', 'Pending Review', 'Needs Revision', 'Accepted', 'Rejected'] as StatusFilter[]).map(
          (tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                filter === tab ? 'bg-[#101C36] text-white' : 'text-[#68738A] hover:text-[#17233B]'
              }`}
            >
              {tab}
            </button>
          )
        )}
      </div>

      {filtered.length > 0 ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Queue */}
          <div className="lg:col-span-4 bg-white rounded-xl border border-[#E8E8E5] shadow-[0_1px_2px_rgba(16,28,54,0.03)] divide-y divide-[#EFEFE9] overflow-hidden">
            {filtered.map((item) => {
              const isSelected = item.id === active?.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(item.id);
                    setReason('');
                    setReasonError(null);
                  }}
                  className={`w-full p-4 text-left transition-colors cursor-pointer ${
                    isSelected ? 'bg-[#3157C8]/[0.05]' : 'hover:bg-[#FAF9F6]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-[#68738A] font-mono tabular-nums">
                    <span>Week {item.weekNumber}</span>
                    <StatusText variant="inline" label={item.status} tone={STATUS_TONE[item.status]} />
                  </div>
                  <h2 className="font-display text-sm font-semibold text-[#17233B] mt-1">
                    {item.internName}
                  </h2>
                  <p className="text-xs text-[#68738A] mt-0.5">
                    {item.department} · <span className="font-mono">{item.batch}</span>
                  </p>
                </button>
              );
            })}
          </div>

          {/* Detail Inspection */}
          {active && (
            <section className="lg:col-span-8 bg-white rounded-xl border border-[#E8E8E5] p-5 sm:p-6 shadow-[0_1px_2px_rgba(16,28,54,0.03)] space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#EFEFE9]">
                <div>
                  <div className="text-xs text-[#68738A] font-mono tabular-nums">
                    Week {active.weekNumber} Submission · {active.version ?? 'v1.0'} · {active.submittedAt}
                  </div>
                  <h2 className="font-display text-lg font-semibold text-[#17233B] mt-0.5">
                    {active.internName}
                  </h2>
                  <p className="text-xs text-[#68738A]">
                    {active.department} · <span className="font-mono">{active.batch}</span>
                  </p>
                </div>
                <StatusText label={active.status} tone={STATUS_TONE[active.status]} />
              </div>

              {/* Missing Mandatory Alert */}
              {missingMandatoryItems.length > 0 && (
                <div className="rounded-lg bg-[#C58A36]/[0.08] border border-[#C58A36]/25 p-4 text-xs">
                  <div className="font-semibold text-[#A87224] flex items-center gap-1.5">
                    <AlertCircle className="w-4 h-4 text-[#C58A36] shrink-0" />
                    <span>
                      Accept Blocked — Missing or Unapproved Mandatory Items ({missingMandatoryItems.length})
                    </span>
                  </div>
                  <ul className="font-support mt-2 space-y-1 text-[#A87224] list-disc pl-5">
                    {missingMandatoryItems.map((msg) => (
                      <li key={msg}>{msg}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Monday-Friday Checklist */}
              <div>
                <h3 className="text-xs font-semibold text-[#68738A] mb-2">
                  Monday–Friday Checklist (Toggle Reviewer Approval per Row)
                </h3>
                <div className="divide-y divide-[#EFEFE9] border border-[#E8E8E5] rounded-lg">
                  {active.checklist.map((row) => (
                    <div
                      key={row.day}
                      className="p-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs"
                    >
                      <div>
                        <span className="font-semibold text-[#17233B]">{row.day}: </span>
                        <span className="font-support text-[#4D5870]">{row.taskTitle}</span>
                        <span
                          className={`ml-2 text-[11px] font-medium ${
                            row.mandatory ? 'text-[#6F5CC4]' : 'text-[#68738A]'
                          }`}
                        >
                          {row.mandatory ? 'Mandatory' : 'Optional'}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                        <StatusText
                          variant="inline"
                          label={row.completed ? 'Intern Complete' : 'Incomplete'}
                          tone={row.completed ? 'info' : 'danger'}
                        />
                        <StatusText
                          variant="inline"
                          label={row.approved ? 'Approved' : 'Not Approved'}
                          tone={row.approved ? 'success' : 'warning'}
                        />
                        <button
                          type="button"
                          onClick={() => handleToggleChecklistApproval(row.day)}
                          disabled={!row.completed && !row.approved}
                          title={
                            !row.completed && !row.approved
                              ? 'Intern must mark task complete first'
                              : row.approved
                                ? 'Unapprove checklist row'
                                : 'Approve checklist row'
                          }
                          className={`px-2.5 py-1 rounded-md border text-[11px] font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap ${
                            row.approved
                              ? 'bg-[#168568]/[0.07] border-[#168568]/25 text-[#168568] hover:bg-[#168568]/[0.12]'
                              : 'bg-white border-[#E8E8E5] text-[#17233B] hover:bg-[#FAF9F6]'
                          }`}
                        >
                          {row.approved ? 'Unapprove' : 'Approve Row'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Required Links */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="rounded-lg bg-[#FAF9F6] border border-[#E8E8E5] p-3">
                  <div className="text-[#68738A] flex items-center gap-1.5">
                    <Github className="w-3.5 h-3.5 text-[#17233B]" />
                    <span>GitHub Repository</span>
                  </div>
                  {active.githubUrl ? (
                    <a
                      href={active.githubUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-1 text-[#3157C8] hover:text-[#2646A8] hover:underline inline-flex items-center gap-1 break-all"
                    >
                      <span>{active.githubUrl}</span>
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </a>
                  ) : (
                    <p className="mt-1 text-[#B54147] font-medium">Missing GitHub link</p>
                  )}
                </div>

                <div className="rounded-lg bg-[#FAF9F6] border border-[#E8E8E5] p-3">
                  <div className="text-[#68738A] flex items-center gap-1.5">
                    <Globe className="w-3.5 h-3.5 text-[#3157C8]" />
                    <span>Live Project Link</span>
                  </div>
                  {active.liveUrl ? (
                    <a
                      href={active.liveUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-1 text-[#3157C8] hover:text-[#2646A8] hover:underline inline-flex items-center gap-1 break-all"
                    >
                      <span>{active.liveUrl}</span>
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </a>
                  ) : (
                    <p className="mt-1 text-[#B54147] font-medium">Missing Live link</p>
                  )}
                </div>

                <div className="rounded-lg bg-[#FAF9F6] border border-[#E8E8E5] p-3">
                  <div className="text-[#68738A] flex items-center gap-1.5">
                    <Video className="w-3.5 h-3.5 text-[#6F5CC4]" />
                    <span>Friday Video Link</span>
                  </div>
                  {active.fridayVideoUrl ? (
                    <a
                      href={active.fridayVideoUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-1 text-[#3157C8] hover:text-[#2646A8] hover:underline inline-flex items-center gap-1 break-all"
                    >
                      <span>{active.fridayVideoUrl}</span>
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </a>
                  ) : (
                    <p className="mt-1 text-[#B54147] font-medium">Missing Friday Video link</p>
                  )}
                </div>

                {active.linkedInRequired && (
                  <div className="rounded-lg bg-[#FAF9F6] border border-[#E8E8E5] p-3">
                    <div className="text-[#68738A] flex items-center gap-1.5">
                      <Linkedin className="w-3.5 h-3.5 text-[#3157C8]" />
                      <span>LinkedIn Proof (Required)</span>
                    </div>
                    {active.linkedInProofUrl ? (
                      <a
                        href={active.linkedInProofUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-1 text-[#3157C8] hover:text-[#2646A8] hover:underline inline-flex items-center gap-1 break-all"
                      >
                        <span>{active.linkedInProofUrl}</span>
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                    ) : (
                      <p className="mt-1 text-[#B54147] font-medium">Missing LinkedIn proof</p>
                    )}
                  </div>
                )}
              </div>

              {/* Feedback History */}
              {active.feedbackHistory.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold text-[#68738A] mb-2">Feedback History</h3>
                  <div className="space-y-2">
                    {active.feedbackHistory.map((fb, idx) => (
                      <div
                        key={`${active.id}-fb-${fb.date}-${idx}`}
                        className="rounded-lg border border-[#E8E8E5] p-3 text-xs"
                      >
                        <div className="flex flex-wrap justify-between gap-2 font-medium text-[#17233B] tabular-nums">
                          <span>
                            {fb.reviewer} · {fb.status}
                          </span>
                          <span className="font-mono text-[#68738A]">{fb.date}</span>
                        </div>
                        <p className="font-support text-[#4D5870] mt-1">{fb.comment}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="pt-4 border-t border-[#EFEFE9] space-y-3">
                <label htmlFor="wsub-reason" className="block text-xs font-semibold text-[#17233B]">
                  Reviewer Comment / Reason (Min 10 chars for Request Revision &amp; Reject)
                </label>
                <textarea
                  id="wsub-reason"
                  rows={2}
                  value={reason}
                  onChange={(e) => {
                    setReason(e.target.value);
                    setReasonError(null);
                  }}
                  placeholder="Provide feedback or cite missing checklist items..."
                  className="w-full p-2.5 text-xs rounded-lg border border-[#E8E8E5] bg-white text-[#17233B] placeholder:text-[#68738A] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12 transition-colors"
                />
                {reasonError && <p className="text-xs text-[#B54147] font-medium">{reasonError}</p>}

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    disabled={missingMandatoryItems.length > 0}
                    onClick={() => handleDecision('Accepted')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#168568] hover:bg-[#126E55] disabled:bg-[#EFEFE9] disabled:text-[#68738A] disabled:cursor-not-allowed text-white text-xs font-medium cursor-pointer transition-colors whitespace-nowrap"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>
                      {missingMandatoryItems.length > 0 ? 'Accept Blocked' : 'Accept'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDecision('Needs Revision')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#C58A36] hover:bg-[#B07829] text-white text-xs font-medium cursor-pointer transition-colors whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Request Revision</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDecision('Rejected')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#C44F55] hover:bg-[#AA3E44] text-white text-xs font-medium cursor-pointer transition-colors whitespace-nowrap"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    <span>Reject</span>
                  </button>
                </div>
                {missingMandatoryItems.length > 0 && (
                  <p className="text-[11px] text-[#A87224]">
                    Approve all completed mandatory rows and ensure required links are attached before accepting.
                  </p>
                )}
              </div>
            </section>
          )}
        </div>
      ) : (
        <section className="bg-white rounded-xl border border-[#E8E8E5] p-10 text-center text-xs text-[#68738A] shadow-[0_1px_2px_rgba(16,28,54,0.03)]">
          No weekly submissions match this filter.
        </section>
      )}
    </div>
  );
};
