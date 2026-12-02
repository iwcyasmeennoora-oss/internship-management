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
  className?: string;
}

const TONE_MAP: Record<StatusTone, { text: string; Icon: React.ComponentType<{ className?: string }> }> = {
  success: { text: 'text-emerald-700', Icon: CheckCircle2 },
  info: { text: 'text-[#2563EB]', Icon: Clock },
  warning: { text: 'text-amber-700', Icon: AlertCircle },
  danger: { text: 'text-rose-700', Icon: AlertCircle },
  neutral: { text: 'text-[#64748B]', Icon: MinusCircle },
};

export const StatusText: React.FC<StatusTextProps> = ({
  label,
  tone = 'neutral',
  className = '',
}) => {
  const { text, Icon } = TONE_MAP[tone];

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${text} ${className}`}>
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
};
