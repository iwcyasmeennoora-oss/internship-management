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

export const DocumentsView: React.FC<DocumentsViewProps> = ({ onNavigateDashboard }) => {
  const { internDocuments, acknowledgeInternDocument, showToast } = usePortalState();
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
        <div className="bg-white rounded-xl border border-slate-200/90 p-5 shadow-[0_1px_2px_rgba(11,21,48,0.04)] flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="text-xs font-medium text-[#64748B]">Offer Letter Status</span>
              <h2 className="text-base font-semibold text-[#0B1530] mt-1">
                {offerLetterDoc?.title ?? 'Official Internship Offer Letter'}
              </h2>
            </div>
            <StatusText
              label={offerLetterDoc?.issuanceStatus ?? 'Issued'}
              tone={offerLetterDoc?.issuanceStatus === 'Issued' ? 'success' : 'warning'}
            />
          </div>
          <p className="text-xs text-[#64748B] leading-relaxed">
            {offerLetterDoc?.availabilityNote}
          </p>
          <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-mono text-[#64748B] tabular-nums">
              {offerLetterDoc?.fileType} · {offerLetterDoc?.fileSize}
            </span>
            {offerLetterDoc && offerLetterDoc.issuanceStatus === 'Issued' ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewDocId(offerLetterDoc.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-[#F5F7FC] text-[#0B1530] text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Eye className="w-3.5 h-3.5 text-[#2563EB]" aria-hidden="true" />
                  <span>Preview</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDemoDownload(offerLetterDoc)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1d4ed8] text-white text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Download Demo</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-100 text-slate-400 text-xs font-medium cursor-not-allowed whitespace-nowrap"
              >
                <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Not Yet Issued</span>
              </button>
            )}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200/90 p-5 shadow-[0_1px_2px_rgba(11,21,48,0.04)] flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="text-xs font-medium text-[#64748B]">
                Internship Certificate Status
              </span>
              <h2 className="text-base font-semibold text-[#0B1530] mt-1">
                {certificateDoc?.title ?? 'Internship Completion Certificate'}
              </h2>
            </div>
            <StatusText
              label={certificateDoc?.issuanceStatus ?? 'Not Yet Issued'}
              tone={certificateDoc?.issuanceStatus === 'Issued' ? 'success' : 'warning'}
            />
          </div>
          <p className="text-xs text-[#64748B] leading-relaxed">
            {certificateDoc?.availabilityNote}
          </p>
          <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
            <span className="text-xs text-[#64748B] inline-flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5 text-[#6D43E8]" aria-hidden="true" />
              <span>Week 06 / 12 completed</span>
            </span>
            {certificateDoc && certificateDoc.issuanceStatus === 'Issued' ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewDocId(certificateDoc.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-[#F5F7FC] text-[#0B1530] text-xs font-medium cursor-pointer whitespace-nowrap"
                >
                  <Eye className="w-3.5 h-3.5 text-[#2563EB]" aria-hidden="true" />
                  <span>Preview</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDemoDownload(certificateDoc)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1d4ed8] text-white text-xs font-medium cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Download Demo</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-100 text-slate-400 text-xs font-medium cursor-not-allowed whitespace-nowrap"
              >
                <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Not Yet Issued</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap items-center p-1 bg-white rounded-lg border border-slate-200">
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
                  ? 'bg-[#0B1530] text-white'
                  : 'text-[#64748B] hover:text-[#0B1530]'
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
                className="bg-white rounded-xl border border-slate-200/90 p-5 shadow-[0_1px_2px_rgba(11,21,48,0.04)] flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <FileText
                        className="w-5 h-5 text-[#2563EB] shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <h3 className="text-sm font-semibold text-[#0B1530]">{doc.title}</h3>
                        <p className="text-xs text-[#64748B] mt-0.5 tabular-nums">
                          {doc.category} · {doc.fileType} · {doc.fileSize} · {doc.updatedAt}
                        </p>
                      </div>
                    </div>
                    <StatusText
                      label={isIssued ? doc.acknowledgement : 'Not Yet Issued'}
                      tone={isIssued ? ACK_TONE[doc.acknowledgement] : 'warning'}
                    />
                  </div>
                  <p className="mt-3 text-xs text-[#64748B] leading-relaxed">{doc.summary}</p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] text-[#64748B] truncate max-w-[220px]">
                    {doc.availabilityNote}
                  </span>
                  {isIssued ? (
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {doc.acknowledgement === 'Action Required' && (
                        <button
                          type="button"
                          onClick={() => handleAcknowledge(doc)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 text-xs font-medium text-emerald-800 cursor-pointer whitespace-nowrap"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Acknowledge</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setPreviewDocId(doc.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-[#F5F7FC] text-xs font-medium text-[#0B1530] cursor-pointer whitespace-nowrap"
                      >
                        <Eye className="w-3.5 h-3.5 text-[#6D43E8]" aria-hidden="true" />
                        <span>Preview</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDemoDownload(doc)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-[#F5F7FC] text-xs font-medium text-[#0B1530] transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Download className="w-3.5 h-3.5 text-[#2563EB]" aria-hidden="true" />
                        <span>Download</span>
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 text-slate-400 text-xs font-medium cursor-not-allowed shrink-0 whitespace-nowrap"
                    >
                      <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Pending Issuance</span>
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <section className="bg-white rounded-xl border border-slate-200/90 p-10 text-center">
          <p className="text-sm font-semibold text-[#0B1530]">No documents in this category</p>
          <p className="text-xs text-[#64748B] mt-1">
            Choose &ldquo;All&rdquo; to see issued cohort documents and certificate status.
          </p>
        </section>
      )}

      {/* Document Preview Modal */}
      {previewDoc && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B1530]/60 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="doc-preview-title"
          onClick={() => setPreviewDocId(null)}
        >
          <div
            className="w-full max-w-lg bg-white rounded-xl border border-slate-200 shadow-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-100 flex items-start justify-between gap-3">
              <div>
                <div className="text-[11px] font-medium text-[#2563EB]">
                  {previewDoc.category} · {previewDoc.fileType}
                </div>
                <h2 id="doc-preview-title" className="text-base font-semibold text-[#0B1530] mt-0.5">
                  {previewDoc.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setPreviewDocId(null)}
                className="p-1.5 rounded-lg text-[#64748B] hover:text-[#0B1530] hover:bg-slate-100 cursor-pointer"
                aria-label="Close document preview"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="rounded-lg bg-[#F5F7FC] border border-slate-200/80 p-4 space-y-2.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#64748B]">Issuance Status</span>
                  <StatusText
                    label={previewDoc.issuanceStatus}
                    tone={previewDoc.issuanceStatus === 'Issued' ? 'success' : 'warning'}
                  />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#64748B]">Acknowledgement</span>
                  <StatusText
                    label={previewDoc.acknowledgement}
                    tone={ACK_TONE[previewDoc.acknowledgement]}
                  />
                </div>
                <div className="flex items-center justify-between gap-2 tabular-nums">
                  <span className="text-[#64748B]">Last Updated</span>
                  <span className="font-mono text-[#0B1530]">{previewDoc.updatedAt}</span>
                </div>
                <div className="flex items-center justify-between gap-2 tabular-nums">
                  <span className="text-[#64748B]">Document Size</span>
                  <span className="font-mono text-[#0B1530]">{previewDoc.fileSize}</span>
                </div>
              </div>

              <div>
                <h3 className="text-xs font-semibold text-[#0B1530]">Document Preview Summary</h3>
                <p className="mt-1.5 text-xs text-[#64748B] leading-relaxed">
                  {previewDoc.summary}
                </p>
                <p className="mt-2 text-xs text-[#0B1530] bg-slate-50 border border-slate-200/80 rounded-lg px-3 py-2">
                  {previewDoc.availabilityNote}
                </p>
              </div>
            </div>

            <div className="px-5 py-3.5 bg-[#F5F7FC] border-t border-slate-200/80 flex flex-wrap items-center justify-end gap-2">
              {previewDoc.issuanceStatus === 'Issued' &&
                previewDoc.acknowledgement === 'Action Required' && (
                  <button
                    type="button"
                    onClick={() => handleAcknowledge(previewDoc)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-medium cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Mark Acknowledged</span>
                  </button>
                )}
              {previewDoc.issuanceStatus === 'Issued' && (
                <button
                  type="button"
                  onClick={() => handleDemoDownload(previewDoc)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1d4ed8] text-white text-xs font-medium cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Download Demo Copy</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setPreviewDocId(null)}
                className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-[#0B1530] cursor-pointer"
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
