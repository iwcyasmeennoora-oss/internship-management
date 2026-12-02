import React, { useMemo, useState } from 'react';
import { Award, Check, Download, FileText, Lock } from 'lucide-react';
import { SAMPLE_DOCUMENTS } from '../../data/samplePortalData';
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
  const [category, setCategory] = useState<DocCategoryFilter>('All');
  const [downloadNotice, setDownloadNotice] = useState<string | null>(null);

  const offerLetterDoc = SAMPLE_DOCUMENTS.find((d) => d.id === 'doc-offer');
  const certificateDoc = SAMPLE_DOCUMENTS.find((d) => d.id === 'doc-cert');

  const filteredDocs = useMemo(() => {
    if (category === 'All') return SAMPLE_DOCUMENTS;
    return SAMPLE_DOCUMENTS.filter((doc) => doc.category === category);
  }, [category]);

  const handleDemoDownload = (doc: PortalDocumentItem) => {
    if (doc.issuanceStatus !== 'Issued') return;

    const previewContent = [
      'VIRELEO — INTERNSHIP MANAGEMENT PORTAL (PHASE 2 DEMO DOCUMENT PREVIEW)',
      `Title: ${doc.title}`,
      `Category: ${doc.category}`,
      `Status: ${doc.issuanceStatus} (${doc.acknowledgement})`,
      `Updated: ${doc.updatedAt}`,
      '',
      'Summary:',
      doc.summary,
      '',
      'Note: This downloaded text summary is a Phase 2 frontend demonstration placeholder.',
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

    setDownloadNotice(
      `Generated sample preview file for "${doc.title}" (Frontend demo placeholder).`
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Documents"
        subtitle="Offer letter status, internship certificate eligibility, and issued program documents."
        breadcrumbSection="Documents"
        onNavigateDashboard={onNavigateDashboard}
      />

      <DemoNoticeBanner message="Document downloads generate local demonstration summary files only. Documents marked Not Yet Issued cannot be downloaded until program completion." />

      {/* Highlighted Status Cards: Offer Letter & Internship Certificate */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="bg-white rounded-xl border border-slate-200/90 p-5 shadow-[0_1px_2px_rgba(11,21,48,0.04)] flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="text-xs font-medium text-[#64748B]">Offer Letter Status</span>
              <h2 className="text-base font-semibold text-[#0B1530] mt-1">
                {offerLetterDoc?.title}
              </h2>
            </div>
            <StatusText label="Issued" tone="success" />
          </div>
          <p className="text-xs text-[#64748B] leading-relaxed">
            {offerLetterDoc?.availabilityNote}
          </p>
          <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
            <span className="text-xs font-mono text-[#64748B] tabular-nums">
              {offerLetterDoc?.fileType} · {offerLetterDoc?.fileSize}
            </span>
            {offerLetterDoc && (
              <button
                type="button"
                onClick={() => handleDemoDownload(offerLetterDoc)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1d4ed8] text-white text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Download Demo Copy</span>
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
                {certificateDoc?.title}
              </h2>
            </div>
            <StatusText label="Not Yet Issued" tone="warning" />
          </div>
          <p className="text-xs text-[#64748B] leading-relaxed">
            {certificateDoc?.availabilityNote}
          </p>
          <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
            <span className="text-xs text-[#64748B] inline-flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5 text-[#6D43E8]" aria-hidden="true" />
              <span>Week 06 / 12 completed</span>
            </span>
            <button
              type="button"
              disabled
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-100 text-slate-400 text-xs font-medium cursor-not-allowed whitespace-nowrap"
            >
              <Lock className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Not Yet Issued</span>
            </button>
          </div>
        </div>
      </section>

      {downloadNotice && (
        <div className="rounded-lg bg-white border border-emerald-200 px-4 py-3 text-xs text-emerald-900 flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
          <span>{downloadNotice}</span>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap items-center p-1 bg-white rounded-lg border border-slate-200">
          {(
            ['All', 'Offer & Status', 'Onboarding', 'Evaluation', 'Template', 'Policy', 'Certificate'] as DocCategoryFilter[]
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
                      <FileText className="w-5 h-5 text-[#2563EB] shrink-0 mt-0.5" aria-hidden="true" />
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

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                  <span className="text-[11px] text-[#64748B] truncate">
                    {doc.availabilityNote}
                  </span>
                  {isIssued ? (
                    <button
                      type="button"
                      onClick={() => handleDemoDownload(doc)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-[#F5F7FC] text-xs font-medium text-[#0B1530] transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                    >
                      <Download className="w-3.5 h-3.5 text-[#2563EB]" aria-hidden="true" />
                      <span>Download (Demo)</span>
                    </button>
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
    </div>
  );
};
