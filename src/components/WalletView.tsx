import {
  PauseCircle,
  Play,
  QrCode,
  Send,
  ShoppingBag,
  Smartphone,
  Wallet as WalletIcon,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { AppView, DeviceIdentity, Voucher, VoucherStatus } from '../types/voucher';
import { formatRemainingTimeAr, formatYer } from '../utils/voucherEngine';
import { ActiveVoucherPieChart } from './ActiveVoucherPieChart';
import { StatusIndicator } from './StatusIndicator';

interface WalletViewProps {
  vouchers: Voucher[];
  deviceIdentity: DeviceIdentity;
  onActivateVoucher: (voucher: Voucher) => void;
  onDisconnectActive: () => void;
  onPreviewQr: (voucher: Voucher) => void;
  onNavigate: (view: AppView) => void;
}

type WalletFilter = 'all' | VoucherStatus | 'gifts';

const FILTER_TABS: Array<{ id: WalletFilter; label: string }> = [
  { id: 'all', label: 'الكل' },
  { id: 'active', label: 'نشط' },
  { id: 'reserved', label: 'محجوز' },
  { id: 'used', label: 'مستخدم' },
  { id: 'expired', label: 'منتهي' },
  { id: 'gifts', label: 'الهدايا المُرسلة' },
];

export function WalletView({
  vouchers,
  deviceIdentity,
  onActivateVoucher,
  onDisconnectActive,
  onPreviewQr,
  onNavigate,
}: WalletViewProps) {
  const [filter, setFilter] = useState<WalletFilter>('all');

  const personalVouchers = useMemo(
    () => vouchers.filter((v) => v.scope === 'wallet'),
    [vouchers]
  );

  const giftVouchers = useMemo(
    () => vouchers.filter((v) => v.scope === 'gift'),
    [vouchers]
  );

  const counts = useMemo(() => {
    const active = personalVouchers.find(
      (v) => v.status === 'active' && v.boundDeviceId === deviceIdentity.deviceId
    );
    const usableCount = personalVouchers.filter(
      (v) => v.status === 'active' || v.status === 'reserved' || v.status === 'available'
    ).length;
    const totalRemainingGb = personalVouchers
      .filter((v) => v.status === 'active' || v.status === 'reserved' || v.status === 'available')
      .reduce((acc, v) => acc + v.remainingGb, 0);

    return {
      active,
      usableCount,
      totalRemainingGb: Number(totalRemainingGb.toFixed(1)),
    };
  }, [personalVouchers, deviceIdentity.deviceId]);

  const filteredVouchers = useMemo(() => {
    if (filter === 'gifts') return giftVouchers;
    if (filter === 'all') return personalVouchers;
    return personalVouchers.filter((v) => v.status === filter);
  }, [personalVouchers, giftVouchers, filter]);

  return (
    <div className="space-y-6">
      {/* Header & Primary Action */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0B1D35]">
            محفظة كروتي
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            إدارة كروتك الشخصية النشطة والمحجوزة والهدايا المُرسلة دون اختلاطها بمخزون نقاط البيع.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('buy')}
          className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap self-start md:self-auto"
        >
          <ShoppingBag className="w-4 h-4" aria-hidden="true" />
          <span>شراء كرت جديد</span>
        </button>
      </div>

      {/* 3-Column Summary Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-white border border-slate-200 p-5">
          <span className="text-xs font-medium text-slate-500">كروتي الجاهزة للاستخدام</span>
          <p className="mt-1.5 font-display text-2xl font-extrabold text-[#0B1D35] tabular-nums">
            {counts.usableCount} كروت
          </p>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-5">
          <span className="text-xs font-medium text-slate-500">إجمالي الرصيد المتبقي</span>
          <p className="mt-1.5 font-display text-2xl font-extrabold text-[#0D9488] tabular-nums">
            {counts.totalRemainingGb} جيجا
          </p>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-5">
          <span className="text-xs font-medium text-slate-500">الكرت النشط حالياً</span>
          <p className="mt-1.5 font-display text-lg font-extrabold text-[#0B1D35] truncate">
            {counts.active
              ? `${counts.active.packageName} (${counts.active.shortCode})`
              : 'لا يوجد اتصال نشط'}
          </p>
        </div>
      </div>

      {/* Segmented Status Filter Tabs */}
      <div
        role="tablist"
        aria-label="تصفية الكروت حسب الحالة"
        className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl bg-slate-200/70 w-fit max-w-full"
      >
        {FILTER_TABS.map((tab) => {
          const isSelected = filter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setFilter(tab.id)}
              className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-bold transition-colors whitespace-nowrap ${
                isSelected
                  ? 'bg-white text-[#0B1D35] shadow-sm'
                  : 'text-slate-600 hover:text-[#0B1D35]'
              }`}
            >
              {tab.label}
              {tab.id === 'gifts' && giftVouchers.length > 0 ? ` (${giftVouchers.length})` : ''}
            </button>
          );
        })}
      </div>

      {/* Vouchers Grid */}
      {filteredVouchers.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center">
          <WalletIcon className="w-10 h-10 text-slate-400 mx-auto" aria-hidden="true" />
          <p className="mt-3 font-display text-base font-bold text-[#0B1D35]">
            لا توجد كروت ضمن هذا التصنيف
          </p>
          <p className="mt-1 text-sm text-slate-500">
            يمكنك مسح كرت جديد بالكاميرا لإضافته إلى محفظتك أو شراء باقة رقمية.
          </p>
          <div className="mt-5 flex justify-center gap-3">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 text-sm font-bold text-[#0B1D35] hover:bg-slate-50 transition-colors"
            >
              عرض كروتي الشخصية
            </button>
            <button
              type="button"
              onClick={() => onNavigate('scan')}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0B1D35] text-white text-sm font-bold hover:bg-[#163156] transition-colors"
            >
              الذهاب للمسح الضوئي
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredVouchers.map((voucher) => {
            const gbPct = Math.max(
              0,
              Math.min(100, Math.round((voucher.remainingGb / voucher.totalGb) * 100))
            );
            const timePct = Math.max(
              0,
              Math.min(100, Math.round((voucher.remainingMinutes / voucher.totalMinutes) * 100))
            );
            const isBoundToMe = voucher.boundDeviceId === deviceIdentity.deviceId;
            const isGift = voucher.scope === 'gift';
            const canActivate =
              !isGift && (voucher.status === 'available' || voucher.status === 'reserved');

            return (
              <article
                key={voucher.id}
                className={`rounded-2xl bg-white border p-5 flex flex-col justify-between transition-colors ${
                  voucher.status === 'active'
                    ? 'border-[#0D9488] ring-1 ring-[#0D9488]/20'
                    : 'border-slate-200'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="font-display text-lg font-bold text-[#0B1D35]">
                        {voucher.packageName}
                      </h2>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {voucher.city} · {voucher.networkName} ·{' '}
                        <span className="font-mono tabular-nums">{voucher.shortCode}</span>
                      </p>
                    </div>
                    <StatusIndicator status={voucher.status} />
                  </div>

                  {/* Device Binding / Gift Recipient Metadata */}
                  <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                    {isGift && voucher.recipientPhone ? (
                      <span className="inline-flex items-center gap-1 font-bold text-[#B45309]">
                        <Send className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>مُرسل إلى {voucher.recipientPhone}</span>
                      </span>
                    ) : isBoundToMe ? (
                      <span className="inline-flex items-center gap-1 font-bold text-[#0F766E]">
                        <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>
                          مرتبط بهذا الجهاز
                          {voucher.boundMacAddress ? ` (${voucher.boundMacAddress.slice(-5)})` : ''}
                        </span>
                      </span>
                    ) : voucher.boundDeviceLabel ? (
                      <span className="text-slate-500">{voucher.boundDeviceLabel}</span>
                    ) : (
                      <span className="text-slate-500">جاهز للربط التلقائي</span>
                    )}
                    <span aria-hidden="true">·</span>
                    <span>{voucher.sourceLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{formatYer(voucher.priceYer)}</span>
                  </div>

                  {/* Progress Bars */}
                  <div className="mt-4 space-y-3 pt-4 border-t border-slate-100">
                    <div>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="text-slate-500">البيانات المتبقية</span>
                        <span className="font-mono font-semibold text-[#0B1D35] tabular-nums">
                          {voucher.remainingGb} / {voucher.totalGb} جيجا ({gbPct}%)
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${
                            voucher.status === 'used' || voucher.status === 'expired'
                              ? 'bg-slate-300'
                              : 'bg-[#0D9488]'
                          }`}
                          style={{ width: `${gbPct}%` }}
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="text-slate-500">الوقت المتبقي</span>
                        <span className="font-mono font-semibold text-[#0B1D35] tabular-nums">
                          {formatRemainingTimeAr(voucher.remainingMinutes)}
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${
                            voucher.status === 'used' || voucher.status === 'expired'
                              ? 'bg-slate-300'
                              : 'bg-[#F59E0B]'
                          }`}
                          style={{ width: `${timePct}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  {voucher.status === 'active' && (
                    <ActiveVoucherPieChart voucher={voucher} />
                  )}
                </div>

                {/* Actions */}
                <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-2.5">
                  {voucher.status === 'active' ? (
                    <button
                      type="button"
                      onClick={onDisconnectActive}
                      aria-label={`إيقاف مؤقت للكرت ${voucher.shortCode}`}
                      className="flex-1 min-h-[44px] px-4 py-2 rounded-xl bg-[#0B1D35] hover:bg-[#163156] text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                    >
                      <PauseCircle className="w-4 h-4" aria-hidden="true" />
                      <span>إيقاف مؤقت</span>
                    </button>
                  ) : canActivate ? (
                    <button
                      type="button"
                      onClick={() => onActivateVoucher(voucher)}
                      aria-label={`تفعيل الكرت ${voucher.shortCode}`}
                      className="flex-1 min-h-[44px] px-4 py-2 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                    >
                      <Play className="w-4 h-4" aria-hidden="true" />
                      <span>تفعيل الآن</span>
                    </button>
                  ) : isGift ? (
                    <button
                      type="button"
                      onClick={() => onPreviewQr(voucher)}
                      className="flex-1 min-h-[44px] px-4 py-2 rounded-xl bg-[#0B1D35] hover:bg-[#163156] text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                    >
                      <Send className="w-4 h-4" aria-hidden="true" />
                      <span>إرسال أو مشاركة الكرت</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onNavigate('buy')}
                      className="flex-1 min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[#0B1D35] text-xs sm:text-sm font-bold transition-colors whitespace-nowrap"
                    >
                      شراء باقة بديلة
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onPreviewQr(voucher)}
                    aria-label={`عرض رمز QR للكرت ${voucher.shortCode}`}
                    className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-[#0B1D35] text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                  >
                    <QrCode className="w-4 h-4" aria-hidden="true" />
                    <span>عرض QR</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
