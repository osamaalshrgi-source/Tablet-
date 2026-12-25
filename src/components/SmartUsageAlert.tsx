import { ArrowUpRight, BellRing, Play, RefreshCw, X } from 'lucide-react';
import { Voucher, YemenCity } from '../types/voucher';
import { formatRemainingTimeAr, formatYer, HighUsageAlert } from '../utils/voucherEngine';

interface SmartUsageAlertProps {
  alert: HighUsageAlert;
  onQuickRenew: (packageId: string, city: YemenCity, sourceCode: string) => void;
  onActivateStandby: (voucher: Voucher) => void;
  onDismiss: (voucherId: string) => void;
}

export function SmartUsageAlert({
  alert,
  onQuickRenew,
  onActivateStandby,
  onDismiss,
}: SmartUsageAlertProps) {
  return (
    <section
      role="alert"
      aria-live="polite"
      data-testid="smart-usage-alert"
      className="max-w-6xl w-full mx-auto px-4 sm:px-6 pt-4"
    >
      <div className="rounded-2xl bg-amber-50 border border-amber-300 p-4 sm:p-5 shadow-sm">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-900 flex items-center justify-center shrink-0">
              <BellRing className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-sm sm:text-base font-extrabold text-[#0B1D35]">
                  {alert.headline}
                </h2>
                <span className="font-mono text-xs font-bold text-amber-900 bg-amber-200/70 px-2 py-0.5 rounded-md tabular-nums">
                  {alert.consumedPercent}% مستهلك
                </span>
              </div>
              <p className="mt-1 text-xs sm:text-sm text-slate-700 leading-relaxed">
                {alert.suggestionText}
              </p>
              <p className="mt-1 text-xs text-slate-600 tabular-nums">
                الرصيد المتبقي: <span className="font-bold text-[#0B1D35]">{alert.remainingGb} / {alert.totalGb} جيجا</span> ·{' '}
                الوقت المتبقي: <span className="font-bold text-[#0B1D35]">{formatRemainingTimeAr(alert.remainingMinutes)}</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onDismiss(alert.voucherId)}
            aria-label="إغلاق التنبيه الذكي"
            className="p-1.5 rounded-lg text-amber-900/70 hover:text-amber-950 hover:bg-amber-200/60 transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2.5 sm:pr-13">
          {alert.samePackage && (
            <button
              type="button"
              onClick={() =>
                onQuickRenew(alert.samePackage!.id, alert.city, alert.shortCode)
              }
              className="min-h-[42px] px-4 py-2 rounded-xl bg-[#0B1D35] hover:bg-[#163156] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
            >
              <RefreshCw className="w-4 h-4 text-[#F59E0B]" aria-hidden="true" />
              <span>
                تجديد سريع ({alert.samePackage.name} · {formatYer(alert.samePackage.priceYer)})
              </span>
            </button>
          )}

          {alert.upgradePackage && (
            <button
              type="button"
              onClick={() =>
                onQuickRenew(alert.upgradePackage!.id, alert.city, alert.shortCode)
              }
              className="min-h-[42px] px-4 py-2 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
              <span>
                شراء باقة أكبر ({alert.upgradePackage.name})
              </span>
            </button>
          )}

          {alert.standbyVoucher && (
            <button
              type="button"
              onClick={() => onActivateStandby(alert.standbyVoucher!)}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-white border border-amber-300 hover:bg-amber-100/70 text-[#0B1D35] text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Play className="w-4 h-4 text-[#0D9488]" aria-hidden="true" />
              <span>تفعيل الكرت الاحتياطي ({alert.standbyVoucher.shortCode})</span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
