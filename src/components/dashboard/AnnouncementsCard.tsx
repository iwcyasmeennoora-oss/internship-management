import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Megaphone } from 'lucide-react';
import { AnnouncementItem } from '../../types/portal';
import { StatusText } from '../common/StatusText';
import { EmptyState } from '../common/SurfaceCard';

interface AnnouncementsCardProps {
  announcements: AnnouncementItem[];
}

export const AnnouncementsCard: React.FC<AnnouncementsCardProps> = ({ announcements }) => {
  const [expandedId, setExpandedId] = useState<string | null>(announcements[0]?.id ?? null);

  return (
    <section aria-label="Cohort announcements" className="flex flex-col">
      {/* Unboxed Editorial Header */}
      <div className="flex items-end justify-between gap-3 pb-3 border-b border-[#DEDED8]">
        <div className="min-w-0">
          <h2 className="font-display text-[15px] font-semibold tracking-[-0.01em] text-[#17233B]">
            Cohort Notices
          </h2>
          <p className="font-support mt-0.5 text-xs text-[#68738A]">
            Updates from mentors and program operations
          </p>
        </div>
        <span className="text-[11px] font-mono tabular-nums text-[#68738A] shrink-0">
          {announcements.length} {announcements.length === 1 ? 'notice' : 'notices'}
        </span>
      </div>

      {announcements.length > 0 ? (
        <div className="divide-y divide-[#E4E4DE]">
          {announcements.map((item) => {
            const isExpanded = expandedId === item.id;
            return (
              <div
                key={item.id}
                className="py-3.5 px-2.5 -mx-2.5 rounded-md hover:bg-white/70 transition-colors"
              >
                <button
                  type="button"
                  onClick={() => setExpandedId(isExpanded ? null : item.id)}
                  aria-expanded={isExpanded}
                  className="w-full text-left flex items-start justify-between gap-3 cursor-pointer group"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-medium mb-1">
                      <StatusText
                        variant="inline"
                        label={item.priority}
                        tone={item.priority === 'Important' ? 'warning' : 'info'}
                      />
                      <span className="text-[#CECEC7]" aria-hidden="true">·</span>
                      <span className="font-mono text-[#68738A] tabular-nums">
                        {item.publishedAt}
                      </span>
                      <span className="text-[#CECEC7]" aria-hidden="true">·</span>
                      <span className="text-[#68738A]">{item.author}</span>
                    </div>
                    <p className="text-sm font-medium text-[#17233B] group-hover:text-[#3157C8] transition-colors leading-snug">
                      {item.title}
                    </p>
                  </div>
                  {isExpanded ? (
                    <ChevronUp className="w-4 h-4 text-[#68738A] shrink-0 mt-1" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-[#68738A] shrink-0 mt-1" />
                  )}
                </button>

                <p className="font-support mt-1.5 text-xs text-[#68738A] leading-relaxed">
                  {isExpanded ? item.fullMessage : item.excerpt}
                </p>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="mt-4">
          <EmptyState
            className="w-full"
            icon={<Megaphone className="w-5 h-5 text-[#68738A]" />}
            title="No announcements"
            description="Cohort notices from mentors and program operations will appear here."
          />
        </div>
      )}
    </section>
  );
};
