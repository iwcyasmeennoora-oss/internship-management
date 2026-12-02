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
    if (!active.githubUrl) missing.push('GitHub repository link missing');
    if (!active.liveUrl) missing.push('Live project link missing');
    if (!active.fridayVideoUrl) missing.push('Friday demo video link missing');
    if (active.linkedInRequired && !active.linkedInProofUrl) {
      missing.push('LinkedIn proof link missing (configured as required)');
    }
    return missing;
  }, [active]);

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

      <div className="inline-flex flex-wrap items-center p-1 bg-white rounded-lg border border-slate-200">
        {(['All', 'Pending Review', 'Needs Revision', 'Accepted', 'Rejected'] as StatusFilter[]).map(
          (tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                filter === tab ? 'bg-[#0B1530] text-white' : 'text-[#64748B] hover:text-[#0B1530]'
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
          <div className="lg:col-span-4 bg-white rounded-xl border border-slate-200/90 shadow-[0_1px_2px_rgba(11,21,48,0.04)] divide-y divide-slate-100 overflow-hidden">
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
                    isSelected ? 'bg-[#6D43E8]/[0.05]' : 'hover:bg-[#F5F7FC]/70'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-[#64748B] tabular-nums">
                    <span>Week {item.weekNumber}</span>
                    <StatusText label={item.status} tone={STATUS_TONE[item.status]} />
                  </div>
                  <h2 className="text-sm font-semibold text-[#0B1530] mt-1">{item.internName}</h2>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    {item.department} · {item.batch}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Detail Inspection */}
          {active && (
            <section className="lg:col-span-8 bg-white rounded-xl border border-slate-200/90 p-5 sm:p-6 shadow-[0_1px_2px_rgba(11,21,48,0.04)] space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-100">
                <div>
                  <div className="text-xs text-[#64748B] tabular-nums">
                    Week {active.weekNumber} Submission · {active.submittedAt}
                  </div>
                  <h2 className="text-lg font-semibold text-[#0B1530] mt-0.5">
                    {active.internName}
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    {active.department} · {active.batch}
                  </p>
                </div>
                <StatusText label={active.status} tone={STATUS_TONE[active.status]} />
              </div>

              {/* Missing Mandatory Alert */}
              {missingMandatoryItems.length > 0 && (
                <div className="rounded-lg bg-amber-50 border border-amber-200 p-4 text-xs">
                  <div className="font-semibold text-amber-900 flex items-center gap-1.5">
                    <AlertCircle className="w-4 h-4 text-amber-700 shrink-0" />
                    <span>
                      Missing or Unapproved Mandatory Items ({missingMandatoryItems.length})
                    </span>
                  </div>
                  <ul className="mt-2 space-y-1 text-amber-800 list-disc pl-5">
                    {missingMandatoryItems.map((msg, idx) => (
                      <li key={idx}>{msg}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Monday-Friday Checklist */}
              <div>
                <h3 className="text-xs font-semibold text-[#64748B] mb-2">
                  Monday–Friday Checklist
                </h3>
                <div className="divide-y divide-slate-100 border border-slate-200/80 rounded-lg">
                  {active.checklist.map((row) => (
                    <div
                      key={row.day}
                      className="p-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs"
                    >
                      <div>
                        <span className="font-semibold text-[#0B1530]">{row.day}: </span>
                        <span className="text-[#0B1530]">{row.taskTitle}</span>
                        {row.mandatory && (
                          <span className="ml-2 text-[11px] font-medium text-[#6D43E8]">
                            Mandatory
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <StatusText
                          label={row.completed ? 'Intern Complete' : 'Incomplete'}
                          tone={row.completed ? 'info' : 'danger'}
                        />
                        <StatusText
                          label={row.approved ? 'Approved' : 'Not Approved'}
                          tone={row.approved ? 'success' : 'warning'}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Required Links */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="rounded-lg bg-[#F5F7FC] border border-slate-200/70 p-3">
                  <div className="text-[#64748B] flex items-center gap-1.5">
                    <Github className="w-3.5 h-3.5" />
                    <span>GitHub Repository</span>
                  </div>
                  {active.githubUrl ? (
                    <a
                      href={active.githubUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-1 text-[#2563EB] hover:underline inline-flex items-center gap-1 break-all"
                    >
                      <span>{active.githubUrl}</span>
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </a>
                  ) : (
                    <p className="mt-1 text-rose-700 font-medium">Missing GitHub link</p>
                  )}
                </div>

                <div className="rounded-lg bg-[#F5F7FC] border border-slate-200/70 p-3">
                  <div className="text-[#64748B] flex items-center gap-1.5">
                    <Globe className="w-3.5 h-3.5 text-[#2563EB]" />
                    <span>Live Project Link</span>
                  </div>
                  {active.liveUrl ? (
                    <a
                      href={active.liveUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-1 text-[#2563EB] hover:underline inline-flex items-center gap-1 break-all"
                    >
                      <span>{active.liveUrl}</span>
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </a>
                  ) : (
                    <p className="mt-1 text-rose-700 font-medium">Missing Live link</p>
                  )}
                </div>

                <div className="rounded-lg bg-[#F5F7FC] border border-slate-200/70 p-3">
                  <div className="text-[#64748B] flex items-center gap-1.5">
                    <Video className="w-3.5 h-3.5 text-[#6D43E8]" />
                    <span>Friday Video Link</span>
                  </div>
                  {active.fridayVideoUrl ? (
                    <a
                      href={active.fridayVideoUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-1 text-[#2563EB] hover:underline inline-flex items-center gap-1 break-all"
                    >
                      <span>{active.fridayVideoUrl}</span>
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </a>
                  ) : (
                    <p className="mt-1 text-rose-700 font-medium">Missing Friday Video link</p>
                  )}
                </div>

                {active.linkedInRequired && (
                  <div className="rounded-lg bg-[#F5F7FC] border border-slate-200/70 p-3">
                    <div className="text-[#64748B] flex items-center gap-1.5">
                      <Linkedin className="w-3.5 h-3.5 text-[#2563EB]" />
                      <span>LinkedIn Proof (Required)</span>
                    </div>
                    {active.linkedInProofUrl ? (
                      <a
                        href={active.linkedInProofUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-1 text-[#2563EB] hover:underline inline-flex items-center gap-1 break-all"
                      >
                        <span>{active.linkedInProofUrl}</span>
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                    ) : (
                      <p className="mt-1 text-rose-700 font-medium">Missing LinkedIn proof</p>
                    )}
                  </div>
                )}
              </div>

              {/* Feedback History */}
              {active.feedbackHistory.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold text-[#64748B] mb-2">Feedback History</h3>
                  <div className="space-y-2">
                    {active.feedbackHistory.map((fb, idx) => (
                      <div key={idx} className="rounded-lg border border-slate-200/80 p-3 text-xs">
                        <div className="flex justify-between font-medium text-[#0B1530] tabular-nums">
                          <span>
                            {fb.reviewer} · {fb.status}
                          </span>
                          <span className="text-[#64748B]">{fb.date}</span>
                        </div>
                        <p className="text-[#64748B] mt-1">{fb.comment}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="pt-4 border-t border-slate-100 space-y-3">
                <label htmlFor="wsub-reason" className="block text-xs font-semibold text-[#0B1530]">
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
                  className="w-full p-2.5 text-xs rounded-lg border border-slate-200 text-[#0B1530]"
                />
                {reasonError && <p className="text-xs text-rose-700 font-medium">{reasonError}</p>}

                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleDecision('Accepted')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Accept</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDecision('Needs Revision')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-medium cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Request Revision</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDecision('Rejected')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-medium cursor-pointer"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    <span>Reject</span>
                  </button>
                </div>
              </div>
            </section>
          )}
        </div>
      ) : (
        <section className="bg-white rounded-xl border border-slate-200/90 p-10 text-center text-xs text-[#64748B]">
          No weekly submissions match this filter.
        </section>
      )}
    </div>
  );
};
