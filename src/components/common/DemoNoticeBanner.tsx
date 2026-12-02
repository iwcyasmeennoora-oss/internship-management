import React from 'react';
import { Info } from 'lucide-react';

interface DemoNoticeBannerProps {
  message: string;
}

export const DemoNoticeBanner: React.FC<DemoNoticeBannerProps> = ({ message }) => {
  return (
    <div
      role="status"
      className="rounded-xl bg-white/85 border border-[#E2E6EE] px-4 py-2.5 flex items-start gap-3 text-xs text-[#667085]"
    >
      <Info className="w-4 h-4 text-[#2554C7] shrink-0 mt-0.5" aria-hidden="true" />
      <p className="leading-relaxed">
        <span className="font-semibold text-[#0F1728]">Demo Workspace: </span>
        {message}
      </p>
    </div>
  );
};
