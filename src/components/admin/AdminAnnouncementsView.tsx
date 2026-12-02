import React, { useState } from 'react';
import { Edit3, Plus, Trash2 } from 'lucide-react';
import { usePortalState } from '../../context/PortalStateContext';
import { AdminAnnouncementRecord } from '../../types/admin';
import { isDateRangeValid } from '../../utils/validation';
import { DemoNoticeBanner } from '../common/DemoNoticeBanner';
import { PageHeader } from '../layout/PageHeader';

interface AdminAnnouncementsViewProps {
  announcements: AdminAnnouncementRecord[];
  onSaveAnnouncement: (item: AdminAnnouncementRecord) => void;
  onDeleteAnnouncement: (id: string) => void;
  onNavigateDashboard: () => void;
}

export const AdminAnnouncementsView: React.FC<AdminAnnouncementsViewProps> = ({
  announcements,
  onSaveAnnouncement,
  onDeleteAnnouncement,
  onNavigateDashboard,
}) => {
  const { showToast, requestConfirm, adminSettings } = usePortalState();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [audienceType, setAudienceType] =
    useState<AdminAnnouncementRecord['audienceType']>('All Interns');
  const [audienceTarget, setAudienceTarget] = useState('All Active Cohorts');
  const [publishDate, setPublishDate] = useState('2026-12-01');
  const [expiryDate, setExpiryDate] = useState('2026-12-10');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleLoadEdit = (item: AdminAnnouncementRecord) => {
    setEditingId(item.id);
    setTitle(item.title);
    setAudienceType(item.audienceType);
    setAudienceTarget(item.audienceTarget);
    setPublishDate(item.publishDate);
    setExpiryDate(item.expiryDate);
    setMessage(item.message);
    setErrors({});
  };

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setAudienceType('All Interns');
    setAudienceTarget('All Active Cohorts');
    setPublishDate('2026-12-01');
    setExpiryDate('2026-12-10');
    setMessage('');
    setErrors({});
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};

    if (title.trim().length < 4) {
      nextErrors.title = 'Announcement title must be at least 4 characters.';
    } else if (
      !editingId &&
      announcements.some((a) => a.title.toLowerCase() === title.trim().toLowerCase())
    ) {
      nextErrors.title = 'An announcement with this title already exists.';
    }
    if (audienceTarget.trim().length < 2) {
      nextErrors.audienceTarget = 'Specify the audience target.';
    }
    if (!isDateRangeValid(publishDate, expiryDate)) {
      nextErrors.dates = 'Expiry date must be on or after the publish date.';
    }
    if (message.trim().length < 10) {
      nextErrors.message = 'Announcement message must be at least 10 characters.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      showToast('error', 'Please resolve the highlighted announcement fields.');
      return;
    }

    onSaveAnnouncement({
      id: editingId ?? `a-ann-${Date.now()}`,
      title: title.trim(),
      audienceType,
      audienceTarget: audienceTarget.trim() || audienceType,
      publishDate,
      expiryDate,
      message: message.trim(),
      author: 'Elena Rostova (Admin)',
    });
    showToast(
      'success',
      editingId
        ? `Updated announcement "${title.trim()}" (Demo).`
        : `Published announcement "${title.trim()}" to cohort feeds (Demo).`
    );
    resetForm();
  };

  const handleDelete = (item: AdminAnnouncementRecord) => {
    requestConfirm({
      title: `Remove "${item.title}"?`,
      description:
        'Removing this announcement removes it from both Admin Announcements and the Intern Dashboard feed.',
      confirmLabel: 'Delete Announcement',
      tone: 'danger',
      onConfirm: () => {
        onDeleteAnnouncement(item.id);
        if (editingId === item.id) resetForm();
        showToast('info', `Deleted announcement "${item.title}" (Demo).`);
      },
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Announcements"
        subtitle="Create, target, schedule, edit, or remove cohort announcements."
        breadcrumbRoot="VIRELEO Admin"
        breadcrumbSection="Announcements"
        onNavigateDashboard={onNavigateDashboard}
      />

      <DemoNoticeBanner message="Announcements published here synchronize immediately to the Intern Dashboard announcement feed in local demo state." />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <section className="xl:col-span-5 bg-white rounded-xl border border-[#E8E8E5] p-5 sm:p-6 shadow-[0_1px_2px_rgba(16,28,54,0.03)]">
          <h2 className="font-display text-base font-semibold text-[#17233B] pb-4 border-b border-[#EFEFE9]">
            {editingId ? 'Edit Announcement (Demo)' : 'Create Announcement (Demo)'}
          </h2>

          <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-3.5">
            <div>
              <label htmlFor="ann-title" className="block text-xs font-medium text-[#17233B] mb-1">
                Announcement Title *
              </label>
              <input
                id="ann-title"
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setErrors((prev) => ({ ...prev, title: '' }));
                }}
                placeholder="e.g., Week 6 Friday Demo Slot Confirmation"
                className="w-full h-9 px-3 text-xs rounded-lg border border-[#E8E8E5] bg-white text-[#17233B] placeholder:text-[#68738A] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12 transition-colors"
              />
              {errors.title && <p className="text-[11px] text-[#B54147] mt-1">{errors.title}</p>}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="ann-aud" className="block text-xs font-medium text-[#17233B] mb-1">
                  Target Audience
                </label>
                <select
                  id="ann-aud"
                  value={audienceType}
                  onChange={(e) => {
                    const next = e.target.value as AdminAnnouncementRecord['audienceType'];
                    setAudienceType(next);
                    if (next === 'All Interns') setAudienceTarget('All Active Cohorts');
                    if (next === 'Department') {
                      setAudienceTarget(adminSettings.departments[1] ?? 'Frontend Engineering');
                    }
                    if (next === 'Batch') {
                      setAudienceTarget(adminSettings.batches[0] ?? 'BATCH-F26-ENG-04');
                    }
                    if (next === 'Selected Interns') setAudienceTarget('Daniel Mercer, Priya Nair');
                  }}
                  className="w-full h-9 px-2.5 text-xs rounded-lg border border-[#E8E8E5] bg-white text-[#17233B] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12 transition-colors"
                >
                  <option value="All Interns">All Interns</option>
                  <option value="Department">Department</option>
                  <option value="Batch">Batch</option>
                  <option value="Selected Interns">Selected Interns</option>
                </select>
              </div>
              <div>
                <label htmlFor="ann-target" className="block text-xs font-medium text-[#17233B] mb-1">
                  Audience Target *
                </label>
                <input
                  id="ann-target"
                  type="text"
                  value={audienceTarget}
                  onChange={(e) => {
                    setAudienceTarget(e.target.value);
                    setErrors((prev) => ({ ...prev, audienceTarget: '' }));
                  }}
                  className="w-full h-9 px-3 text-xs rounded-lg border border-[#E8E8E5] bg-white text-[#17233B] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12 transition-colors"
                />
                {errors.audienceTarget && (
                  <p className="text-[11px] text-[#B54147] mt-1">{errors.audienceTarget}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="ann-pub" className="block text-xs font-medium text-[#17233B] mb-1">
                  Publish Date
                </label>
                <input
                  id="ann-pub"
                  type="date"
                  value={publishDate}
                  onChange={(e) => {
                    setPublishDate(e.target.value);
                    setErrors((prev) => ({ ...prev, dates: '' }));
                  }}
                  className="w-full h-9 px-2.5 text-xs font-mono tabular-nums rounded-lg border border-[#E8E8E5] bg-white text-[#17233B] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12 transition-colors"
                />
              </div>
              <div>
                <label htmlFor="ann-exp" className="block text-xs font-medium text-[#17233B] mb-1">
                  Expiry Date
                </label>
                <input
                  id="ann-exp"
                  type="date"
                  value={expiryDate}
                  onChange={(e) => {
                    setExpiryDate(e.target.value);
                    setErrors((prev) => ({ ...prev, dates: '' }));
                  }}
                  className="w-full h-9 px-2.5 text-xs font-mono tabular-nums rounded-lg border border-[#E8E8E5] bg-white text-[#17233B] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12 transition-colors"
                />
              </div>
            </div>
            {errors.dates && <p className="text-[11px] text-[#B54147]">{errors.dates}</p>}

            <div>
              <label htmlFor="ann-msg" className="block text-xs font-medium text-[#17233B] mb-1">
                Announcement Message *
              </label>
              <textarea
                id="ann-msg"
                rows={3}
                value={message}
                onChange={(e) => {
                  setMessage(e.target.value);
                  setErrors((prev) => ({ ...prev, message: '' }));
                }}
                placeholder="Write cohort instructions or schedule update (min 10 characters)..."
                className="w-full p-2.5 text-xs rounded-lg border border-[#E8E8E5] bg-white text-[#17233B] placeholder:text-[#68738A] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12 transition-colors"
              />
              {errors.message && <p className="text-[11px] text-[#B54147] mt-1">{errors.message}</p>}
            </div>

            <div className="flex gap-2 pt-1">
              <button
                type="submit"
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-4 rounded-lg bg-[#101C36] hover:bg-[#192A4F] text-white text-xs font-medium cursor-pointer transition-colors whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{editingId ? 'Save Changes (Demo)' : 'Publish Announcement (Demo)'}</span>
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-3.5 py-2 rounded-lg border border-[#E8E8E5] bg-white hover:bg-[#FAF9F6] text-xs font-medium text-[#4D5870] cursor-pointer transition-colors whitespace-nowrap"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </section>

        <section className="xl:col-span-7 space-y-3">
          {announcements.length > 0 ? (
            announcements.map((item) => (
              <article
                key={item.id}
                className="bg-white rounded-xl border border-[#E8E8E5] hover:border-[#D5D5CF] p-5 shadow-[0_1px_2px_rgba(16,28,54,0.03)] transition-colors"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="text-xs text-[#6F5CC4] font-medium">
                      {item.audienceType} · {item.audienceTarget}
                    </div>
                    <h3 className="font-display text-sm font-semibold text-[#17233B] mt-1">
                      {item.title}
                    </h3>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleLoadEdit(item)}
                      className="p-1.5 rounded-lg border border-[#E8E8E5] text-[#68738A] hover:text-[#17233B] hover:bg-[#FAF9F6] cursor-pointer transition-colors"
                      aria-label={`Edit ${item.title}`}
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(item)}
                      className="p-1.5 rounded-lg border border-[#E8E8E5] text-[#B54147] hover:bg-[#C44F55]/[0.08] hover:border-[#C44F55]/25 cursor-pointer transition-colors"
                      aria-label={`Remove ${item.title}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <p className="font-support mt-2 text-xs text-[#4D5870] leading-relaxed">{item.message}</p>
                <div className="mt-3 pt-2.5 border-t border-[#EFEFE9] text-[11px] text-[#68738A] font-mono tabular-nums flex flex-wrap justify-between gap-2">
                  <span className="font-sans">{item.author}</span>
                  <span>
                    Publish {item.publishDate} · Expires {item.expiryDate}
                  </span>
                </div>
              </article>
            ))
          ) : (
            <div className="bg-white rounded-xl border border-[#E8E8E5] p-10 text-center text-xs text-[#68738A] shadow-[0_1px_2px_rgba(16,28,54,0.03)]">
              No announcements in the demo list. Create one using the form.
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
