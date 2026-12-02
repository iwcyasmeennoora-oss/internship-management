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
    text: 'text-[#168568]',
    badgeBg: 'bg-[#168568]/[0.08]',
    badgeBorder: 'border-[#168568]/22',
    Icon: CheckCircle2,
  },
  info: {
    text: 'text-[#3157C8]',
    badgeBg: 'bg-[#3157C8]/[0.08]',
    badgeBorder: 'border-[#3157C8]/22',
    Icon: Clock,
  },
  warning: {
    text: 'text-[#A87224]',
    badgeBg: 'bg-[#C58A36]/[0.10]',
    badgeBorder: 'border-[#C58A36]/25',
    Icon: AlertCircle,
  },
  danger: {
    text: 'text-[#B54147]',
    badgeBg: 'bg-[#C44F55]/[0.08]',
    badgeBorder: 'border-[#C44F55]/22',
    Icon: AlertCircle,
  },
  neutral: {
    text: 'text-[#68738A]',
    badgeBg: 'bg-[#F5F4F0]',
    badgeBorder: 'border-[#E8E8E5]',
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
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md border text-xs font-medium whitespace-nowrap ${text} ${badgeBg} ${badgeBorder} ${className}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
};
