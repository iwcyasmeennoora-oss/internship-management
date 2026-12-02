import React from 'react';
import { ChevronRight } from 'lucide-react';
import { PortalSectionId } from '../../types/portal';

interface PageHeaderProps {
  title: string;
  subtitle: string;
  breadcrumbSection: string;
  breadcrumbRoot?: string;
  onNavigateDashboard?: () => void;
  actions?: React.ReactNode;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  subtitle,
  breadcrumbSection,
  breadcrumbRoot = 'VIRELEO',
  onNavigateDashboard,
  actions,
}) => {
  return (
    <div className="mb-6 pb-5 border-b border-[#E2E6EE] flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-[#667085] mb-1.5">
          {onNavigateDashboard ? (
            <button
              type="button"
              onClick={onNavigateDashboard}
              className="font-medium hover:text-[#0F1728] transition-colors cursor-pointer focus:outline-none focus-visible:underline"
            >
              {breadcrumbRoot}
            </button>
          ) : (
            <span className="font-medium">{breadcrumbRoot}</span>
          )}
          <ChevronRight className="w-3.5 h-3.5 text-[#98A2B3]" aria-hidden="true" />
          <span className="text-[#0F1728] font-medium truncate">{breadcrumbSection}</span>
        </nav>
        <h1 className="font-display text-[23px] sm:text-[26px] font-semibold tracking-[-0.025em] leading-tight text-[#0F1728]">
          {title}
        </h1>
        <p className="text-sm text-[#667085] mt-1.5 max-w-2xl leading-relaxed">
          {subtitle}
        </p>
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto sm:shrink-0">
          {actions}
        </div>
      )}
    </div>
  );
};

export interface SectionNavigateProps {
  onNavigate: (section: PortalSectionId) => void;
}
