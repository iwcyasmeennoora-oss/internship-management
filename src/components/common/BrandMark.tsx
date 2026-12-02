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
      className="flex items-center gap-3 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] rounded-lg px-1 py-1 group cursor-pointer"
      aria-label="VIRELEO Internship Portal Home"
    >
      <div className="w-9 h-9 rounded-lg bg-[#111C36] border border-white/10 flex items-center justify-center shrink-0 transition-colors group-hover:border-[#2563EB]/60">
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path
            d="M4 5.5L10.8 19H13.2L20 5.5H16.6L12 15.1L7.4 5.5H4Z"
            fill="#FFFFFF"
          />
          <path
            d="M10.8 5.5L12 8.2L13.2 5.5H10.8Z"
            fill="#2563EB"
          />
          <rect x="9.5" y="19" width="5" height="1.5" rx="0.75" fill="#6D43E8" />
        </svg>
      </div>
      {!collapsed && (
        <div className="min-w-0">
          <div className="font-[var(--font-display)] text-[15px] font-bold tracking-[0.06em] text-white leading-tight whitespace-nowrap">
            VIRELEO
          </div>
          <div className="text-[11px] font-medium text-slate-400 leading-tight mt-0.5 whitespace-nowrap">
            Internship Portal
          </div>
        </div>
      )}
    </button>
  );
};
