import React, { useState } from 'react';
import { CheckCircle2, Lock, XCircle } from 'lucide-react';
import { usePortalState } from '../../context/PortalStateContext';
import { AdminTrialRecord } from '../../types/admin';
import { DemoNoticeBanner } from '../common/DemoNoticeBanner';
import { StatusText, StatusTone } from '../common/StatusText';
import { PageHeader } from '../layout/PageHeader';

interface TrialManagementViewProps {
  trials: AdminTrialRecord[];
  onDecideTrial: (
    trialId: string,
    decision: 'Approved' | 'Not Approved',
    comment: string
  ) => void;
  onNavigateDashboard: () => void;
}

const TRIAL_TONE: Record<AdminTrialRecord['evaluationStatus'], StatusTone> = {
  'Awaiting Decision': 'warning',
  Approved: 'success',
  'Not Approved': 'danger',
};

export const TrialManagementView: React.FC<TrialManagementViewProps> = ({
  trials,
  onDecideTrial,
  onNavigateDashboard,
}) => {
  const { showToast, requestConfirm } = usePortalState();
  const [selectedId, setSelectedId] = useState<string>(trials[0]?.id ?? '');
  const [comment, setComment] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const activeTrial = trials.find((t) => t.id === selectedId) ?? trials[0] ?? null;

  const handleDecision = (decision: 'Approved' | 'Not Approved') => {
    if (!activeTrial) return;
    const trimmed = comment.trim();
    if (trimmed.length < 10) {
      setErrorMsg('Please enter at least 10 characters of evaluation rationale before deciding.');
      showToast('error', 'Enter at least 10 characters of trial decision rationale.');
      return;
    }
    setErrorMsg(null);

    requestConfirm({
      title:
        decision === 'Approved'
          ? `Approve ${activeTrial.internName}'s Trial Period?`
          : `Mark ${activeTrial.internName}'s Trial Not Approved?`,
      description:
        decision === 'Approved'
          ? 'Approving unlocks Offer Letter issuance in Documents Management and updates the intern directory status to Active.'
          : 'Marking Not Approved keeps Offer Letter issuance locked in Documents Management.',
      confirmLabel: decision === 'Approved' ? 'Approve Trial' : 'Mark Not Approved',
      tone: decision === 'Approved' ? 'primary' : 'danger',
      onConfirm: () => {
        onDecideTrial(activeTrial.id, decision, trimmed);
        setComment('');
        showToast(
          decision === 'Approved' ? 'success' : 'info',
          `Trial evaluation for ${activeTrial.internName} recorded as "${decision}" (Demo).`
        );
      },
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Trial Management"
        subtitle="Evaluate interns in their trial period and manage eligibility for official offer letter issuance."
        breadcrumbRoot="VIRELEO Admin"
        breadcrumbSection="Trial Management"
        onNavigateDashboard={onNavigateDashboard}
      />

      <DemoNoticeBanner message="Trial approvals persist in local browser state and automatically unlock Offer Letter issuance in Documents Management." />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <section className="lg:col-span-7 bg-white rounded-xl border border-[#E8E8E5] shadow-[0_1px_2px_rgba(16,28,54,0.03)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E8E8E5] bg-[#FAF9F6] text-xs font-semibold text-[#68738A]">
                  <th className="py-3 px-5">Intern</th>
                  <th className="py-3 px-4">Trial Window</th>
                  <th className="py-3 px-4">Offer Eligibility</th>
                  <th className="py-3 px-5">Evaluation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFEFE9] text-sm">
                {trials.map((trial) => {
                  const isSelected = trial.id === activeTrial?.id;
                  return (
                    <tr
                      key={trial.id}
                      onClick={() => {
                        setSelectedId(trial.id);
                        setComment(trial.reviewerComments);
                        setErrorMsg(null);
                      }}
                      className={`cursor-pointer transition-colors ${
                        isSelected ? 'bg-[#3157C8]/[0.05]' : 'hover:bg-[#FAF9F6]'
                      }`}
                    >
                      <td className="py-3.5 px-5">
                        <div className="font-medium text-[#17233B]">{trial.internName}</div>
                        <div className="text-xs text-[#68738A]">
                          {trial.department} · <span className="font-mono">{trial.batch}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs tabular-nums text-[#68738A] whitespace-nowrap">
                        {trial.trialStartDate} → {trial.trialEndDate}
                      </td>
                      <td className="py-3.5 px-4 text-xs whitespace-nowrap">
                        {trial.evaluationStatus === 'Approved' ? (
                          <span className="text-[#168568] font-medium">
                            Eligible for Offer Letter
                          </span>
                        ) : (
                          <span className="text-[#68738A] inline-flex items-center gap-1">
                            <Lock className="w-3 h-3" aria-hidden="true" />
                            <span>Locked (Requires Approval)</span>
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-5 whitespace-nowrap">
                        <StatusText
                          variant="inline"
                          label={trial.evaluationStatus}
                          tone={TRIAL_TONE[trial.evaluationStatus]}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {activeTrial && (
          <section className="lg:col-span-5 bg-white rounded-xl border border-[#E8E8E5] p-5 sm:p-6 shadow-[0_1px_2px_rgba(16,28,54,0.03)] space-y-5">
            <div className="flex items-start justify-between gap-2 pb-4 border-b border-[#EFEFE9]">
              <div>
                <h2 className="font-display text-base font-semibold text-[#17233B]">
                  {activeTrial.internName}
                </h2>
                <p className="text-xs text-[#68738A] mt-0.5">
                  Supervisor: {activeTrial.supervisor} · {activeTrial.department}
                </p>
              </div>
              <StatusText
                label={activeTrial.evaluationStatus}
                tone={TRIAL_TONE[activeTrial.evaluationStatus]}
              />
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <dt className="text-[#68738A]">Trial Start</dt>
                <dd className="mt-1 font-mono font-medium text-[#17233B] tabular-nums">
                  {activeTrial.trialStartDate}
                </dd>
              </div>
              <div>
                <dt className="text-[#68738A]">Trial End</dt>
                <dd className="mt-1 font-mono font-medium text-[#17233B] tabular-nums">
                  {activeTrial.trialEndDate}
                </dd>
              </div>
              <div>
                <dt className="text-[#68738A]">Attendance</dt>
                <dd className="mt-1 font-mono font-semibold text-[#17233B] tabular-nums">
                  {activeTrial.attendanceRate.toFixed(1)}%
                </dd>
              </div>
              <div>
                <dt className="text-[#68738A]">Trial Deliverables</dt>
                <dd className="mt-1 font-medium text-[#17233B] tabular-nums">
                  {activeTrial.tasksCompleted}
                </dd>
              </div>
            </dl>

            <div className="rounded-lg bg-[#FAF9F6] border border-[#E8E8E5] p-3.5 text-xs">
              <div className="font-semibold text-[#17233B]">Offer Letter Rule</div>
              <p className="font-support mt-1 text-[#4D5870]">
                {activeTrial.evaluationStatus === 'Approved'
                  ? 'Admin approved this trial. Offer Letter issuance is unlocked in Documents Management.'
                  : 'An offer letter can only be issued after Admin approval of this trial evaluation.'}
              </p>
            </div>

            <div className="rounded-lg border border-[#E8E8E5] p-3.5 text-xs">
              <div className="font-semibold text-[#68738A]">Current Reviewer Comments</div>
              <p className="font-support mt-1 text-[#17233B] leading-relaxed">{activeTrial.reviewerComments}</p>
            </div>

            <div className="pt-3 border-t border-[#EFEFE9] space-y-3">
              <label htmlFor="trial-comment" className="block text-xs font-semibold text-[#17233B]">
                Admin Decision Comment (Min 10 characters) *
              </label>
              <textarea
                id="trial-comment"
                rows={2}
                value={comment}
                onChange={(e) => {
                  setComment(e.target.value);
                  setErrorMsg(null);
                }}
                placeholder="Record evaluation rationale..."
                className="w-full p-2.5 text-xs rounded-lg border border-[#E8E8E5] bg-white text-[#17233B] placeholder:text-[#68738A] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12 transition-colors"
              />
              {errorMsg && <p className="text-xs text-[#B54147] font-medium">{errorMsg}</p>}

              <div className="flex flex-col sm:flex-row flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => handleDecision('Approved')}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-4 rounded-lg bg-[#168568] hover:bg-[#126E55] text-white text-xs font-medium cursor-pointer transition-colors whitespace-nowrap"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Approve Trial</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDecision('Not Approved')}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-4 rounded-lg bg-[#C44F55] hover:bg-[#AA3E44] text-white text-xs font-medium cursor-pointer transition-colors whitespace-nowrap"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  <span>Not Approved</span>
                </button>
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
