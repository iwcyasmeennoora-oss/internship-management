import React, { useMemo, useState } from 'react';
import { Edit3, ExternalLink, Plus, Trash2 } from 'lucide-react';
import { usePortalState } from '../../context/PortalStateContext';
import { AdminDepartment, AdminLearningResourceRecord } from '../../types/admin';
import { isValidHttpUrl } from '../../utils/validation';
import { DemoNoticeBanner } from '../common/DemoNoticeBanner';
import { PageHeader } from '../layout/PageHeader';

interface AdminResourcesViewProps {
  resources: AdminLearningResourceRecord[];
  onSaveResource: (item: AdminLearningResourceRecord) => void;
  onDeleteResource: (id: string) => void;
  onNavigateDashboard: () => void;
}

const CATEGORIES: AdminLearningResourceRecord['category'][] = [
  'Tutorials',
  'Documentation',
  'Coding Guidelines',
  'Project Setup Guides',
];

export const AdminResourcesView: React.FC<AdminResourcesViewProps> = ({
  resources,
  onSaveResource,
  onDeleteResource,
  onNavigateDashboard,
}) => {
  const { showToast, requestConfirm, adminSettings } = usePortalState();
  const departmentOptions = useMemo(
    () => ['All Departments', ...adminSettings.departments],
    [adminSettings.departments]
  );

  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] =
    useState<AdminLearningResourceRecord['category']>('Tutorials');
  const [department, setDepartment] = useState<string>('All Departments');
  const [url, setUrl] = useState('');
  const [summary, setSummary] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleLoadEdit = (res: AdminLearningResourceRecord) => {
    setEditingId(res.id);
    setTitle(res.title);
    setCategory(res.category);
    setDepartment(res.department);
    setUrl(res.url);
    setSummary(res.summary);
    setErrors({});
  };

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setCategory('Tutorials');
    setDepartment('All Departments');
    setUrl('');
    setSummary('');
    setErrors({});
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};

    if (title.trim().length < 4) {
      nextErrors.title = 'Resource title must be at least 4 characters.';
    } else if (
      !editingId &&
      resources.some((r) => r.title.toLowerCase() === title.trim().toLowerCase())
    ) {
      nextErrors.title = 'A resource with this title already exists.';
    }

    if (!isValidHttpUrl(url)) {
      nextErrors.url = 'Enter a valid HTTP/HTTPS URL (e.g., https://docs.vireleo.example/guide).';
    }

    if (summary.trim().length < 8) {
      nextErrors.summary = 'Provide a short summary (at least 8 characters).';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      showToast('error', 'Please resolve the highlighted resource fields.');
      return;
    }

    onSaveResource({
      id: editingId ?? `a-res-${Date.now()}`,
      title: title.trim(),
      category,
      department: department as AdminDepartment | 'All Departments',
      url: url.trim(),
      summary: summary.trim(),
      updatedAt: '2026-12-01',
    });

    showToast(
      'success',
      editingId
        ? `Updated learning resource "${title.trim()}" (Demo).`
        : `Added "${title.trim()}" to Intern & Admin catalogs (Demo).`
    );
    resetForm();
  };

  const handleDelete = (res: AdminLearningResourceRecord) => {
    requestConfirm({
      title: `Remove "${res.title}"?`,
      description:
        'Removing this learning resource deletes it from the Admin catalog and synchronized Intern Learning Resources view.',
      confirmLabel: 'Remove Resource',
      tone: 'danger',
      onConfirm: () => {
        onDeleteResource(res.id);
        if (editingId === res.id) resetForm();
        showToast('info', `Removed learning resource "${res.title}" (Demo).`);
      },
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Learning Resources"
        subtitle="Create, categorize, edit, or remove tutorials, documentation links, coding guidelines, and setup guides."
        breadcrumbRoot="VIRELEO Admin"
        breadcrumbSection="Learning Resources"
        onNavigateDashboard={onNavigateDashboard}
      />

      <DemoNoticeBanner message="Resources added or updated here synchronize with the Intern Portal Learning Resources catalog in browser localStorage." />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <section className="xl:col-span-5 bg-white rounded-xl border border-[#E8E8E5] p-5 sm:p-6 shadow-[0_1px_2px_rgba(16,28,54,0.03)]">
          <h2 className="font-display text-base font-semibold text-[#17233B] pb-4 border-b border-[#EFEFE9]">
            {editingId ? 'Edit Learning Resource (Demo)' : 'Add Learning Resource (Demo)'}
          </h2>

          <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-3.5">
            <div>
              <label htmlFor="res-title" className="block text-xs font-medium text-[#17233B] mb-1">
                Resource Title *
              </label>
              <input
                id="res-title"
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setErrors((prev) => ({ ...prev, title: '' }));
                }}
                placeholder="e.g., React Performance Profiling Guide"
                className="w-full h-9 px-3 text-xs rounded-lg border border-[#E8E8E5] bg-white text-[#17233B] placeholder:text-[#68738A] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12 transition-colors"
              />
              {errors.title && <p className="text-[11px] text-[#B54147] mt-1">{errors.title}</p>}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="res-cat" className="block text-xs font-medium text-[#17233B] mb-1">
                  Category
                </label>
                <select
                  id="res-cat"
                  value={category}
                  onChange={(e) =>
                    setCategory(e.target.value as AdminLearningResourceRecord['category'])
                  }
                  className="w-full h-9 px-2.5 text-xs rounded-lg border border-[#E8E8E5] bg-white text-[#17233B] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12 transition-colors"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="res-dept" className="block text-xs font-medium text-[#17233B] mb-1">
                  Department Scope
                </label>
                <select
                  id="res-dept"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="w-full h-9 px-2.5 text-xs rounded-lg border border-[#E8E8E5] bg-white text-[#17233B] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12 transition-colors"
                >
                  {departmentOptions.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="res-url" className="block text-xs font-medium text-[#17233B] mb-1">
                Resource Link URL *
              </label>
              <input
                id="res-url"
                type="url"
                value={url}
                onChange={(e) => {
                  setUrl(e.target.value);
                  setErrors((prev) => ({ ...prev, url: '' }));
                }}
                placeholder="https://docs.vireleo.example/..."
                className="w-full h-9 px-3 text-xs rounded-lg border border-[#E8E8E5] bg-white text-[#17233B] placeholder:text-[#68738A] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12 transition-colors"
              />
              {errors.url && <p className="text-[11px] text-[#B54147] mt-1">{errors.url}</p>}
            </div>

            <div>
              <label htmlFor="res-sum" className="block text-xs font-medium text-[#17233B] mb-1">
                Summary *
              </label>
              <textarea
                id="res-sum"
                rows={2}
                value={summary}
                onChange={(e) => {
                  setSummary(e.target.value);
                  setErrors((prev) => ({ ...prev, summary: '' }));
                }}
                placeholder="Brief overview of what this guide covers..."
                className="w-full p-2.5 text-xs rounded-lg border border-[#E8E8E5] bg-white text-[#17233B] placeholder:text-[#68738A] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12 transition-colors"
              />
              {errors.summary && <p className="text-[11px] text-[#B54147] mt-1">{errors.summary}</p>}
            </div>

            <div className="flex gap-2 pt-1">
              <button
                type="submit"
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-4 rounded-lg bg-[#101C36] hover:bg-[#192A4F] text-white text-xs font-medium cursor-pointer transition-colors whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{editingId ? 'Save Resource (Demo)' : 'Add Resource (Demo)'}</span>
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
          {resources.length > 0 ? (
            resources.map((res) => (
              <article
                key={res.id}
                className="bg-white rounded-xl border border-[#E8E8E5] hover:border-[#D5D5CF] p-5 shadow-[0_1px_2px_rgba(16,28,54,0.03)] transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-medium text-[#6F5CC4]">
                      {res.category} · {res.department}
                    </div>
                    <h3 className="font-display text-sm font-semibold text-[#17233B] mt-1">
                      {res.title}
                    </h3>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleLoadEdit(res)}
                      className="p-1.5 rounded-lg border border-[#E8E8E5] text-[#68738A] hover:text-[#17233B] hover:bg-[#FAF9F6] cursor-pointer transition-colors"
                      aria-label={`Edit ${res.title}`}
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(res)}
                      className="p-1.5 rounded-lg border border-[#E8E8E5] text-[#B54147] hover:bg-[#C44F55]/[0.08] hover:border-[#C44F55]/25 cursor-pointer transition-colors"
                      aria-label={`Remove ${res.title}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <p className="font-support mt-2 text-xs text-[#4D5870] leading-relaxed">{res.summary}</p>
                <div className="mt-3 pt-2.5 border-t border-[#EFEFE9] flex flex-wrap items-center justify-between gap-2 text-xs">
                  <a
                    href={res.url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[#3157C8] hover:text-[#2646A8] hover:underline inline-flex items-center gap-1 min-w-0 flex-1 truncate"
                  >
                    <span className="truncate">{res.url}</span>
                    <ExternalLink className="w-3 h-3 shrink-0" />
                  </a>
                  <span className="text-[11px] text-[#68738A] font-mono tabular-nums">
                    Updated {res.updatedAt}
                  </span>
                </div>
              </article>
            ))
          ) : (
            <div className="bg-white rounded-xl border border-[#E8E8E5] p-10 text-center text-xs text-[#68738A] shadow-[0_1px_2px_rgba(16,28,54,0.03)]">
              No learning resources in the catalog.
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
