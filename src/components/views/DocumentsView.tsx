import React, { useEffect, useMemo, useState } from 'react';
import { Award, CheckCircle2, Download, Eye, FileText, Lock, X } from 'lucide-react';
import { usePortalState } from '../../context/PortalStateContext';
import { PortalDocumentItem } from '../../types/portal';
import { DemoNoticeBanner } from '../common/DemoNoticeBanner';
import { StatusText, StatusTone } from '../common/StatusText';
import { PageHeader } from '../layout/PageHeader';

interface DocumentsViewProps {
  onNavigateDashboard: () => void;
}

type DocCategoryFilter = 'All' | PortalDocumentItem['category'];

const ACK_TONE: Record<PortalDocumentItem['acknowledgement'], StatusTone> = {
  Acknowledged: 'success',
  'Reference Only': 'neutral',
  'Action Required': 'warning',
  'Pending Completion': 'neutral',
};

function getIssuanceTone(status: PortalDocumentItem['issuanceStatus']): StatusTone {
  if (status === 'Issued') return 'success';
  if (status === 'Revoked') return 'danger';
  return 'warning';
}

export const DocumentsView: React.FC<DocumentsViewProps> = ({ onNavigateDashboard }) => {
  const {
    internProfile,
    isAccountDeactivated,
    internDocuments,
    acknowledgeInternDocument,
    showToast,
  } = usePortalState();
  const [category, setCategory] = useState<DocCategoryFilter>('All');
  const [previewDocId, setPreviewDocId] = useState<string | null>(null);

  const previewDoc = useMemo(
    () => internDocuments.find((d) => d.id === previewDocId) ?? null,
    [internDocuments, previewDocId]
  );

  useEffect(() => {
    if (!previewDocId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPreviewDocId(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [previewDocId]);

  const offerLetterDoc = internDocuments.find((d) => d.id === 'doc-offer');
  const certificateDoc = internDocuments.find((d) => d.id === 'doc-cert');

  const filteredDocs = useMemo(() => {
    if (category === 'All') return internDocuments;
    return internDocuments.filter((doc) => doc.category === category);
  }, [internDocuments, category]);

  const handleDemoDownload = (doc: PortalDocumentItem) => {
    if (doc.issuanceStatus !== 'Issued') {
      showToast('error', `"${doc.title}" is not yet issued and cannot be downloaded.`);
      return;
    }

    const previewContent = [
      'VIRELEO — INTERNSHIP MANAGEMENT PORTAL (PHASE 4 DEMO DOCUMENT PREVIEW)',
      `Title: ${doc.title}`,
      `Category: ${doc.category}`,
      `Status: ${doc.issuanceStatus} (${doc.acknowledgement})`,
      `Updated: ${doc.updatedAt}`,
      '',
      'Summary:',
      doc.summary,
      '',
      'Availability Note:',
      doc.availabilityNote,
      '',
      'Note: This downloaded text summary is a frontend demonstration placeholder.',
    ].join('\n');

    const blob = new Blob([previewContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${doc.id}-demo-preview.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    showToast('success', `Downloaded demo preview for "${doc.title}".`);
  };

  const handleAcknowledge = (doc: PortalDocumentItem) => {
    if (isAccountDeactivated) {
      showToast('error', 'Account is deactivated. Document acknowledgement is disabled.');
      return;
    }
    acknowledgeInternDocument(doc.id);
    showToast('success', `Marked "${doc.title}" as acknowledged (Demo).`);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Documents"
        subtitle="Offer letter status, internship certificate eligibility, in-app previews, and issued program documents."
        breadcrumbSection="Documents"
        onNavigateDashboard={onNavigateDashboard}
      />

      <DemoNoticeBanner message="Document previews and downloads run locally in the browser. Status updates from Admin Documents Management synchronize here automatically." />

      {/* Highlighted Status Cards: Offer Letter & Internship Certificate */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="bg-white rounded-xl border border-[#E8E8E5] p-5 sm:p-6 shadow-[0_1px_2px_rgba(16,28,54,0.03)] flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="text-[11px] font-semibold tracking-[0.02em] text-[#68738A]">
                Offer Letter Status
              </span>
              <h2 className="font-display text-base font-semibold text-[#17233B] tracking-[-0.015em] mt-1">
                {offerLetterDoc?.title ?? 'Official Internship Offer Letter'}
              </h2>
            </div>
            <StatusText
              label={offerLetterDoc?.issuanceStatus ?? 'Not Yet Issued'}
              tone={getIssuanceTone(offerLetterDoc?.issuanceStatus ?? 'Not Yet Issued')}
            />
          </div>
          <p className="font-support text-xs text-[#4D5870] leading-relaxed">
            {offerLetterDoc?.availabilityNote}
          </p>
          <div className="pt-3.5 border-t border-[#EFEFE9] flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-mono text-[#68738A] tabular-nums">
              {offerLetterDoc?.fileType} · {offerLetterDoc?.fileSize}
              {offerLetterDoc?.verificationCode ? ` · ${offerLetterDoc.verificationCode}` : ''}
            </span>
            {offerLetterDoc && offerLetterDoc.issuanceStatus === 'Issued' ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewDocId(offerLetterDoc.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#E8E8E5] bg-white hover:bg-[#FAF9F6] text-[#17233B] text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Eye className="w-3.5 h-3.5 text-[#3157C8]" aria-hidden="true" />
                  <span>Preview</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDemoDownload(offerLetterDoc)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#3157C8] hover:bg-[#2646A8] text-white text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Download Demo</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#F5F4F0] border border-[#E8E8E5] text-[#68738A] text-xs font-medium cursor-not-allowed whitespace-nowrap"
              >
                <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{offerLetterDoc?.issuanceStatus ?? 'Not Yet Issued'}</span>
              </button>
            )}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-[#E8E8E5] p-5 sm:p-6 shadow-[0_1px_2px_rgba(16,28,54,0.03)] flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="text-[11px] font-semibold tracking-[0.02em] text-[#68738A]">
                Internship Certificate Status
              </span>
              <h2 className="font-display text-base font-semibold text-[#17233B] tracking-[-0.015em] mt-1">
                {certificateDoc?.title ?? 'Internship Completion Certificate'}
              </h2>
            </div>
            <StatusText
              label={certificateDoc?.issuanceStatus ?? 'Pending Issue'}
              tone={getIssuanceTone(certificateDoc?.issuanceStatus ?? 'Pending Issue')}
            />
          </div>
          <p className="font-support text-xs text-[#4D5870] leading-relaxed">
            {certificateDoc?.availabilityNote}
          </p>
          <div className="pt-3.5 border-t border-[#EFEFE9] flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-[#68738A] inline-flex items-center gap-1.5 tabular-nums">
              <Award className="w-3.5 h-3.5 text-[#8B78D8]" aria-hidden="true" />
              <span>
                Week {String(internProfile.currentWeek).padStart(2, '0')} / {internProfile.totalWeeks} completed
              </span>
            </span>
            {certificateDoc && certificateDoc.issuanceStatus === 'Issued' ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewDocId(certificateDoc.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#E8E8E5] bg-white hover:bg-[#FAF9F6] text-[#17233B] text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Eye className="w-3.5 h-3.5 text-[#3157C8]" aria-hidden="true" />
                  <span>Preview</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDemoDownload(certificateDoc)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#3157C8] hover:bg-[#2646A8] text-white text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Download Demo</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#F5F4F0] border border-[#E8E8E5] text-[#68738A] text-xs font-medium cursor-not-allowed whitespace-nowrap"
              >
                <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{certificateDoc?.issuanceStatus ?? 'Pending Issue'}</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap items-center p-1 bg-white rounded-lg border border-[#E8E8E5]">
          {(
            [
              'All',
              'Offer & Status',
              'Onboarding',
              'Evaluation',
              'Template',
              'Policy',
              'Certificate',
            ] as DocCategoryFilter[]
          ).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setCategory(tab)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                category === tab
                  ? 'bg-[#101C36] text-white'
                  : 'text-[#68738A] hover:text-[#17233B]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Document Cards Grid */}
      {filteredDocs.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredDocs.map((doc) => {
            const isIssued = doc.issuanceStatus === 'Issued';
            return (
              <article
                key={doc.id}
                className="bg-white rounded-xl border border-[#E8E8E5] p-5 shadow-[0_1px_2px_rgba(16,28,54,0.03)] hover:border-[#D5D5CF] transition-colors flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <span className="w-8 h-8 rounded-lg bg-[#3157C8]/[0.07] border border-[#3157C8]/15 flex items-center justify-center shrink-0 mt-0.5">
                        <FileText
                          className="w-4 h-4 text-[#3157C8]"
                          aria-hidden="true"
                        />
                      </span>
                      <div className="min-w-0">
                        <h3 className="text-sm font-semibold text-[#17233B]">{doc.title}</h3>
                        <p className="text-xs text-[#68738A] mt-0.5 font-mono tabular-nums">
                          {doc.category} · {doc.fileType} · {doc.fileSize} · {doc.updatedAt}
                        </p>
                      </div>
                    </div>
                    <StatusText
                      label={isIssued ? doc.acknowledgement : doc.issuanceStatus}
                      tone={isIssued ? ACK_TONE[doc.acknowledgement] : getIssuanceTone(doc.issuanceStatus)}
                    />
                  </div>
                  <p className="font-support mt-3 text-xs text-[#4D5870] leading-relaxed">{doc.summary}</p>
                </div>

                <div className="pt-3.5 border-t border-[#EFEFE9] flex flex-wrap items-center justify-between gap-2">
                  <span className="font-support text-[11px] text-[#68738A] min-w-0 flex-1">
                    {doc.availabilityNote}
                  </span>
                  {isIssued ? (
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {doc.acknowledgement === 'Action Required' && (
                        <button
                          type="button"
                          disabled={isAccountDeactivated}
                          onClick={() => handleAcknowledge(doc)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#168568]/[0.08] border border-[#168568]/22 hover:bg-[#168568]/[0.14] disabled:opacity-50 disabled:cursor-not-allowed text-xs font-medium text-[#168568] transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Acknowledge</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setPreviewDocId(doc.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E8E8E5] bg-white hover:bg-[#FAF9F6] text-xs font-medium text-[#17233B] transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Eye className="w-3.5 h-3.5 text-[#8B78D8]" aria-hidden="true" />
                        <span>Preview</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDemoDownload(doc)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E8E8E5] bg-white hover:bg-[#FAF9F6] text-xs font-medium text-[#17233B] transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Download className="w-3.5 h-3.5 text-[#3157C8]" aria-hidden="true" />
                        <span>Download</span>
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F5F4F0] border border-[#E8E8E5] text-[#68738A] text-xs font-medium cursor-not-allowed shrink-0 whitespace-nowrap"
                    >
                      <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{doc.issuanceStatus}</span>
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <section className="bg-white rounded-xl border border-[#E8E8E5] p-10 text-center shadow-[0_1px_2px_rgba(16,28,54,0.03)]">
          <p className="text-sm font-semibold text-[#17233B]">No documents in this category</p>
          <p className="font-support text-xs text-[#68738A] mt-1">
            Choose &ldquo;All&rdquo; to see issued cohort documents and certificate status.
          </p>
        </section>
      )}

      {/* Document Preview Modal */}
      {previewDoc && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#101C36]/45 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="doc-preview-title"
          onClick={() => setPreviewDocId(null)}
        >
          <div
            className="w-full max-w-lg max-h-[90vh] overflow-y-auto bg-white rounded-xl border border-[#E8E8E5] shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-[#EFEFE9] flex items-start justify-between gap-3">
              <div>
                <div className="text-[11px] font-semibold text-[#3157C8]">
                  {previewDoc.category} · {previewDoc.fileType}
                </div>
                <h2 id="doc-preview-title" className="font-display text-base font-semibold text-[#17233B] tracking-[-0.015em] mt-0.5">
                  {previewDoc.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setPreviewDocId(null)}
                className="p-1.5 rounded-lg text-[#68738A] hover:text-[#17233B] hover:bg-[#F5F4F0] transition-colors cursor-pointer"
                aria-label="Close document preview"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="rounded-lg bg-[#FAF9F6] border border-[#E8E8E5] p-4 space-y-2.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#68738A]">Issuance Status</span>
                  <StatusText
                    label={previewDoc.issuanceStatus}
                    tone={getIssuanceTone(previewDoc.issuanceStatus)}
                  />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#68738A]">Acknowledgement</span>
                  <StatusText
                    label={previewDoc.acknowledgement}
                    tone={ACK_TONE[previewDoc.acknowledgement]}
                  />
                </div>
                {previewDoc.verificationCode && (
                  <div className="flex items-center justify-between gap-2 tabular-nums">
                    <span className="text-[#68738A]">Verification Ref</span>
                    <span className="font-mono text-[#17233B]">
                      {previewDoc.verificationCode}
                      {previewDoc.verificationStatus && previewDoc.verificationStatus !== 'Not Applicable'
                        ? ` (${previewDoc.verificationStatus})`
                        : ''}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between gap-2 tabular-nums">
                  <span className="text-[#68738A]">Last Updated</span>
                  <span className="font-mono text-[#17233B]">{previewDoc.updatedAt}</span>
                </div>
                <div className="flex items-center justify-between gap-2 tabular-nums">
                  <span className="text-[#68738A]">Document Size</span>
                  <span className="font-mono text-[#17233B]">{previewDoc.fileSize}</span>
                </div>
              </div>

              <div>
                <h3 className="text-xs font-semibold text-[#17233B]">Document Preview Summary</h3>
                <p className="font-support mt-1.5 text-xs text-[#4D5870] leading-relaxed">
                  {previewDoc.summary}
                </p>
                <p className="font-support mt-2 text-xs text-[#17233B] bg-[#FAF9F6] border border-[#E8E8E5] rounded-lg px-3 py-2">
                  {previewDoc.availabilityNote}
                </p>
              </div>

              {previewDoc.history && previewDoc.history.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold text-[#17233B] mb-2">Issuance History</h3>
                  <div className="space-y-1.5">
                    {previewDoc.history.map((h, idx) => (
                      <div
                        key={`${previewDoc.id}-hist-${idx}`}
                        className="rounded-lg border border-[#E8E8E5] bg-[#FAF9F6] px-3 py-2 text-[11px]"
                      >
                        <div className="flex justify-between font-medium text-[#17233B]">
                          <span>
                            {h.status} · {h.actor}
                          </span>
                          <span className="font-mono text-[#68738A]">{h.timestamp}</span>
                        </div>
                        <p className="font-support text-[#68738A] mt-0.5">{h.note}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="px-5 py-3.5 bg-[#FAF9F6] border-t border-[#EFEFE9] flex flex-wrap items-center justify-end gap-2">
              {previewDoc.issuanceStatus === 'Issued' &&
                previewDoc.acknowledgement === 'Action Required' && (
                  <button
                    type="button"
                    disabled={isAccountDeactivated}
                    onClick={() => handleAcknowledge(previewDoc)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#168568] hover:bg-[#126E55] disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-medium transition-colors cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Mark Acknowledged</span>
                  </button>
                )}
              {previewDoc.issuanceStatus === 'Issued' && (
                <button
                  type="button"
                  onClick={() => handleDemoDownload(previewDoc)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#3157C8] hover:bg-[#2646A8] text-white text-xs font-medium transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Download Demo Copy</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setPreviewDocId(null)}
                className="px-3.5 py-2 rounded-lg border border-[#E8E8E5] bg-white hover:bg-[#F5F4F0] text-xs font-medium text-[#17233B] transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
