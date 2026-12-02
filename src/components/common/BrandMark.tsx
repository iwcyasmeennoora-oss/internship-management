import React from 'react';

interface BrandMarkProps {
  collapsed?: boolean;
  onClick?: () => void;
  tone?: 'light' | 'dark';
}

export const BrandMark: React.FC<BrandMarkProps> = ({
  collapsed = false,
  onClick,
  tone = 'light',
}) => {
  const isDark = tone === 'dark';

  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center gap-3 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3157C8] rounded-lg px-1 py-1 group cursor-pointer"
      aria-label="VIRELEO Internship Portal Home"
    >
      <div
        className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
          isDark
            ? 'bg-white/[0.08] border border-white/[0.14] group-hover:border-[#8B78D8]/60'
            : 'bg-white border border-[#E8E8E5] shadow-[0_1px_2px_rgba(16,28,54,0.05)] group-hover:border-[#3157C8]/50'
        }`}
      >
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
            fill={isDark ? '#FFFFFF' : '#101C36'}
          />
          <path d="M10.7 5.5L12 8.4L13.3 5.5H10.7Z" fill={isDark ? '#8B78D8' : '#3157C8'} />
          <rect
            x="9"
            y="19.5"
            width="6"
            height="1.5"
            rx="0.75"
            fill={isDark ? '#3157C8' : '#8B78D8'}
          />
        </svg>
      </div>
      {!collapsed && (
        <div className="min-w-0">
          <div
            className={`font-display text-[15px] font-bold tracking-[0.08em] leading-tight whitespace-nowrap ${
              isDark ? 'text-white' : 'text-[#17233B]'
            }`}
          >
            VIRELEO
          </div>
          <div
            className={`text-[11px] font-medium leading-tight mt-0.5 whitespace-nowrap ${
              isDark ? 'text-[#9BA6BE]' : 'text-[#68738A]'
            }`}
          >
            Internship Platform
          </div>
        </div>
      )}
    </button>
  );
};
