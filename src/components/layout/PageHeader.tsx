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
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-[#64748B] mb-1.5">
          {onNavigateDashboard ? (
            <button
              type="button"
              onClick={onNavigateDashboard}
              className="hover:text-[#0B1530] transition-colors cursor-pointer focus:outline-none focus-visible:underline"
            >
              {breadcrumbRoot}
            </button>
          ) : (
            <span>{breadcrumbRoot}</span>
          )}
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
          <span className="text-[#0B1530] font-medium truncate">{breadcrumbSection}</span>
        </nav>
        <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#0B1530]">
          {title}
        </h1>
        <p className="text-sm text-[#64748B] mt-1 max-w-2xl">
          {subtitle}
        </p>
      </div>
      {actions && (
        <div className="flex items-center gap-2.5 shrink-0">
          {actions}
        </div>
      )}
    </div>
  );
};

export interface SectionNavigateProps {
  onNavigate: (section: PortalSectionId) => void;
}
