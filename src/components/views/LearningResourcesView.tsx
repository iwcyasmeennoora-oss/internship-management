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
          <div className="inline-flex flex-wrap items-center p-1 bg-white rounded-lg border border-[#E2E6EE]">
            {CATEGORIES.map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setCategoryFilter(tab)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  categoryFilter === tab
                    ? 'bg-[#0F1B38] text-white'
                    : 'text-[#667085] hover:text-[#0F1728]'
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
              className="h-9 px-3 text-xs bg-white border border-[#E2E6EE] rounded-lg text-[#0F1728] focus:outline-none focus:border-[#2554C7] focus:ring-2 focus:ring-[#2554C7]/12"
            >
              {TRACKS.map((track) => (
                <option key={track} value={track}>
                  {track === 'All' ? 'All Tracks' : track}
                </option>
              ))}
            </select>

            <div className="relative w-full sm:w-64">
              <Search
                className="w-4 h-4 text-[#8A94A6] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter guides, docs, setup..."
                aria-label="Search learning resources"
                className="w-full h-9 pl-9 pr-8 text-sm bg-white border border-[#E2E6EE] rounded-lg text-[#0F1728] placeholder:text-[#8A94A6] focus:outline-none focus:border-[#2554C7] focus:ring-2 focus:ring-[#2554C7]/12"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#667085] hover:text-[#0F1728] cursor-pointer"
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
                  className={`bg-white rounded-xl border p-5 shadow-[0_1px_2px_rgba(15,23,40,0.03)] flex flex-col justify-between cursor-pointer transition-colors ${
                    isSelected
                      ? 'border-[#2554C7] ring-1 ring-[#2554C7]/20'
                      : 'border-[#E2E6EE] hover:border-[#C9D2E3]'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-[11px] text-[#667085]">
                      <span className="font-semibold text-[#6D54CF]">{res.category}</span>
                      <span className="font-mono tabular-nums">{res.duration}</span>
                    </div>
                    <div className="mt-2 flex items-start gap-2">
                      <BookOpen className="w-4 h-4 text-[#2554C7] shrink-0 mt-0.5" aria-hidden="true" />
                      <h2 className="text-sm font-semibold text-[#0F1728]">{res.title}</h2>
                    </div>
                    <p className="mt-2 text-xs text-[#667085] leading-relaxed line-clamp-2">
                      {res.summary}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-[#EEF1F6]">
                    <div className="flex items-center justify-between text-[11px] mb-1.5">
                      <span className="text-[#667085]">{res.track}</span>
                      <span className="font-mono font-semibold text-[#0F1728] tabular-nums">
                        {res.progressPercent}%
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-[#F1F4F9] rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          res.progressPercent === 100 ? 'bg-[#127A5A]' : 'bg-[#2554C7]'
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
            <section className="xl:col-span-5 bg-white rounded-xl border border-[#E2E6EE] p-5 sm:p-6 shadow-[0_1px_2px_rgba(15,23,40,0.03)] space-y-4">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#EEF1F6] text-xs">
                <span className="font-semibold text-[#6D54CF]">
                  {selectedResource.category}
                </span>
                <span className="text-[#667085] font-mono tabular-nums">
                  {selectedResource.format} · {selectedResource.duration}
                </span>
              </div>

              <div>
                <h2 className="font-display text-base font-semibold text-[#0F1728]">
                  {selectedResource.title}
                </h2>
                <p className="text-sm text-[#344054] mt-2 leading-relaxed">
                  {selectedResource.summary}
                </p>
              </div>

              <div>
                <h3 className="text-xs font-semibold text-[#667085]">Key Takeaways</h3>
                <ul className="mt-2 space-y-2">
                  {selectedResource.guideHighlights.map((point, idx) => (
                    <li
                      key={`${selectedResource.id}-hl-${idx}`}
                      className="text-xs text-[#0F1728] flex items-start gap-2"
                    >
                      <span className="font-mono text-[#2554C7] tabular-nums">
                        {String(idx + 1).padStart(2, '0')}.
                      </span>
                      <span className="leading-relaxed">{point}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-3 border-t border-[#EEF1F6]">
                <div className="text-[11px] text-[#667085]">Reference Path / Link</div>
                <div className="mt-1 font-mono text-xs text-[#0F1728] bg-[#F7F8FA] border border-[#E2E6EE] rounded-lg px-3 py-2 break-all">
                  {selectedResource.referencePath}
                </div>
              </div>

              <div className="pt-2 flex items-center justify-between gap-3">
                <span className="text-xs text-[#667085] tabular-nums">
                  Progress: <strong className="font-mono text-[#0F1728]">{selectedResource.progressPercent}%</strong>
                </span>
                <button
                  type="button"
                  onClick={() => handleToggleComplete(selectedResource)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    selectedResource.progressPercent === 100
                      ? 'border border-[#E2E6EE] bg-white hover:bg-[#F7F8FA] text-[#0F1728]'
                      : 'bg-[#2554C7] hover:bg-[#1D44A6] text-white'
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
        <section className="bg-white rounded-xl border border-[#E2E6EE] p-10 text-center">
          <p className="text-sm font-semibold text-[#0F1728]">No resources match your search</p>
          <p className="text-xs text-[#667085] mt-1">
            Try clearing the search query or selecting &ldquo;All&rdquo; categories.
          </p>
          <button
            type="button"
            onClick={() => {
              setCategoryFilter('All');
              setTrackFilter('All');
              setSearchQuery('');
            }}
            className="mt-3 px-3.5 py-2 rounded-lg border border-[#E2E6EE] text-xs font-medium text-[#0F1728] hover:bg-[#F7F8FA] cursor-pointer"
          >
            Reset all filters
          </button>
        </section>
      )}
    </div>
  );
};
