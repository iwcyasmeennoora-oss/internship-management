import React from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  MinusCircle,
} from 'lucide-react';

export type StatusTone = 'success' | 'info' | 'warning' | 'danger' | 'neutral';

interface StatusTextProps {
  label: string;
  tone?: StatusTone;
  variant?: 'inline' | 'badge';
  className?: string;
}

const TONE_MAP: Record<
  StatusTone,
  { text: string; badgeBg: string; badgeBorder: string; Icon: React.ComponentType<{ className?: string }> }
> = {
  success: {
    text: 'text-[#127A5A]',
    badgeBg: 'bg-[#127A5A]/[0.07]',
    badgeBorder: 'border-[#127A5A]/22',
    Icon: CheckCircle2,
  },
  info: {
    text: 'text-[#2554C7]',
    badgeBg: 'bg-[#2554C7]/[0.07]',
    badgeBorder: 'border-[#2554C7]/22',
    Icon: Clock,
  },
  warning: {
    text: 'text-[#9C5B11]',
    badgeBg: 'bg-[#B46914]/[0.08]',
    badgeBorder: 'border-[#B46914]/25',
    Icon: AlertCircle,
  },
  danger: {
    text: 'text-[#B43232]',
    badgeBg: 'bg-[#C23B3B]/[0.07]',
    badgeBorder: 'border-[#C23B3B]/22',
    Icon: AlertCircle,
  },
  neutral: {
    text: 'text-[#667085]',
    badgeBg: 'bg-[#F3F5F9]',
    badgeBorder: 'border-[#E2E6EE]',
    Icon: MinusCircle,
  },
};

export const StatusText: React.FC<StatusTextProps> = ({
  label,
  tone = 'neutral',
  variant = 'badge',
  className = '',
}) => {
  const { text, badgeBg, badgeBorder, Icon } = TONE_MAP[tone];

  if (variant === 'inline') {
    return (
      <span
        className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${text} ${className}`}
      >
        <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>{label}</span>
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border text-xs font-medium whitespace-nowrap ${text} ${badgeBg} ${badgeBorder} ${className}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
};
