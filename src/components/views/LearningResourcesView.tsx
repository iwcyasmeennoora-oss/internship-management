import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen, CheckCircle2, RotateCcw, Search, X } from 'lucide-react';
import { usePortalState } from '../../context/PortalStateContext';
import { LearningResourceCategory, LearningResourceItem } from '../../types/portal';
import { PageHeader } from '../layout/PageHeader';

interface LearningResourcesViewProps {
  onNavigateDashboard: () => void;
}

type CategoryFilter = 'All' | LearningResourceCategory;
type TrackFilter = 'All' | LearningResourceItem['track'];

const CATEGORIES: CategoryFilter[] = [
  'All',
  'Tutorials',
  'Documentation',
  'Coding Guidelines',
  'Project Setup Guides',
];

const TRACKS: TrackFilter[] = [
  'All',
  'Frontend Architecture',
  'Backend & APIs',
  'Engineering Process',
  'Career Readiness',
];

export const LearningResourcesView: React.FC<LearningResourcesViewProps> = ({
  onNavigateDashboard,
}) => {
  const { internLearningResources, toggleResourceProgress, showToast } = usePortalState();
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('All');
  const [trackFilter, setTrackFilter] = useState<TrackFilter>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string>(internLearningResources[0]?.id ?? '');

  const resources = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return internLearningResources.filter((res) => {
      const catMatch = categoryFilter === 'All' || res.category === categoryFilter;
      const trackMatch = trackFilter === 'All' || res.track === trackFilter;
      const queryMatch =
        !q ||
        res.title.toLowerCase().includes(q) ||
        res.summary.toLowerCase().includes(q) ||
        res.track.toLowerCase().includes(q) ||
        res.category.toLowerCase().includes(q);
      return catMatch && trackMatch && queryMatch;
    });
  }, [internLearningResources, categoryFilter, trackFilter, searchQuery]);

  useEffect(() => {
    if (resources.length > 0 && !resources.some((r) => r.id === selectedId)) {
      setSelectedId(resources[0].id);
    }
  }, [resources, selectedId]);

  const selectedResource = useMemo(
    () => resources.find((r) => r.id === selectedId) ?? resources[0] ?? null,
    [resources, selectedId]
  );

  const handleToggleComplete = (res: LearningResourceItem) => {
    const willComplete = res.progressPercent < 100;
    toggleResourceProgress(res.id);
    showToast(
      willComplete ? 'success' : 'info',
      willComplete
        ? `Marked "${res.title}" as completed (100%).`
        : `Reset completion progress for "${res.title}".`
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Learning Resources"
        subtitle="Tutorials, internal documentation links, coding guidelines, and project setup guides."
        breadcrumbSection="Learning Resources"
        onNavigateDashboard={onNavigateDashboard}
      />

      {/* Search, Track & Category Filters */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="inline-flex flex-wrap items-center p-1 bg-white rounded-lg border border-[#E8E8E5]">
            {CATEGORIES.map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setCategoryFilter(tab)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  categoryFilter === tab
                    ? 'bg-[#101C36] text-white'
                    : 'text-[#68738A] hover:text-[#17233B]'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={trackFilter}
              onChange={(e) => setTrackFilter(e.target.value as TrackFilter)}
              aria-label="Filter by learning track"
              className="h-9 px-3 text-xs bg-white border border-[#E8E8E5] rounded-lg text-[#17233B] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12"
            >
              {TRACKS.map((track) => (
                <option key={track} value={track}>
                  {track === 'All' ? 'All Tracks' : track}
                </option>
              ))}
            </select>

            <div className="relative w-full sm:w-64">
              <Search
                className="w-4 h-4 text-[#68738A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter guides, docs, setup..."
                aria-label="Search learning resources"
                className="w-full h-9 pl-9 pr-8 text-sm bg-white border border-[#E8E8E5] rounded-lg text-[#17233B] placeholder:text-[#68738A] focus:outline-none focus:border-[#3157C8] focus:ring-2 focus:ring-[#3157C8]/12"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#68738A] hover:text-[#17233B] cursor-pointer"
                  aria-label="Clear resource search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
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
                  onClick={() => setSelectedId(res.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedId(res.id);
                    }
                  }}
                  className={`bg-white rounded-xl border p-5 flex flex-col justify-between cursor-pointer transition-all ${
                    isSelected
                      ? 'border-[#3157C8] ring-1 ring-[#3157C8]/20 shadow-[0_6px_18px_rgba(16,28,54,0.05)]'
                      : 'border-[#E8E8E5] hover:border-[#D5D5CF] shadow-[0_1px_2px_rgba(16,28,54,0.03)]'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-[11px] text-[#68738A]">
                      <span className="font-semibold text-[#8B78D8]">{res.category}</span>
                      <span className="font-mono tabular-nums">{res.duration}</span>
                    </div>
                    <div className="mt-2 flex items-start gap-2">
                      <BookOpen className="w-4 h-4 text-[#3157C8] shrink-0 mt-0.5" aria-hidden="true" />
                      <h2 className="text-sm font-semibold text-[#17233B]">{res.title}</h2>
                    </div>
                    <p className="font-support mt-2 text-xs text-[#68738A] leading-relaxed line-clamp-2">
                      {res.summary}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-[#EFEFE9]">
                    <div className="flex items-center justify-between text-[11px] mb-1.5">
                      <span className="text-[#68738A]">{res.track}</span>
                      <span className="font-mono font-semibold text-[#17233B] tabular-nums">
                        {res.progressPercent}%
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-[#F0EFEA] rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-200 ${
                          res.progressPercent === 100 ? 'bg-[#168568]' : 'bg-[#3157C8]'
                        }`}
                        style={{ width: `${res.progressPercent}%` }}
                      />
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {selectedResource && (
            <section className="xl:col-span-5 bg-white rounded-xl border border-[#E8E8E5] p-5 sm:p-6 shadow-[0_1px_2px_rgba(16,28,54,0.03)] space-y-4">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#EFEFE9] text-xs">
                <span className="font-semibold text-[#8B78D8]">
                  {selectedResource.category}
                </span>
                <span className="text-[#68738A] font-mono tabular-nums">
                  {selectedResource.format} · {selectedResource.duration}
                </span>
              </div>

              <div>
                <h2 className="font-display text-base font-semibold text-[#17233B] tracking-[-0.015em]">
                  {selectedResource.title}
                </h2>
                <p className="font-support text-sm text-[#4D5870] mt-2 leading-relaxed">
                  {selectedResource.summary}
                </p>
              </div>

              <div>
                <h3 className="text-xs font-semibold text-[#68738A]">Key Takeaways</h3>
                <ul className="mt-2 space-y-2">
                  {selectedResource.guideHighlights.map((point, idx) => (
                    <li
                      key={`${selectedResource.id}-hl-${idx}`}
                      className="text-xs text-[#17233B] flex items-start gap-2"
                    >
                      <span className="font-mono text-[#3157C8] tabular-nums">
                        {String(idx + 1).padStart(2, '0')}.
                      </span>
                      <span className="font-support leading-relaxed">{point}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-3 border-t border-[#EFEFE9]">
                <div className="text-[11px] font-medium text-[#68738A]">Reference Path / Link</div>
                <div className="mt-1 font-mono text-xs text-[#17233B] bg-[#FAF9F6] border border-[#E8E8E5] rounded-lg px-3 py-2 break-all">
                  {selectedResource.referencePath}
                </div>
              </div>

              <div className="pt-2 flex items-center justify-between gap-3">
                <span className="text-xs text-[#68738A] tabular-nums">
                  Progress: <strong className="font-mono text-[#17233B]">{selectedResource.progressPercent}%</strong>
                </span>
                <button
                  type="button"
                  onClick={() => handleToggleComplete(selectedResource)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    selectedResource.progressPercent === 100
                      ? 'border border-[#E8E8E5] bg-white hover:bg-[#FAF9F6] text-[#17233B]'
                      : 'bg-[#3157C8] hover:bg-[#2646A8] text-white'
                  }`}
                >
                  {selectedResource.progressPercent === 100 ? (
                    <>
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Reset Progress</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Mark Completed</span>
                    </>
                  )}
                </button>
              </div>
            </section>
          )}
        </div>
      ) : (
        <section className="bg-white rounded-xl border border-[#E8E8E5] p-10 text-center shadow-[0_1px_2px_rgba(16,28,54,0.03)]">
          <p className="text-sm font-semibold text-[#17233B]">No resources match your search</p>
          <p className="font-support text-xs text-[#68738A] mt-1">
            Try clearing the search query or selecting &ldquo;All&rdquo; categories.
          </p>
          <button
            type="button"
            onClick={() => {
              setCategoryFilter('All');
              setTrackFilter('All');
              setSearchQuery('');
            }}
            className="mt-3 px-3.5 py-2 rounded-lg border border-[#E8E8E5] bg-white text-xs font-medium text-[#17233B] hover:bg-[#FAF9F6] transition-colors cursor-pointer"
          >
            Reset all filters
          </button>
        </section>
      )}
    </div>
  );
};
