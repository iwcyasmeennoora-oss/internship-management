import React, { useMemo, useState } from 'react';
import { BookOpen, Search, X } from 'lucide-react';
import { SAMPLE_LEARNING_RESOURCES } from '../../data/samplePortalData';
import { LearningResourceCategory, LearningResourceItem } from '../../types/portal';
import { PageHeader } from '../layout/PageHeader';

interface LearningResourcesViewProps {
  onNavigateDashboard: () => void;
}

type CategoryFilter = 'All' | LearningResourceCategory;

const CATEGORIES: CategoryFilter[] = [
  'All',
  'Tutorials',
  'Documentation',
  'Coding Guidelines',
  'Project Setup Guides',
];

export const LearningResourcesView: React.FC<LearningResourcesViewProps> = ({
  onNavigateDashboard,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedResource, setSelectedResource] = useState<LearningResourceItem | null>(
    SAMPLE_LEARNING_RESOURCES[0]
  );

  const resources = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return SAMPLE_LEARNING_RESOURCES.filter((res) => {
      const catMatch = categoryFilter === 'All' || res.category === categoryFilter;
      const queryMatch =
        !q ||
        res.title.toLowerCase().includes(q) ||
        res.summary.toLowerCase().includes(q) ||
        res.track.toLowerCase().includes(q) ||
        res.category.toLowerCase().includes(q);
      return catMatch && queryMatch;
    });
  }, [categoryFilter, searchQuery]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Learning Resources"
        subtitle="Tutorials, internal documentation links, coding guidelines, and project setup guides."
        breadcrumbSection="Learning Resources"
        onNavigateDashboard={onNavigateDashboard}
      />

      {/* Search & Category Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="inline-flex flex-wrap items-center p-1 bg-white rounded-lg border border-slate-200">
          {CATEGORIES.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setCategoryFilter(tab)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                categoryFilter === tab
                  ? 'bg-[#0B1530] text-white'
                  : 'text-[#64748B] hover:text-[#0B1530]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-72">
          <Search
            className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter guides, docs, setup..."
            aria-label="Search learning resources"
            className="w-full h-9 pl-9 pr-8 text-sm bg-white border border-slate-200 rounded-lg text-[#0B1530] placeholder:text-[#64748B] focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#0B1530] cursor-pointer"
              aria-label="Clear resource search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {resources.length > 0 ? (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          <div className="xl:col-span-7 grid grid-cols-1 md:grid-cols-2 gap-4">
            {resources.map((res) => {
              const isSelected = selectedResource?.id === res.id;
              return (
                <article
                  key={res.id}
                  onClick={() => setSelectedResource(res)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedResource(res);
                    }
                  }}
                  className={`bg-white rounded-xl border p-5 shadow-[0_1px_2px_rgba(11,21,48,0.04)] flex flex-col justify-between cursor-pointer transition-colors ${
                    isSelected
                      ? 'border-[#2563EB] ring-1 ring-[#2563EB]/25'
                      : 'border-slate-200/90 hover:border-slate-300'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-[11px] text-[#64748B]">
                      <span className="font-semibold text-[#6D43E8]">{res.category}</span>
                      <span className="font-mono tabular-nums">{res.duration}</span>
                    </div>
                    <div className="mt-2 flex items-start gap-2">
                      <BookOpen className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" aria-hidden="true" />
                      <h2 className="text-sm font-semibold text-[#0B1530]">{res.title}</h2>
                    </div>
                    <p className="mt-2 text-xs text-[#64748B] leading-relaxed line-clamp-2">
                      {res.summary}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100">
                    <div className="flex items-center justify-between text-[11px] mb-1.5">
                      <span className="text-[#64748B]">{res.track}</span>
                      <span className="font-mono font-semibold text-[#0B1530] tabular-nums">
                        {res.progressPercent}%
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#2563EB] rounded-full"
                        style={{ width: `${res.progressPercent}%` }}
                      />
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {selectedResource && (
            <section className="xl:col-span-5 bg-white rounded-xl border border-slate-200/90 p-5 sm:p-6 shadow-[0_1px_2px_rgba(11,21,48,0.04)] space-y-4">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 text-xs">
                <span className="font-semibold text-[#6D43E8]">
                  {selectedResource.category}
                </span>
                <span className="text-[#64748B] font-mono tabular-nums">
                  {selectedResource.format} · {selectedResource.duration}
                </span>
              </div>

              <div>
                <h2 className="text-base font-semibold text-[#0B1530]">
                  {selectedResource.title}
                </h2>
                <p className="text-sm text-[#64748B] mt-2 leading-relaxed">
                  {selectedResource.summary}
                </p>
              </div>

              <div>
                <h3 className="text-xs font-semibold text-[#64748B]">Key Takeaways</h3>
                <ul className="mt-2 space-y-2">
                  {selectedResource.guideHighlights.map((point, idx) => (
                    <li key={idx} className="text-xs text-[#0B1530] flex items-start gap-2">
                      <span className="font-mono text-[#2563EB] tabular-nums">
                        {String(idx + 1).padStart(2, '0')}.
                      </span>
                      <span className="leading-relaxed">{point}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-3 border-t border-slate-100">
                <div className="text-[11px] text-[#64748B]">Internal Documentation Path</div>
                <div className="mt-1 font-mono text-xs text-[#0B1530] bg-[#F5F7FC] border border-slate-200/70 rounded-lg px-3 py-2">
                  {selectedResource.referencePath}
                </div>
              </div>
            </section>
          )}
        </div>
      ) : (
        <section className="bg-white rounded-xl border border-slate-200/90 p-10 text-center">
          <p className="text-sm font-semibold text-[#0B1530]">No resources match your search</p>
          <p className="text-xs text-[#64748B] mt-1">
            Try clearing the search query or selecting &ldquo;All&rdquo; categories.
          </p>
        </section>
      )}
    </div>
  );
};
