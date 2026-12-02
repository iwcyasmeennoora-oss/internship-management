import React from 'react';

interface BrandMarkProps {
  collapsed?: boolean;
  onClick?: () => void;
}

export const BrandMark: React.FC<BrandMarkProps> = ({ collapsed = false, onClick }) => {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center gap-3 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2554C7] rounded-lg px-1 py-1 group cursor-pointer"
      aria-label="VIRELEO Internship Portal Home"
    >
      <div className="w-9 h-9 rounded-lg bg-white border border-[#E2E6EE] shadow-[0_1px_2px_rgba(15,23,40,0.05)] flex items-center justify-center shrink-0 transition-colors group-hover:border-[#2554C7]/50">
        <svg
          width="19"
          height="19"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path
            d="M4.5 5.5L10.8 18.5H13.2L19.5 5.5H16.2L12 14.5L7.8 5.5H4.5Z"
            fill="#0F1B38"
          />
          <path d="M10.7 5.5L12 8.4L13.3 5.5H10.7Z" fill="#2554C7" />
          <rect x="9" y="19.5" width="6" height="1.5" rx="0.75" fill="#6D54CF" />
        </svg>
      </div>
      {!collapsed && (
        <div className="min-w-0">
          <div className="font-display text-[15px] font-bold tracking-[0.06em] text-[#0F1728] leading-tight whitespace-nowrap">
            VIRELEO
          </div>
          <div className="text-[11px] font-medium text-[#667085] leading-tight mt-0.5 whitespace-nowrap">
            Internship Platform
          </div>
        </div>
      )}
    </button>
  );
};
