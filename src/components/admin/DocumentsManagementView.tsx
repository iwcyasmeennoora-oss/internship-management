import React, { useMemo, useState } from 'react';
import { Award, CheckCircle2, FileCheck2, Lock, Search, ShieldCheck, XCircle } from 'lucide-react';
import { usePortalState } from '../../context/PortalStateContext';
import { AdminDocumentRecord } from '../../types/admin';
import { DemoNoticeBanner } from '../common/DemoNoticeBanner';
import { StatusText, StatusTone } from '../common/StatusText';
import { PageHeader } from '../layout/PageHeader';

interface DocumentsManagementViewProps {
  documents: AdminDocumentRecord[];
  onUpdateDocument: (updated: AdminDocumentRecord) => void;
  onNavigateDashboard: () => void;
}

type DocTypeFilter = 'All' | 'Offer Letter' | 'Internship Certificate';

const DOC_TONE: Record<AdminDocumentRecord['status'], StatusTone> = {
  Issued: 'success',
  'Pending Issue': 'warning',
  Revoked: 'danger',
};

export const DocumentsManagementView: React.FC<DocumentsManagementViewProps> = ({
  documents,
  onUpdateDocument,
  onNavigateDashboard,
}) => {
  const { showToast, requestConfirm } = usePortalState();
  const [typeFilter, setTypeFilter] = useState<DocTypeFilter>('All');
  const [selectedId, setSelectedId] = useState<string>(documents[0]?.id ?? '');
  const [verifyQuery, setVerifyQuery] = useState('VRL-CERT-2026-089');

  const filtered = useMemo(() => {
    if (typeFilter === 'All') return documents;
    return documents.filter((d) => d.documentType === typeFilter);
  }, [documents, typeFilter]);

  const activeDoc = filtered.find((d) => d.id === selectedId) ?? filtered[0] ?? null;

  const verificationMatch = useMemo(() => {
    const q = verifyQuery.trim().toUpperCase();
    if (!q) return null;
    return documents.find((d) => d.verificationCode.toUpperCase() === q) ?? null;
  }, [documents, verifyQuery]);

  const handleIssue = (doc: AdminDocumentRecord) => {
    if (doc.documentType === 'Offer Letter' && !doc.trialApproved) {
      showToast(
        'error',
        `Cannot issue Offer Letter for ${doc.internName}: approve their Trial evaluation first.`
      );
      return;
    }
    onUpdateDocument({
      ...doc,
      status: 'Issued',
      issueDate: '2026-12-01',
      verificationCode:
        doc.verificationCode === 'Pending Trial Approval'
          ? `VRL-OFR-2026-${doc.internId.slice(-3)}`
          : doc.verificationCode,
      verificationStatus:
        doc.documentType === 'Internship Certificate' ? 'Active' : 'Not Applicable',
    });
    showToast('success', `Issued ${doc.documentType} for ${doc.internName} (Demo).`);
  };

  const handleRevoke = (doc: AdminDocumentRecord) => {
    requestConfirm({
      title: `Revoke ${doc.documentType} for ${doc.internName}?`,
      description:
        'Revoking suspends public verification (for certificates) and updates the Intern Portal Documents status immediately.',
      confirmLabel: 'Revoke Document',
      tone: 'danger',
      onConfirm: () => {
        onUpdateDocument({
          ...doc,
          status: 'Revoked',
          verificationStatus:
            doc.documentType === 'Internship Certificate' ? 'Suspended' : 'Not Applicable',
        });
        showToast('info', `Revoked ${doc.documentType} for ${doc.internName} (Demo).`);
      },
    });
  };

  const handleToggleVerification = (doc: AdminDocumentRecord) => {
    if (doc.documentType !== 'Internship Certificate') return;
    const nextVerification = doc.verificationStatus === 'Active' ? 'Suspended' : 'Active';
    onUpdateDocument({
      ...doc,
      verificationStatus: nextVerification,
    });
    showToast(
      'info',
      `Public certificate verification for ${doc.internName} set to ${nextVerification} (Demo).`
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Documents Management"
        subtitle="Manage offer letters, internship certificates, issuance/revocation actions, previews, and certificate verification."
        breadcrumbRoot="VIRELEO Admin"
        breadcrumbSection="Documents Management"
        onNavigateDashboard={onNavigateDashboard}
      />

      <DemoNoticeBanner message="Issue, revoke, and verification actions update local state and synchronize with the Intern Documents view. Offer letters remain locked until Trial approval." />

      <div className="inline-flex items-center p-1 bg-white rounded-lg border border-slate-200">
        {(['All', 'Offer Letter', 'Internship Certificate'] as DocTypeFilter[]).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setTypeFilter(tab)}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              typeFilter === tab ? 'bg-[#0B1530] text-white' : 'text-[#64748B] hover:text-[#0B1530]'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Document Records Table */}
        <section className="xl:col-span-7 bg-white rounded-xl border border-slate-200/90 shadow-[0_1px_2px_rgba(11,21,48,0.04)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-[#F5F7FC]/70 text-xs font-semibold text-[#64748B]">
                  <th className="py-3 px-5">Intern &amp; Document</th>
                  <th className="py-3 px-4">Issue Date</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((doc) => {
                  const isSelected = doc.id === activeDoc?.id;
                  const canIssue = doc.documentType !== 'Offer Letter' || doc.trialApproved;
                  return (
                    <tr
                      key={doc.id}
                      onClick={() => setSelectedId(doc.id)}
                      className={`cursor-pointer transition-colors ${
                        isSelected ? 'bg-[#6D43E8]/[0.05]' : 'hover:bg-[#F5F7FC]/60'
                      }`}
                    >
                      <td className="py-3.5 px-5">
                        <div className="font-medium text-[#0B1530]">{doc.internName}</div>
                        <div className="text-xs text-[#64748B]">
                          {doc.documentType} · {doc.department}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs tabular-nums text-[#64748B] whitespace-nowrap">
                        {doc.issueDate}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <StatusText label={doc.status} tone={DOC_TONE[doc.status]} />
                      </td>
                      <td
                        className="py-3.5 px-5 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {doc.status !== 'Issued' ? (
                          <button
                            type="button"
                            onClick={() => handleIssue(doc)}
                            title={
                              canIssue
                                ? 'Issue Document (Demo)'
                                : 'Requires Trial Approval first'
                            }
                            className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                              canIssue
                                ? 'bg-[#2563EB] hover:bg-[#1d4ed8] text-white'
                                : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                            }`}
                          >
                            {canIssue ? (
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            ) : (
                              <Lock className="w-3.5 h-3.5" />
                            )}
                            <span>{canIssue ? 'Issue' : 'Trial Locked'}</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleRevoke(doc)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 text-xs font-medium cursor-pointer"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Revoke</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Document Preview & Public Verification */}
        <div className="xl:col-span-5 space-y-5">
          {activeDoc && (
            <section className="bg-white rounded-xl border border-slate-200/90 p-5 sm:p-6 shadow-[0_1px_2px_rgba(11,21,48,0.04)] space-y-4">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
                <span className="text-xs font-semibold text-[#64748B]">
                  Document Preview Area (Demo)
                </span>
                <StatusText label={activeDoc.status} tone={DOC_TONE[activeDoc.status]} />
              </div>

              <div className="rounded-lg border border-slate-200 bg-[#F5F7FC] p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-[var(--font-display)] font-bold tracking-[0.06em] text-sm text-[#0B1530]">
                    VIRELEO
                  </span>
                  {activeDoc.documentType === 'Internship Certificate' ? (
                    <Award className="w-5 h-5 text-[#6D43E8]" />
                  ) : (
                    <FileCheck2 className="w-5 h-5 text-[#2563EB]" />
                  )}
                </div>
                <div className="text-base font-semibold text-[#0B1530]">
                  {activeDoc.documentType}
                </div>
                <p className="text-xs text-[#64748B] leading-relaxed">
                  Prepared for <strong className="text-[#0B1530]">{activeDoc.internName}</strong>{' '}
                  in {activeDoc.department} ({activeDoc.batch}).
                </p>
                <div className="pt-2 border-t border-slate-200/70 flex justify-between text-[11px] font-mono tabular-nums text-[#64748B]">
                  <span>Ref: {activeDoc.verificationCode}</span>
                  <span>Date: {activeDoc.issueDate}</span>
                </div>
              </div>

              {activeDoc.documentType === 'Internship Certificate' && (
                <div className="pt-2 flex items-center justify-between text-xs">
                  <span className="text-[#64748B]">
                    Public Verification:{' '}
                    <strong className="text-[#0B1530]">{activeDoc.verificationStatus}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => handleToggleVerification(activeDoc)}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-[#F5F7FC] text-xs font-medium text-[#0B1530] cursor-pointer"
                  >
                    Toggle Verification State
                  </button>
                </div>
              )}
            </section>
          )}

          {/* Public Certificate Verification Management */}
          <section className="bg-white rounded-xl border border-slate-200/90 p-5 sm:p-6 shadow-[0_1px_2px_rgba(11,21,48,0.04)] space-y-3">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div>
                <h2 className="text-sm font-semibold text-[#0B1530]">
                  Public Certificate Verification Management
                </h2>
                <p className="text-xs text-[#64748B]">
                  Test certificate verification code lookup (Demo)
                </p>
              </div>
              <ShieldCheck className="w-4 h-4 text-[#2563EB]" />
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={verifyQuery}
                onChange={(e) => setVerifyQuery(e.target.value)}
                placeholder="Enter verification code (e.g., VRL-CERT-2026-089)"
                className="w-full h-9 pl-9 pr-3 text-xs font-mono rounded-lg border border-slate-200 text-[#0B1530]"
              />
            </div>

            {verificationMatch ? (
              <div className="rounded-lg bg-[#F5F7FC] border border-slate-200/70 p-3 text-xs space-y-1">
                <div className="flex justify-between font-semibold text-[#0B1530]">
                  <span>{verificationMatch.internName}</span>
                  <span>{verificationMatch.verificationStatus}</span>
                </div>
                <p className="text-[#64748B]">
                  {verificationMatch.documentType} · Status: {verificationMatch.status} · Issued{' '}
                  {verificationMatch.issueDate}
                </p>
              </div>
            ) : (
              <p className="text-xs text-[#64748B]">No matching verification code found.</p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
