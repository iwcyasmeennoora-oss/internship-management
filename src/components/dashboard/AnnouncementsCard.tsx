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
          <span className="w-8 h-8 rounded-lg bg-[#F5F4F0] border border-[#E8E8E5] flex items-center justify-center">
            <Megaphone className="w-4 h-4 text-[#8B78D8]" aria-hidden="true" />
          </span>
        }
      />

      {announcements.length > 0 ? (
        <div className="divide-y divide-[#EFEFE9] flex-1">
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
                      <span className="text-[#D2D4CE]" aria-hidden="true">·</span>
                      <span className="text-[#68738A] tabular-nums">{item.publishedAt}</span>
                      <span className="text-[#D2D4CE]" aria-hidden="true">·</span>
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
        <div className="mt-4 flex-1 flex items-center">
          <EmptyState
            className="w-full"
            icon={<Megaphone className="w-5 h-5 text-[#68738A]" />}
            title="No announcements"
            description="Cohort notices from mentors and program operations will appear here."
          />
        </div>
      )}
    </SurfaceCard>
  );
};
