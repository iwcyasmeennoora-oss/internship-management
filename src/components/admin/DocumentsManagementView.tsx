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

      <div className="inline-flex flex-wrap max-w-full items-center p-1 bg-white rounded-lg border border-[#E8E8E5]">
        {(['All', 'Offer Letter', 'Internship Certificate'] as DocTypeFilter[]).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setTypeFilter(tab)}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              typeFilter === tab ? 'bg-[#101C36] text-white' : 'text-[#68738A] hover:text-[#17233B]'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Document Records Table */}
        <section className="xl:col-span-7 bg-white rounded-xl border border-[#E8E8E5] shadow-[0_1px_2px_rgba(16,28,54,0.03)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E8E8E5] bg-[#FAF9F6] text-xs font-semibold text-[#68738A]">
                  <th className="py-3 px-5">Intern &amp; Document</th>
                  <th className="py-3 px-4">Issue Date</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFEFE9] text-sm">
                {filtered.map((doc) => {
                  const isSelected = doc.id === activeDoc?.id;
                  const canIssue = doc.documentType !== 'Offer Letter' || doc.trialApproved;
                  return (
                    <tr
                      key={doc.id}
                      onClick={() => setSelectedId(doc.id)}
                      className={`cursor-pointer transition-colors ${
                        isSelected ? 'bg-[#3157C8]/[0.05]' : 'hover:bg-[#FAF9F6]'
                      }`}
                    >
                      <td className="py-3.5 px-5">
                        <div className="font-medium text-[#17233B]">{doc.internName}</div>
                        <div className="text-xs text-[#68738A]">
                          {doc.documentType} · {doc.department}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs tabular-nums text-[#68738A] whitespace-nowrap">
                        {doc.issueDate}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <StatusText variant="inline" label={doc.status} tone={DOC_TONE[doc.status]} />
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
                            className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors whitespace-nowrap ${
                              canIssue
                                ? 'bg-[#101C36] hover:bg-[#192A4F] text-white'
                                : 'bg-[#F5F4F0] text-[#68738A] hover:bg-[#E8E8E5]'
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
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#C44F55]/[0.08] hover:bg-[#C44F55]/[0.14] text-[#B54147] border border-[#C44F55]/25 text-xs font-medium cursor-pointer transition-colors whitespace-nowrap"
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
            <section className="bg-white rounded-xl border border-[#E8E8E5] p-5 sm:p-6 shadow-[0_1px_2px_rgba(16,28,54,0.03)] space-y-4">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#EFEFE9]">
                <span className="text-xs font-semibold text-[#68738A]">
                  Document Preview Area (Demo)
                </span>
                <StatusText label={activeDoc.status} tone={DOC_TONE[activeDoc.status]} />
              </div>

              <div className="rounded-lg border border-[#E8E8E5] bg-[#FAF9F6] p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-display font-bold tracking-[0.06em] text-sm text-[#17233B]">
                    VIRELEO
                  </span>
                  {activeDoc.documentType === 'Internship Certificate' ? (
                    <Award className="w-5 h-5 text-[#6F5CC4]" />
                  ) : (
                    <FileCheck2 className="w-5 h-5 text-[#3157C8]" />
                  )}
                </div>
                <div className="font-display text-base font-semibold text-[#17233B]">
                  {activeDoc.documentType}
                </div>
                <p className="font-support text-xs text-[#4D5870] leading-relaxed">
                  Prepared for <strong className="text-[#17233B]">{activeDoc.internName}</strong>{' '}
                  in {activeDoc.department} ({activeDoc.batch}).
                </p>
                <div className="pt-2 border-t border-[#E8E8E5] flex flex-wrap justify-between gap-2 text-[11px] font-mono tabular-nums text-[#68738A]">
                  <span>Ref: {activeDoc.verificationCode}</span>
                  <span>Date: {activeDoc.issueDate}</span>
                </div>
              </div>

              {activeDoc.documentType === 'Internship Certificate' && (
                <div className="pt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-[#68738A]">
                    Public Verification:{' '}
                    <strong className="text-[#17233B]">{activeDoc.verificationStatus}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => handleToggleVerification(activeDoc)}
                    className="px-3 py-1.5 rounded-lg border border-[#E8E8E5] bg-white hover:bg-[#FAF9F6] text-xs font-medium text-[#17233B] cursor-pointer transition-colors whitespace-nowrap"
                  >
                    Toggle Verification State
                  </button>
                </div>
              )}
            </section>
          )}

          {/* Public Certificate Verification Management */}
          <section className="bg-white rounded-xl border border-[#E8E8E5] p-5 sm:p-6 shadow-[0_1px_2px_rgba(16,28,54,0.03)] space-y-3">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#EFEFE9]">
              <div>
                <h2 className="font-display text-sm font-semibold text-[#17233B]">
                  Public Certificate Verification Management
                </h2>
                <p className="text-xs text-[#68738A]">
                  Test certificate verification code lookup (Demo)
                </p>
              </div>
              <ShieldCheck className="w-4 h-4 text-[#3157C8]" />
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-[#68738A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={verifyQuery}
                onChange={(e) => setVerifyQuery(e.target.value)}
                placeholder="Enter verification code (e.g., VRL-CERT-2026-089)"
                className="w-full h-9 pl-9 pr-3 text-xs font-mono rounded-lg border border-[#E8E8E5] bg-white text-[#17233B] placeholder:text-[#68738A] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12 transition-colors"
              />
            </div>

            {verificationMatch ? (
              <div className="rounded-lg bg-[#FAF9F6] border border-[#E8E8E5] p-3 text-xs space-y-1">
                <div className="flex flex-wrap justify-between gap-2 font-semibold text-[#17233B]">
                  <span>{verificationMatch.internName}</span>
                  <span>{verificationMatch.verificationStatus}</span>
                </div>
                <p className="text-[#68738A] font-mono tabular-nums">
                  <span className="font-sans">
                    {verificationMatch.documentType} · Status: {verificationMatch.status} · Issued{' '}
                  </span>
                  {verificationMatch.issueDate}
                </p>
              </div>
            ) : (
              <p className="text-xs text-[#68738A]">No matching verification code found.</p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
