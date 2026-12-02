import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Megaphone } from 'lucide-react';
import { AnnouncementItem } from '../../types/portal';
import { StatusText } from '../common/StatusText';
import { EmptyState, SectionHeader, SurfaceCard } from '../common/SurfaceCard';

interface AnnouncementsCardProps {
  announcements: AnnouncementItem[];
}

export const AnnouncementsCard: React.FC<AnnouncementsCardProps> = ({ announcements }) => {
  const [expandedId, setExpandedId] = useState<string | null>(announcements[0]?.id ?? null);

  return (
    <SurfaceCard className="flex flex-col flex-1">
      <SectionHeader
        title="Important Announcements"
        description="Cohort notices from mentors and program operations"
        action={
          <span className="w-8 h-8 rounded-lg bg-[#F7F8FA] border border-[#E2E6EE] flex items-center justify-center">
            <Megaphone className="w-4 h-4 text-[#6D54CF]" aria-hidden="true" />
          </span>
        }
      />

      {announcements.length > 0 ? (
        <div className="divide-y divide-[#EEF1F6] flex-1">
          {announcements.map((item) => {
            const isExpanded = expandedId === item.id;
            return (
              <div key={item.id} className="py-3.5 first:pt-4 last:pb-1">
                <button
                  type="button"
                  onClick={() => setExpandedId(isExpanded ? null : item.id)}
                  aria-expanded={isExpanded}
                  className="w-full text-left flex items-start justify-between gap-3 cursor-pointer group"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-medium mb-1">
                      <StatusText
                        variant="inline"
                        label={item.priority}
                        tone={item.priority === 'Important' ? 'warning' : 'info'}
                      />
                      <span className="text-[#CBD3E1]" aria-hidden="true">·</span>
                      <span className="text-[#667085] tabular-nums">{item.publishedAt}</span>
                      <span className="text-[#CBD3E1]" aria-hidden="true">·</span>
                      <span className="text-[#667085]">{item.author}</span>
                    </div>
                    <p className="text-sm font-medium text-[#0F1728] group-hover:text-[#2554C7] transition-colors leading-snug">
                      {item.title}
                    </p>
                  </div>
                  {isExpanded ? (
                    <ChevronUp className="w-4 h-4 text-[#667085] shrink-0 mt-1" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-[#667085] shrink-0 mt-1" />
                  )}
                </button>

                <p className="mt-1.5 text-xs text-[#667085] leading-relaxed">
                  {isExpanded ? item.fullMessage : item.excerpt}
                </p>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="mt-4 flex-1 flex items-center">
          <EmptyState
            className="w-full"
            icon={<Megaphone className="w-5 h-5 text-[#667085]" />}
            title="No announcements"
            description="Cohort notices from mentors and program operations will appear here."
          />
        </div>
      )}
    </SurfaceCard>
  );
};
