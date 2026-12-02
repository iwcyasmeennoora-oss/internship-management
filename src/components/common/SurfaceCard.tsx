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
      className={`bg-white rounded-xl border border-[#E8E8E5] shadow-[0_1px_2px_rgba(16,28,54,0.03)] ${padClass} ${className}`}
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
      className={`flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-4 border-b border-[#EFEFE9] ${className}`}
    >
      <div className="min-w-0">
        <h3 className="font-display text-[15.5px] font-semibold text-[#17233B] tracking-[-0.015em]">
          {title}
        </h3>
        {description && (
          <p className="font-support text-xs text-[#68738A] mt-0.5 leading-relaxed">
            {description}
          </p>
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
  progressColorClass = 'bg-[#3157C8]',
  variant = 'standard',
  onClick,
  className = '',
}) => {
  const isFeatured = variant === 'featured';
  const baseClass = isFeatured
    ? 'bg-gradient-to-br from-[#FAF9F6] via-white to-[#F4F6FC] border-[#D7DFEE] text-[#17233B] hover:border-[#3157C8]/45 hover:shadow-[0_6px_18px_rgba(16,28,54,0.06)] shadow-[0_1px_2px_rgba(16,28,54,0.03)]'
    : 'bg-white border-[#E8E8E5] text-[#17233B] hover:border-[#D5D5CF] hover:shadow-[0_6px_18px_rgba(16,28,54,0.05)] shadow-[0_1px_2px_rgba(16,28,54,0.03)]';

  const resolvedIconWrapper =
    iconWrapperClass ??
    (isFeatured
      ? 'bg-[#3157C8]/[0.08] border border-[#3157C8]/20'
      : 'bg-[#F5F4F0] border border-[#E8E8E5]');

  const content = (
    <>
      <div>
        <div className="flex items-center justify-between gap-2.5">
          <span className="text-[11.5px] font-semibold tracking-[0.02em] text-[#68738A]">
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
            <span className="text-[30px] sm:text-[32px] leading-none font-semibold tracking-[-0.03em] font-mono text-[#17233B]">
              {value}
            </span>
            {subValue && (
              <span className="text-xs font-mono font-medium text-[#68738A]">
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
          <div className="w-full h-1.5 rounded-full overflow-hidden bg-[#F0EFEA]">
            <div
              className={`h-full rounded-full transition-all duration-200 ${progressColorClass}`}
              style={{ width: `${Math.max(0, Math.min(100, progressPercent))}%` }}
            />
          </div>
        ) : null}

        {footer && (
          <div className="mt-2.5 font-support text-xs tabular-nums text-[#68738A]">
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
        className={`w-full text-left rounded-xl border p-5 transition-all duration-150 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3157C8] flex flex-col justify-between ${baseClass} ${className}`}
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
        <div className="mt-4 pt-3.5 border-t border-[#EFEFE9] flex flex-wrap items-center justify-between gap-2 text-xs">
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
      className={`rounded-xl border border-dashed border-[#DCDCD6] bg-[#FAF9F6] px-6 py-8 text-center flex flex-col items-center justify-center ${className}`}
    >
      {icon && (
        <div className="w-10 h-10 rounded-lg bg-white border border-[#E8E8E5] flex items-center justify-center text-[#68738A] mb-3">
          {icon}
        </div>
      )}
      <p className="text-sm font-semibold text-[#17233B]">{title}</p>
      <p className="font-support text-xs text-[#68738A] mt-1 max-w-sm leading-relaxed">
        {description}
      </p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
};

interface ActionButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'navy' | 'secondary' | 'violet';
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
      ? 'bg-[#3157C8] hover:bg-[#2646A8] text-white border border-transparent'
      : variant === 'navy'
        ? 'bg-[#101C36] hover:bg-[#192A4F] text-white border border-[#101C36]'
        : variant === 'violet'
          ? 'bg-[#8B78D8] hover:bg-[#7764C6] text-white border border-transparent'
          : 'bg-white hover:bg-[#F5F4F0] text-[#17233B] border border-[#E8E8E5]';

  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3157C8] disabled:opacity-50 disabled:cursor-not-allowed ${sizeClass} ${variantClass} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
};
