import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Loader2,
  PauseCircle,
  Ticket,
} from 'lucide-react';
import { VoucherStatus } from '../types/voucher';

interface StatusIndicatorProps {
  status: VoucherStatus;
}

const STATUS_CONFIG: Record<
  VoucherStatus,
  {
    label: string;
    textClass: string;
    icon: typeof CheckCircle2;
  }
> = {
  active: {
    label: 'نشط',
    textClass: 'text-[#0F766E]',
    icon: CheckCircle2,
  },
  reserved: {
    label: 'محجوز',
    textClass: 'text-[#0B1D35]',
    icon: PauseCircle,
  },
  available: {
    label: 'متاح',
    textClass: 'text-[#B45309]',
    icon: Ticket,
  },
  activating: {
    label: 'قيد التفعيل',
    textClass: 'text-[#0369A1]',
    icon: Loader2,
  },
  used: {
    label: 'مستخدم',
    textClass: 'text-slate-500',
    icon: AlertCircle,
  },
  expired: {
    label: 'منتهي',
    textClass: 'text-rose-700',
    icon: Clock,
  },
};

export function StatusIndicator({ status }: StatusIndicatorProps) {
  const cfg = STATUS_CONFIG[status];
  const Icon = cfg.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-bold whitespace-nowrap shrink-0 ${cfg.textClass}`}
    >
      <Icon
        className={`w-4 h-4 shrink-0 ${status === 'activating' ? 'animate-spin' : ''}`}
        aria-hidden="true"
      />
      <span>{cfg.label}</span>
    </span>
  );
}

export function getStatusLabelAr(status: VoucherStatus): string {
  return STATUS_CONFIG[status].label;
}
