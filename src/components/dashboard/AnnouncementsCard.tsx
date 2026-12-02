import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Megaphone } from 'lucide-react';
import { AnnouncementItem } from '../../types/portal';

interface AnnouncementsCardProps {
  announcements: AnnouncementItem[];
}

export const AnnouncementsCard: React.FC<AnnouncementsCardProps> = ({ announcements }) => {
  const [expandedId, setExpandedId] = useState<string | null>(announcements[0]?.id ?? null);

  return (
    <section className="bg-white rounded-xl border border-slate-200/90 p-5 sm:p-6 shadow-[0_1px_2px_rgba(11,21,48,0.04)] flex flex-col">
      <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-100">
        <div>
          <h3 className="text-base font-semibold text-[#0B1530]">Important Announcements</h3>
          <p className="text-xs text-[#64748B] mt-0.5">
            Cohort notices from mentors and program operations
          </p>
        </div>
        <Megaphone className="w-4 h-4 text-[#6D43E8] shrink-0" aria-hidden="true" />
      </div>

      <div className="divide-y divide-slate-100 flex-1">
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
                  <div className="flex flex-wrap items-center gap-x-2 text-[11px] font-medium mb-1">
                    <span className={item.priority === 'Important' ? 'text-[#6D43E8]' : 'text-[#2563EB]'}>
                      {item.priority}
                    </span>
                    <span className="text-slate-300" aria-hidden="true">·</span>
                    <span className="text-[#64748B] tabular-nums">{item.publishedAt}</span>
                    <span className="text-slate-300" aria-hidden="true">·</span>
                    <span className="text-[#64748B]">{item.author}</span>
                  </div>
                  <p className="text-sm font-medium text-[#0B1530] group-hover:text-[#2563EB] transition-colors">
                    {item.title}
                  </p>
                </div>
                {isExpanded ? (
                  <ChevronUp className="w-4 h-4 text-[#64748B] shrink-0 mt-1" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-[#64748B] shrink-0 mt-1" />
                )}
              </button>

              <p className="mt-1.5 text-xs text-[#64748B] leading-relaxed">
                {isExpanded ? item.fullMessage : item.excerpt}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
};
