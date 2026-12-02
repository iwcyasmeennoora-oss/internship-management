import React from 'react';

interface SurfaceCardProps {
  children: React.ReactNode;
  className?: string;
  padding?: 'none' | 'compact' | 'default';
}

export const SurfaceCard: React.FC<SurfaceCardProps> = ({
  children,
  className = '',
  padding = 'default',
}) => {
  const padClass =
    padding === 'none'
      ? ''
      : padding === 'compact'
        ? 'p-4 sm:p-5'
        : 'p-5 sm:p-6';

  return (
    <section
      className={`bg-white rounded-xl border border-[#E2E6EE] shadow-[0_1px_2px_rgba(15,23,40,0.03)] ${padClass} ${className}`}
    >
      {children}
    </section>
  );
};

interface SectionHeaderProps {
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

export const SectionHeader: React.FC<SectionHeaderProps> = ({
  title,
  description,
  action,
  className = '',
}) => {
  return (
    <div
      className={`flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-4 border-b border-[#EEF1F6] ${className}`}
    >
      <div className="min-w-0">
        <h3 className="font-display text-[15.5px] font-semibold text-[#0F1728] tracking-[-0.015em]">
          {title}
        </h3>
        {description && (
          <p className="text-xs text-[#667085] mt-0.5 leading-relaxed">{description}</p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
};

interface KpiCardProps {
  label: string;
  value: React.ReactNode;
  subValue?: React.ReactNode;
  footer?: React.ReactNode;
  status?: React.ReactNode;
  icon?: React.ReactNode;
  iconWrapperClass?: string;
  indicator?: React.ReactNode;
  progressPercent?: number;
  progressColorClass?: string;
  variant?: 'featured' | 'standard';
  onClick?: () => void;
  className?: string;
}

export const KpiCard: React.FC<KpiCardProps> = ({
  label,
  value,
  subValue,
  footer,
  status,
  icon,
  iconWrapperClass,
  indicator,
  progressPercent,
  progressColorClass = 'bg-[#2554C7]',
  variant = 'standard',
  onClick,
  className = '',
}) => {
  const isFeatured = variant === 'featured';
  const baseClass = isFeatured
    ? 'bg-gradient-to-br from-[#F4F7FC] via-white to-white border-[#D6E0F5] text-[#0F1728] hover:border-[#B6C7EE] hover:shadow-[0_4px_14px_rgba(37,84,199,0.08)] shadow-[0_1px_2px_rgba(15,23,40,0.03)]'
    : 'bg-white border-[#E2E6EE] text-[#0F1728] hover:border-[#C9D2E3] hover:shadow-[0_4px_14px_rgba(15,23,40,0.05)] shadow-[0_1px_2px_rgba(15,23,40,0.03)]';

  const resolvedIconWrapper =
    iconWrapperClass ??
    (isFeatured
      ? 'bg-[#2554C7]/[0.08] border border-[#2554C7]/20'
      : 'bg-[#F7F8FA] border border-[#E2E6EE]');

  const content = (
    <>
      <div>
        <div className="flex items-center justify-between gap-2.5">
          <span className="text-[11.5px] font-semibold uppercase tracking-[0.04em] text-[#667085]">
            {label}
          </span>
          {icon && (
            <span
              className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${resolvedIconWrapper}`}
              aria-hidden="true"
            >
              {icon}
            </span>
          )}
        </div>

        <div className="mt-3.5 flex items-baseline justify-between gap-2">
          <div className="flex items-baseline gap-1.5 tabular-nums">
            <span className="text-[30px] sm:text-[32px] leading-none font-semibold tracking-[-0.03em] font-mono text-[#0F1728]">
              {value}
            </span>
            {subValue && (
              <span className="text-xs font-mono font-medium text-[#667085]">
                {subValue}
              </span>
            )}
          </div>
          {status && <div className="shrink-0">{status}</div>}
        </div>
      </div>

      <div className="mt-4">
        {indicator ? (
          indicator
        ) : typeof progressPercent === 'number' ? (
          <div className="w-full h-1.5 rounded-full overflow-hidden bg-[#F1F4F9]">
            <div
              className={`h-full rounded-full transition-all duration-200 ${progressColorClass}`}
              style={{ width: `${Math.max(0, Math.min(100, progressPercent))}%` }}
            />
          </div>
        ) : null}

        {footer && (
          <div className="mt-2.5 text-xs tabular-nums text-[#667085]">
            {footer}
          </div>
        )}
      </div>
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={`w-full text-left rounded-xl border p-5 transition-all duration-150 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2554C7] flex flex-col justify-between ${baseClass} ${className}`}
      >
        {content}
      </button>
    );
  }

  return (
    <div
      className={`rounded-xl border p-5 flex flex-col justify-between ${baseClass} ${className}`}
    >
      {content}
    </div>
  );
};

interface ChartContainerProps {
  title: string;
  subtitle?: string;
  headerAction?: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export const ChartContainer: React.FC<ChartContainerProps> = ({
  title,
  subtitle,
  headerAction,
  footer,
  children,
  className = '',
}) => {
  return (
    <SurfaceCard className={`flex flex-col ${className}`}>
      <SectionHeader title={title} description={subtitle} action={headerAction} />
      <div className="flex-1 flex flex-col">{children}</div>
      {footer && (
        <div className="mt-4 pt-3.5 border-t border-[#EEF1F6] flex flex-wrap items-center justify-between gap-2 text-xs">
          {footer}
        </div>
      )}
    </SurfaceCard>
  );
};

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  action,
  className = '',
}) => {
  return (
    <div
      className={`rounded-xl border border-dashed border-[#D8DFE9] bg-[#F7F8FA]/80 px-6 py-8 text-center flex flex-col items-center justify-center ${className}`}
    >
      {icon && (
        <div className="w-10 h-10 rounded-lg bg-white border border-[#E2E6EE] flex items-center justify-center text-[#667085] mb-3">
          {icon}
        </div>
      )}
      <p className="text-sm font-semibold text-[#0F1728]">{title}</p>
      <p className="text-xs text-[#667085] mt-1 max-w-sm leading-relaxed">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
};

interface ActionButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'navy' | 'secondary';
  size?: 'sm' | 'md';
}

export const ActionButton: React.FC<ActionButtonProps> = ({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  type = 'button',
  ...rest
}) => {
  const sizeClass =
    size === 'sm' ? 'px-3 py-1.5 text-xs' : 'px-4 py-2 text-xs sm:text-sm';
  const variantClass =
    variant === 'primary'
      ? 'bg-[#2554C7] hover:bg-[#1D44A6] text-white border border-transparent'
      : variant === 'navy'
        ? 'bg-[#0F1B38] hover:bg-[#1A2B52] text-white border border-[#0F1B38]'
        : 'bg-white hover:bg-[#F7F8FA] text-[#0F1728] border border-[#E2E6EE]';

  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2554C7] ${sizeClass} ${variantClass} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
};
