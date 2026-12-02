import React, { useMemo, useState } from 'react';
import { Check, ExternalLink, Github, Globe, RotateCcw, XCircle } from 'lucide-react';
import { usePortalState } from '../../context/PortalStateContext';
import { AdminDailyReportReviewItem } from '../../types/admin';
import { DemoNoticeBanner } from '../common/DemoNoticeBanner';
import { StatusText, StatusTone } from '../common/StatusText';
import { PageHeader } from '../layout/PageHeader';

interface DailyReportReviewsViewProps {
  reports: AdminDailyReportReviewItem[];
  onUpdateReport: (updated: AdminDailyReportReviewItem) => void;
  onNavigateDashboard: () => void;
}

type ReviewFilter = 'All' | AdminDailyReportReviewItem['status'];

const STATUS_TONE: Record<AdminDailyReportReviewItem['status'], StatusTone> = {
  'Pending Review': 'warning',
  Accepted: 'success',
  'Needs Revision': 'info',
  Rejected: 'danger',
};

export const DailyReportReviewsView: React.FC<DailyReportReviewsViewProps> = ({
  reports,
  onUpdateReport,
  onNavigateDashboard,
}) => {
  const { showToast, requestConfirm } = usePortalState();
  const [filter, setFilter] = useState<ReviewFilter>('Pending Review');
  const [selectedId, setSelectedId] = useState<string>(reports[0]?.id ?? '');
  const [feedbackInput, setFeedbackInput] = useState('');
  const [reasonError, setReasonError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    if (filter === 'All') return reports;
    return reports.filter((r) => r.status === filter);
  }, [reports, filter]);

  const activeReport = filtered.find((r) => r.id === selectedId) ?? filtered[0] ?? null;

  const applyDecision = (
    report: AdminDailyReportReviewItem,
    nextStatus: 'Accepted' | 'Needs Revision' | 'Rejected',
    trimmedReason: string
  ) => {
    onUpdateReport({
      ...report,
      status: nextStatus,
      reviewerFeedback:
        trimmedReason ||
        (nextStatus === 'Accepted'
          ? 'Report accepted by Admin reviewer.'
          : report.reviewerFeedback),
    });
    setFeedbackInput('');
    showToast(
      nextStatus === 'Accepted' ? 'success' : 'info',
      `Daily report for ${report.internName} marked "${nextStatus}" (Demo).`
    );
  };

  const handleAction = (nextStatus: 'Accepted' | 'Needs Revision' | 'Rejected') => {
    if (!activeReport) return;
    const trimmed = feedbackInput.trim();
    if ((nextStatus === 'Needs Revision' || nextStatus === 'Rejected') && trimmed.length < 10) {
      setReasonError(
        `A written reviewer reason (min 10 characters) is required before marking a report "${nextStatus}".`
      );
      showToast('error', 'Provide at least 10 characters of written review feedback.');
      return;
    }
    setReasonError(null);

    if (nextStatus === 'Rejected') {
      requestConfirm({
        title: `Reject ${activeReport.internName}'s Daily Report?`,
        description: `This marks "${activeReport.assignedTask}" as Rejected and notifies the Intern Portal.`,
        confirmLabel: 'Reject Report',
        tone: 'danger',
        onConfirm: () => applyDecision(activeReport, 'Rejected', trimmed),
      });
      return;
    }

    applyDecision(activeReport, nextStatus, trimmed);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Daily Report Reviews"
        subtitle="Inspect submitted intern daily reports, evidence links, previous versions, and record review decisions."
        breadcrumbRoot="VIRELEO Admin"
        breadcrumbSection="Daily Report Reviews"
        onNavigateDashboard={onNavigateDashboard}
      />

      <DemoNoticeBanner message="Decisions recorded here synchronize back to the Intern Daily Reports & Notifications views. Request Revision and Reject require at least 10 characters of feedback." />

      <div className="inline-flex flex-wrap max-w-full items-center p-1 bg-white rounded-lg border border-[#E8E8E5]">
        {(['Pending Review', 'Needs Revision', 'Accepted', 'Rejected', 'All'] as ReviewFilter[]).map(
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
          {/* Queue List */}
          <div className="lg:col-span-5 bg-white rounded-xl border border-[#E8E8E5] shadow-[0_1px_2px_rgba(16,28,54,0.03)] divide-y divide-[#EFEFE9] overflow-hidden">
            {filtered.map((item) => {
              const isSelected = item.id === activeReport?.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(item.id);
                    setFeedbackInput(item.reviewerFeedback || '');
                    setReasonError(null);
                  }}
                  className={`w-full p-4 sm:p-5 text-left transition-colors cursor-pointer ${
                    isSelected ? 'bg-[#3157C8]/[0.05]' : 'hover:bg-[#FAF9F6]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-[#68738A] font-mono tabular-nums">
                    <span className="font-sans">
                      {item.internName} · <span className="font-mono">{item.reportDate}</span>
                    </span>
                    <StatusText variant="inline" label={item.status} tone={STATUS_TONE[item.status]} />
                  </div>
                  <h2 className="font-display text-sm font-semibold text-[#17233B] mt-1.5">
                    {item.assignedTask}
                  </h2>
                  <p className="font-support text-xs text-[#68738A] mt-1 line-clamp-2">
                    {item.workCompleted}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Detail & Review Actions */}
          {activeReport && (
            <section className="lg:col-span-7 bg-white rounded-xl border border-[#E8E8E5] p-5 sm:p-6 shadow-[0_1px_2px_rgba(16,28,54,0.03)] space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#EFEFE9]">
                <div>
                  <div className="text-xs text-[#68738A] tabular-nums">
                    {activeReport.internName} · {activeReport.department} ({activeReport.batch}) ·{' '}
                    <span className="font-mono">{activeReport.reportDate}</span>
                  </div>
                  <h2 className="font-display text-base font-semibold text-[#17233B] mt-1">
                    {activeReport.assignedTask}
                  </h2>
                </div>
                <StatusText label={activeReport.status} tone={STATUS_TONE[activeReport.status]} />
              </div>

              <div className="space-y-4 text-xs">
                <div>
                  <h3 className="font-semibold text-[#68738A]">Work Completed</h3>
                  <p className="font-support mt-1 text-sm text-[#4D5870] leading-relaxed">
                    {activeReport.workCompleted}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <h3 className="font-semibold text-[#68738A]">Skills Learned</h3>
                    <p className="font-support mt-1 text-[#17233B]">
                      {activeReport.skillsLearned.join(' · ') || 'None listed'}
                    </p>
                  </div>
                  <div>
                    <h3 className="font-semibold text-[#68738A]">Blockers</h3>
                    <p className="font-support mt-1 text-[#17233B]">{activeReport.blockers}</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <div className="rounded-lg bg-[#FAF9F6] border border-[#E8E8E5] p-3">
                    <span className="text-[11px] font-medium text-[#68738A] flex items-center gap-1.5">
                      <Github className="w-3.5 h-3.5 text-[#17233B]" />
                      GitHub Link
                    </span>
                    {activeReport.githubUrl ? (
                      <a
                        href={activeReport.githubUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-1 text-[#3157C8] hover:text-[#2646A8] hover:underline inline-flex items-center gap-1 break-all"
                      >
                        <span>{activeReport.githubUrl}</span>
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                    ) : (
                      <p className="mt-1 text-[#68738A]">Not provided</p>
                    )}
                  </div>

                  <div className="rounded-lg bg-[#FAF9F6] border border-[#E8E8E5] p-3">
                    <span className="text-[11px] font-medium text-[#68738A] flex items-center gap-1.5">
                      <Globe className="w-3.5 h-3.5 text-[#3157C8]" />
                      Live Preview URL
                    </span>
                    {activeReport.liveUrl ? (
                      <a
                        href={activeReport.liveUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-1 text-[#3157C8] hover:text-[#2646A8] hover:underline inline-flex items-center gap-1 break-all"
                      >
                        <span>{activeReport.liveUrl}</span>
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                    ) : (
                      <p className="mt-1 text-[#A87224] font-medium">Missing Live URL</p>
                    )}
                  </div>
                </div>

                {/* Evidence Preview Area */}
                <div className="rounded-lg border border-[#E8E8E5] p-3.5 bg-[#FAF9F6]">
                  <h3 className="font-semibold text-[#17233B]">Evidence Preview</h3>
                  <p className="font-support mt-1 text-[#4D5870]">{activeReport.evidenceSummary}</p>
                </div>

                {/* Previous Versions */}
                {activeReport.previousVersions.length > 0 && (
                  <div>
                    <h3 className="font-semibold text-[#68738A] mb-2">Previous Versions</h3>
                    <div className="space-y-1.5">
                      {activeReport.previousVersions.map((ver) => (
                        <div
                          key={ver.version}
                          className="rounded-lg border border-[#E8E8E5] px-3 py-2 flex justify-between gap-2"
                        >
                          <span className="font-mono font-semibold text-[#17233B]">
                            {ver.version}
                          </span>
                          <span className="font-support text-[#4D5870] flex-1">{ver.note}</span>
                          <span className="font-mono text-[#68738A] tabular-nums">{ver.date}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Reviewer Decision Area */}
              <div className="pt-4 border-t border-[#EFEFE9] space-y-3">
                <label
                  htmlFor="admin-rep-feedback"
                  className="block text-xs font-semibold text-[#17233B]"
                >
                  Reviewer Feedback / Written Reason (Min 10 chars for Request Revision &amp; Reject)
                </label>
                <textarea
                  id="admin-rep-feedback"
                  rows={2}
                  value={feedbackInput}
                  onChange={(e) => {
                    setFeedbackInput(e.target.value);
                    setReasonError(null);
                  }}
                  placeholder="Enter mentor review notes or required revision details..."
                  className="w-full p-3 text-xs rounded-lg border border-[#E8E8E5] bg-white text-[#17233B] placeholder:text-[#68738A] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12 transition-colors"
                />
                {reasonError && (
                  <p className="text-xs text-[#B54147] font-medium">{reasonError}</p>
                )}

                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleAction('Accepted')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#168568] hover:bg-[#126E55] text-white text-xs font-medium cursor-pointer transition-colors whitespace-nowrap"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Accept</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAction('Needs Revision')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#C58A36] hover:bg-[#B07829] text-white text-xs font-medium cursor-pointer transition-colors whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Request Revision</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAction('Rejected')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#C44F55] hover:bg-[#AA3E44] text-white text-xs font-medium cursor-pointer transition-colors whitespace-nowrap"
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
        <section className="bg-white rounded-xl border border-[#E8E8E5] p-10 text-center shadow-[0_1px_2px_rgba(16,28,54,0.03)]">
          <p className="font-display text-sm font-semibold text-[#17233B]">No reports in &ldquo;{filter}&rdquo;</p>
          <p className="font-support text-xs text-[#68738A] mt-1">
            Choose another review queue filter to view processed reports.
          </p>
        </section>
      )}
    </div>
  );
};
