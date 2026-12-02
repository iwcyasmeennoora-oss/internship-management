import React from 'react';
import { Info } from 'lucide-react';

interface DemoNoticeBannerProps {
  message: string;
}

export const DemoNoticeBanner: React.FC<DemoNoticeBannerProps> = ({ message }) => {
  return (
    <div
      role="status"
      className="rounded-lg bg-[#FAF9F6] border border-[#E8E8E5] px-3.5 py-2 flex items-start gap-2.5 text-xs text-[#68738A]"
    >
      <Info className="w-3.5 h-3.5 text-[#3157C8] shrink-0 mt-0.5" aria-hidden="true" />
      <p className="font-support leading-relaxed">
        <span className="font-semibold text-[#17233B]">Demo Workspace · </span>
        {message}
      </p>
    </div>
  );
};
