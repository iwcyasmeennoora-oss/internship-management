import React, { useState } from 'react';
import { Edit3, ExternalLink, Plus, Trash2 } from 'lucide-react';
import { AdminDepartment, AdminLearningResourceRecord } from '../../types/admin';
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

const DEPARTMENTS: (AdminDepartment | 'All Departments')[] = [
  'All Departments',
  'Platform & Product Systems',
  'Frontend Engineering',
  'Data & Analytics',
  'Quality & Reliability',
];

export const AdminResourcesView: React.FC<AdminResourcesViewProps> = ({
  resources,
  onSaveResource,
  onDeleteResource,
  onNavigateDashboard,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] =
    useState<AdminLearningResourceRecord['category']>('Tutorials');
  const [department, setDepartment] =
    useState<AdminDepartment | 'All Departments'>('All Departments');
  const [url, setUrl] = useState('');
  const [summary, setSummary] = useState('');

  const handleLoadEdit = (res: AdminLearningResourceRecord) => {
    setEditingId(res.id);
    setTitle(res.title);
    setCategory(res.category);
    setDepartment(res.department);
    setUrl(res.url);
    setSummary(res.summary);
  };

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setCategory('Tutorials');
    setDepartment('All Departments');
    setUrl('');
    setSummary('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !url.trim()) return;
    onSaveResource({
      id: editingId ?? `a-res-${Date.now()}`,
      title: title.trim(),
      category,
      department,
      url: url.trim(),
      summary: summary.trim() || 'Added in Phase 3 Admin demonstration catalog.',
      updatedAt: '2026-12-01',
    });
    resetForm();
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

      <DemoNoticeBanner message="Adding, editing, or deleting learning resources affects only local browser state in Phase 3." />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <section className="xl:col-span-5 bg-white rounded-xl border border-slate-200/90 p-5 sm:p-6 shadow-[0_1px_2px_rgba(11,21,48,0.04)]">
          <h2 className="text-base font-semibold text-[#0B1530] pb-4 border-b border-slate-100">
            {editingId ? 'Edit Learning Resource (Demo)' : 'Add Learning Resource (Demo)'}
          </h2>

          <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
            <div>
              <label htmlFor="res-title" className="block text-xs font-medium text-[#0B1530] mb-1">
                Resource Title *
              </label>
              <input
                id="res-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., React Performance Profiling Guide"
                className="w-full h-9 px-3 text-xs rounded-lg border border-slate-200 text-[#0B1530]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="res-cat" className="block text-xs font-medium text-[#0B1530] mb-1">
                  Category
                </label>
                <select
                  id="res-cat"
                  value={category}
                  onChange={(e) =>
                    setCategory(e.target.value as AdminLearningResourceRecord['category'])
                  }
                  className="w-full h-9 px-2.5 text-xs rounded-lg border border-slate-200 bg-white text-[#0B1530]"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="res-dept" className="block text-xs font-medium text-[#0B1530] mb-1">
                  Department Scope
                </label>
                <select
                  id="res-dept"
                  value={department}
                  onChange={(e) =>
                    setDepartment(e.target.value as AdminDepartment | 'All Departments')
                  }
                  className="w-full h-9 px-2.5 text-xs rounded-lg border border-slate-200 bg-white text-[#0B1530]"
                >
                  {DEPARTMENTS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="res-url" className="block text-xs font-medium text-[#0B1530] mb-1">
                Resource Link URL *
              </label>
              <input
                id="res-url"
                type="url"
                required
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://docs.vireleo.example/..."
                className="w-full h-9 px-3 text-xs rounded-lg border border-slate-200 text-[#0B1530]"
              />
            </div>

            <div>
              <label htmlFor="res-sum" className="block text-xs font-medium text-[#0B1530] mb-1">
                Summary
              </label>
              <textarea
                id="res-sum"
                rows={2}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Brief overview of what this guide covers..."
                className="w-full p-2.5 text-xs rounded-lg border border-slate-200 text-[#0B1530]"
              />
            </div>

            <div className="flex gap-2">
              <button
                type="submit"
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-4 rounded-lg bg-[#2563EB] hover:bg-[#1d4ed8] text-white text-xs font-medium cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{editingId ? 'Save Resource (Demo)' : 'Add Resource (Demo)'}</span>
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-3 py-2 rounded-lg border border-slate-200 text-xs font-medium text-[#64748B] cursor-pointer"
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
                className="bg-white rounded-xl border border-slate-200/90 p-5 shadow-[0_1px_2px_rgba(11,21,48,0.04)]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-medium text-[#6D43E8]">
                      {res.category} · {res.department}
                    </div>
                    <h3 className="text-sm font-semibold text-[#0B1530] mt-1">{res.title}</h3>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleLoadEdit(res)}
                      className="p-1.5 rounded-lg border border-slate-200 text-[#64748B] hover:text-[#0B1530] cursor-pointer"
                      aria-label={`Edit ${res.title}`}
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteResource(res.id)}
                      className="p-1.5 rounded-lg border border-slate-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                      aria-label={`Remove ${res.title}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <p className="mt-2 text-xs text-[#64748B] leading-relaxed">{res.summary}</p>
                <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
                  <a
                    href={res.url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[#2563EB] hover:underline inline-flex items-center gap-1 truncate max-w-[300px]"
                  >
                    <span className="truncate">{res.url}</span>
                    <ExternalLink className="w-3 h-3 shrink-0" />
                  </a>
                  <span className="text-[11px] text-[#64748B] font-mono tabular-nums">
                    Updated {res.updatedAt}
                  </span>
                </div>
              </article>
            ))
          ) : (
            <div className="bg-white rounded-xl border border-slate-200/90 p-10 text-center text-xs text-[#64748B]">
              No learning resources in the catalog.
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
