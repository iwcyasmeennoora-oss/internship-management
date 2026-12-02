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
        <section className="lg:col-span-7 bg-white rounded-xl border border-slate-200/90 shadow-[0_1px_2px_rgba(11,21,48,0.04)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-[#F5F7FC]/70 text-xs font-semibold text-[#64748B]">
                  <th className="py-3 px-5">Intern</th>
                  <th className="py-3 px-4">Trial Window</th>
                  <th className="py-3 px-4">Offer Eligibility</th>
                  <th className="py-3 px-5">Evaluation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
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
                        isSelected ? 'bg-[#6D43E8]/[0.05]' : 'hover:bg-[#F5F7FC]/60'
                      }`}
                    >
                      <td className="py-3.5 px-5">
                        <div className="font-medium text-[#0B1530]">{trial.internName}</div>
                        <div className="text-xs text-[#64748B]">
                          {trial.department} · {trial.batch}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs tabular-nums text-[#64748B] whitespace-nowrap">
                        {trial.trialStartDate} → {trial.trialEndDate}
                      </td>
                      <td className="py-3.5 px-4 text-xs whitespace-nowrap">
                        {trial.evaluationStatus === 'Approved' ? (
                          <span className="text-emerald-700 font-medium">
                            Eligible for Offer Letter
                          </span>
                        ) : (
                          <span className="text-[#64748B] inline-flex items-center gap-1">
                            <Lock className="w-3 h-3" aria-hidden="true" />
                            <span>Locked (Requires Approval)</span>
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-5 whitespace-nowrap">
                        <StatusText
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
          <section className="lg:col-span-5 bg-white rounded-xl border border-slate-200/90 p-5 sm:p-6 shadow-[0_1px_2px_rgba(11,21,48,0.04)] space-y-5">
            <div className="flex items-start justify-between gap-2 pb-4 border-b border-slate-100">
              <div>
                <h2 className="text-base font-semibold text-[#0B1530]">{activeTrial.internName}</h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Supervisor: {activeTrial.supervisor} · {activeTrial.department}
                </p>
              </div>
              <StatusText
                label={activeTrial.evaluationStatus}
                tone={TRIAL_TONE[activeTrial.evaluationStatus]}
              />
            </div>

            <dl className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <dt className="text-[#64748B]">Trial Start</dt>
                <dd className="mt-1 font-mono font-medium text-[#0B1530] tabular-nums">
                  {activeTrial.trialStartDate}
                </dd>
              </div>
              <div>
                <dt className="text-[#64748B]">Trial End</dt>
                <dd className="mt-1 font-mono font-medium text-[#0B1530] tabular-nums">
                  {activeTrial.trialEndDate}
                </dd>
              </div>
              <div>
                <dt className="text-[#64748B]">Attendance</dt>
                <dd className="mt-1 font-mono font-semibold text-[#0B1530] tabular-nums">
                  {activeTrial.attendanceRate.toFixed(1)}%
                </dd>
              </div>
              <div>
                <dt className="text-[#64748B]">Trial Deliverables</dt>
                <dd className="mt-1 font-medium text-[#0B1530] tabular-nums">
                  {activeTrial.tasksCompleted}
                </dd>
              </div>
            </dl>

            <div className="rounded-lg bg-[#F5F7FC] border border-slate-200/70 p-3.5 text-xs">
              <div className="font-semibold text-[#0B1530]">Offer Letter Rule</div>
              <p className="mt-1 text-[#64748B]">
                {activeTrial.evaluationStatus === 'Approved'
                  ? 'Admin approved this trial. Offer Letter issuance is unlocked in Documents Management.'
                  : 'An offer letter can only be issued after Admin approval of this trial evaluation.'}
              </p>
            </div>

            <div className="rounded-lg border border-slate-200/80 p-3.5 text-xs">
              <div className="font-semibold text-[#64748B]">Current Reviewer Comments</div>
              <p className="mt-1 text-[#0B1530] leading-relaxed">{activeTrial.reviewerComments}</p>
            </div>

            <div className="pt-3 border-t border-slate-100 space-y-3">
              <label htmlFor="trial-comment" className="block text-xs font-semibold text-[#0B1530]">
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
                className="w-full p-2.5 text-xs rounded-lg border border-slate-200 text-[#0B1530]"
              />
              {errorMsg && <p className="text-xs text-rose-700 font-medium">{errorMsg}</p>}

              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => handleDecision('Approved')}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Approve Trial</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDecision('Not Approved')}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-4 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-medium cursor-pointer"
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
