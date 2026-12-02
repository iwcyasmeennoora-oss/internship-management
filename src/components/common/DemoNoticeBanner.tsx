import React from 'react';
import { Info } from 'lucide-react';

interface DemoNoticeBannerProps {
  message: string;
}

export const DemoNoticeBanner: React.FC<DemoNoticeBannerProps> = ({ message }) => {
  return (
    <div
      role="status"
      className="rounded-xl bg-white border border-slate-200/90 px-4 py-3 flex items-start gap-3 text-xs text-[#64748B] shadow-[0_1px_2px_rgba(11,21,48,0.03)]"
    >
      <Info className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" aria-hidden="true" />
      <p className="leading-relaxed">
        <span className="font-semibold text-[#0B1530]">Frontend Demonstration Mode: </span>
        {message}
      </p>
    </div>
  );
};
