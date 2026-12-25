import {
  Check,
  CheckCircle2,
  Copy,
  MapPin,
  MessageCircle,
  RefreshCw,
  Send,
  Smartphone,
  Wallet,
  Zap,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  WIFI_PACKAGES,
  YEMEN_NETWORKS,
  YEMEN_WALLETS,
} from '../data/seedData';
import {
  AppView,
  Voucher,
  WalletProvider,
  WifiPackage,
  YemenCity,
} from '../types/voucher';
import { formatYer, validateYemeniMobile } from '../utils/voucherEngine';
import { QrCodeSvg } from './QrCodeSvg';

export interface PurchasePrefillIntent {
  packageId: string;
  city: YemenCity;
  activateNow: boolean;
  sourceVoucherCode?: string;
  nonce: number;
}

interface BuySendViewProps {
  prefillIntent?: PurchasePrefillIntent | null;
  onClearPrefill?: () => void;
  onPurchase: (params: {
    pkg: WifiPackage;
    city: YemenCity;
    wallet: WalletProvider;
    activateNow: boolean;
    recipientPhone?: string;
  }) => Promise<Voucher>;
  onActivateVoucher: (voucher: Voucher) => void | Promise<void>;
  onNavigate: (view: AppView) => void;
}

const CITIES: YemenCity[] = ['صنعاء', 'عدن', 'تعز', 'إب', 'حضرموت'];

export function BuySendView({
  prefillIntent,
  onClearPrefill,
  onPurchase,
  onActivateVoucher,
  onNavigate,
}: BuySendViewProps) {
  const [selectedCity, setSelectedCity] = useState<YemenCity>(
    prefillIntent?.city ?? 'صنعاء'
  );
  const [selectedPkgId, setSelectedPkgId] = useState<string>(
    prefillIntent?.packageId ?? WIFI_PACKAGES[1].id
  );
  const [selectedWalletId, setSelectedWalletId] = useState<string>(YEMEN_WALLETS[0].id);
  const [deliveryMode, setDeliveryMode] = useState<'self' | 'gift'>('self');
  const [activateImmediately, setActivateImmediately] = useState<boolean>(
    prefillIntent?.activateNow ?? false
  );
  const [recipientPhone, setRecipientPhone] = useState<string>('');
  const [walletPhone, setWalletPhone] = useState<string>('');
  const [formError, setFormError] = useState<string>('');
  const [generatedVoucher, setGeneratedVoucher] = useState<Voucher | null>(null);
  const [copiedFeedback, setCopiedFeedback] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);

  useEffect(() => {
    if (!prefillIntent) return;
    setSelectedCity(prefillIntent.city);
    setSelectedPkgId(prefillIntent.packageId);
    setDeliveryMode('self');
    setActivateImmediately(prefillIntent.activateNow);
    setGeneratedVoucher(null);
    setFormError('');
  }, [prefillIntent]);

  const selectedPkg =
    WIFI_PACKAGES.find((p) => p.id === selectedPkgId) ?? WIFI_PACKAGES[0];
  const selectedWallet =
    YEMEN_WALLETS.find((w) => w.id === selectedWalletId) ?? YEMEN_WALLETS[0];

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setCopiedFeedback(false);

    const walletCheck = validateYemeniMobile(walletPhone);
    if (!walletCheck.valid) {
      setFormError(`رقم المحفظة غير صالح: ${walletCheck.error}`);
      return;
    }

    setSubmitting(true);
    try {
      if (deliveryMode === 'gift') {
        const recipientCheck = validateYemeniMobile(recipientPhone);
        if (!recipientCheck.valid) {
          setFormError(`رقم المستلم غير صالح: ${recipientCheck.error}`);
          return;
        }
        const created = await onPurchase({
          pkg: selectedPkg,
          city: selectedCity,
          wallet: selectedWallet,
          activateNow: false,
          recipientPhone: recipientCheck.normalized,
        });
        setGeneratedVoucher(created);
        return;
      }

      const created = await onPurchase({
        pkg: selectedPkg,
        city: selectedCity,
        wallet: selectedWallet,
        activateNow: activateImmediately,
      });
      setGeneratedVoucher(created);
    } finally {
      setSubmitting(false);
    }
  };

  const shareText = generatedVoucher
    ? `كرت مسحة نت (${generatedVoucher.packageName}) — ${generatedVoucher.networkName} — رمز الكرت: ${generatedVoucher.shortCode} — رمز QR: ${generatedVoucher.qrPayload}`
    : '';

  const whatsappHref = generatedVoucher
    ? generatedVoucher.recipientPhone
      ? `https://wa.me/967${generatedVoucher.recipientPhone}?text=${encodeURIComponent(shareText)}`
      : `https://wa.me/?text=${encodeURIComponent(shareText)}`
    : '#';

  const smsHref = generatedVoucher
    ? generatedVoucher.recipientPhone
      ? `sms:+967${generatedVoucher.recipientPhone}?body=${encodeURIComponent(shareText)}`
      : `sms:?body=${encodeURIComponent(shareText)}`
    : '#';

  const handleCopyShare = async () => {
    if (!generatedVoucher) return;
    try {
      await navigator.clipboard.writeText(shareText);
    } catch {
      // Clipboard may be restricted
    }
    setCopiedFeedback(true);
    window.setTimeout(() => setCopiedFeedback(false), 2500);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0B1D35]">
          شراء وإرسال كرت رقمي
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          اختر مدينتك وباقتك وادفع عبر المحافظ اليمنية لتحصل على كرت QR جاهز للمسح أو الإهداء.
        </p>
      </div>

      {prefillIntent && !generatedVoucher && (
        <div
          data-testid="quick-renew-banner"
          className="rounded-2xl bg-[#0D9488]/10 border border-[#0D9488]/30 px-4 py-3 flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5 text-xs sm:text-sm font-bold text-[#0B1D35]">
            <RefreshCw className="w-4 h-4 text-[#0D9488] shrink-0" aria-hidden="true" />
            <span>
              تجديد سريع للكرت{' '}
              <span className="font-mono">{prefillIntent.sourceVoucherCode}</span> — تم تحديد الباقة والمدينة وخيار التفعيل الفوري تلقائياً.
            </span>
          </div>
          {onClearPrefill && (
            <button
              type="button"
              onClick={onClearPrefill}
              className="text-xs font-bold text-slate-600 hover:text-[#0B1D35]"
            >
              إخفاء
            </button>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Form Column (7 cols) */}
        <form onSubmit={handleCheckout} className="lg:col-span-7 space-y-6">
          {/* 1. City & Local Network */}
          <section className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
              <h2 className="font-display text-base font-bold text-[#0B1D35] inline-flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#0D9488]" aria-hidden="true" />
                <span>١. المدينة والشبكة المحلية</span>
              </h2>
              <span className="text-xs font-medium text-slate-500">
                {YEMEN_NETWORKS[selectedCity]}
              </span>
            </div>
            <div className="flex flex-wrap gap-2" role="group" aria-label="اختيار المدينة">
              {CITIES.map((city) => {
                const active = selectedCity === city;
                return (
                  <button
                    key={city}
                    type="button"
                    onClick={() => setSelectedCity(city)}
                    className={`min-h-[42px] px-4 py-2 rounded-xl text-sm font-bold transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#0B1D35] text-white'
                        : 'bg-[#F5F7FA] text-slate-700 hover:bg-slate-200/70'
                    }`}
                  >
                    {city}
                  </button>
                );
              })}
            </div>
          </section>

          {/* 2. Package Selection */}
          <section className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6">
            <h2 className="font-display text-base font-bold text-[#0B1D35] mb-3.5">
              ٢. اختر الباقة المناسبة
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {WIFI_PACKAGES.map((pkg) => {
                const isSelected = selectedPkgId === pkg.id;
                return (
                  <button
                    key={pkg.id}
                    type="button"
                    onClick={() => setSelectedPkgId(pkg.id)}
                    className={`text-right rounded-xl border p-4 transition-colors flex flex-col justify-between ${
                      isSelected
                        ? 'border-[#0D9488] bg-[#0D9488]/5 ring-1 ring-[#0D9488]'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-display text-sm font-bold text-[#0B1D35]">
                          {pkg.name}
                        </span>
                        <span className="font-mono text-sm font-bold text-[#B45309] tabular-nums whitespace-nowrap">
                          {formatYer(pkg.priceYer)}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-500">{pkg.subtitle}</p>
                    </div>
                    <p className="mt-3 pt-2.5 border-t border-slate-100 text-xs font-medium text-slate-700 tabular-nums">
                      {pkg.durationLabel} · {pkg.dataLimitGb} جيجا · {pkg.speedMbps} ميجابت
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 3. Delivery Target */}
          <section className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 space-y-4">
            <h2 className="font-display text-base font-bold text-[#0B1D35]">
              ٣. لمن هذا الكرت؟
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setDeliveryMode('self');
                  setFormError('');
                }}
                className={`min-h-[48px] px-4 py-3 rounded-xl border text-right transition-colors flex items-center gap-3 ${
                  deliveryMode === 'self'
                    ? 'border-[#0B1D35] bg-[#0B1D35] text-white'
                    : 'border-slate-200 bg-white text-[#0B1D35] hover:bg-slate-50'
                }`}
              >
                <Smartphone className="w-5 h-5 shrink-0" aria-hidden="true" />
                <div>
                  <span className="block text-sm font-bold">لجهازي الحالي</span>
                  <span
                    className={`block text-xs ${
                      deliveryMode === 'self' ? 'text-slate-300' : 'text-slate-500'
                    }`}
                  >
                    إصدار QR وحفظه في محفظتي
                  </span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setDeliveryMode('gift');
                  setFormError('');
                }}
                className={`min-h-[48px] px-4 py-3 rounded-xl border text-right transition-colors flex items-center gap-3 ${
                  deliveryMode === 'gift'
                    ? 'border-[#0B1D35] bg-[#0B1D35] text-white'
                    : 'border-slate-200 bg-white text-[#0B1D35] hover:bg-slate-50'
                }`}
              >
                <Send className="w-5 h-5 shrink-0" aria-hidden="true" />
                <div>
                  <span className="block text-sm font-bold">إرسال لشخص آخر</span>
                  <span
                    className={`block text-xs ${
                      deliveryMode === 'gift' ? 'text-slate-300' : 'text-slate-500'
                    }`}
                  >
                    مشاركة عبر واتساب أو SMS
                  </span>
                </div>
              </button>
            </div>

            {deliveryMode === 'self' ? (
              <label className="flex items-center gap-2.5 text-sm font-medium text-[#0B1D35] cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={activateImmediately}
                  onChange={(e) => setActivateImmediately(e.target.checked)}
                  className="w-4 h-4 accent-[#0D9488] rounded"
                />
                <span>تفعيل الكرت والاتصال بالشبكة فور إتمام الدفع</span>
              </label>
            ) : (
              <div>
                <label
                  htmlFor="recipient-phone"
                  className="block text-xs font-bold text-slate-700 mb-1.5"
                >
                  رقم جوال المستلم (اليمن — ٩ أرقام)
                </label>
                <input
                  id="recipient-phone"
                  type="tel"
                  inputMode="numeric"
                  value={recipientPhone}
                  onChange={(e) => setRecipientPhone(e.target.value)}
                  placeholder="مثال: 771234567"
                  className="w-full min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 bg-white text-[#0B1D35] font-mono text-sm focus:outline-none focus:border-[#0D9488]"
                />
              </div>
            )}
          </section>

          {/* 4. Yemeni E-Wallets */}
          <section className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 space-y-4">
            <h2 className="font-display text-base font-bold text-[#0B1D35] inline-flex items-center gap-2">
              <Wallet className="w-4 h-4 text-[#0D9488]" aria-hidden="true" />
              <span>٤. الدفع عبر المحافظ الإلكترونية اليمنية</span>
            </h2>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {YEMEN_WALLETS.map((wallet) => {
                const isSelected = selectedWalletId === wallet.id;
                return (
                  <button
                    key={wallet.id}
                    type="button"
                    onClick={() => setSelectedWalletId(wallet.id)}
                    className={`min-h-[54px] px-3.5 py-2.5 rounded-xl border text-right transition-colors ${
                      isSelected
                        ? 'border-[#0D9488] bg-[#0D9488]/10 text-[#0B1D35] ring-1 ring-[#0D9488]'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <span className="block font-display text-sm font-bold text-[#0B1D35]">
                      {wallet.name}
                    </span>
                    <span className="block text-[11px] font-mono text-slate-500">
                      {wallet.shortTag}
                    </span>
                  </button>
                );
              })}
            </div>

            <div>
              <label
                htmlFor="wallet-phone"
                className="block text-xs font-bold text-slate-700 mb-1.5"
              >
                رقم الحساب في محفظة {selectedWallet.name} (٩ أرقام)
              </label>
              <input
                id="wallet-phone"
                type="tel"
                inputMode="numeric"
                value={walletPhone}
                onChange={(e) => setWalletPhone(e.target.value)}
                placeholder="مثال: 771234567"
                className="w-full min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 bg-white text-[#0B1D35] font-mono text-sm focus:outline-none focus:border-[#0D9488]"
              />
            </div>

            {formError && (
              <p
                role="alert"
                className="text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5"
              >
                {formError}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] disabled:opacity-60 text-white font-display font-bold text-base inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Zap className="w-5 h-5" aria-hidden="true" />
              <span>دفع {formatYer(selectedPkg.priceYer)} وإصدار كرت QR</span>
            </button>
          </section>
        </form>

        {/* Summary & Generated QR Voucher Column (5 cols) */}
        <aside className="lg:col-span-5 space-y-6 lg:sticky lg:top-24">
          {generatedVoucher ? (
            <section
              aria-label="الكرت الرقمي المُصدر"
              className="rounded-3xl bg-[#0B1D35] text-white p-6 space-y-5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex items-center gap-2 text-[#2DD4BF] text-sm font-bold">
                  <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
                  <span>تم إصدار الكرت بنجاح</span>
                </div>
                <span className="font-mono text-xs text-slate-300 tabular-nums">
                  {generatedVoucher.paymentMethod}
                </span>
              </div>

              <div className="rounded-2xl bg-white text-[#0B1D35] p-5 flex flex-col items-center text-center">
                <QrCodeSvg
                  value={generatedVoucher.qrPayload}
                  size={184}
                  label={`رمز QR للكرت الجديد ${generatedVoucher.shortCode}`}
                />
                <p className="mt-3 font-mono text-lg font-bold tracking-wider tabular-nums">
                  {generatedVoucher.shortCode}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {generatedVoucher.packageName} · {generatedVoucher.city} ·{' '}
                  {generatedVoucher.totalGb} جيجا
                </p>
              </div>

              {generatedVoucher.recipientPhone && (
                <p className="text-xs text-amber-300 bg-amber-500/10 border border-amber-400/25 rounded-xl px-3.5 py-2.5">
                  جاهز للإرسال إلى الرقم{' '}
                  <span className="font-mono font-bold tabular-nums" dir="ltr">
                    {generatedVoucher.recipientPhone}
                  </span>
                </p>
              )}

              {copiedFeedback && (
                <p className="text-xs text-[#2DD4BF] bg-[#0D9488]/20 border border-[#0D9488]/40 rounded-xl px-3.5 py-2.5 inline-flex items-center gap-2 w-full">
                  <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>تم نسخ تفاصيل الكرت إلى الحافظة للمشاركة الفورية.</span>
                </p>
              )}

              <div className="space-y-2.5">
                {generatedVoucher.status !== 'active' && !generatedVoucher.recipientPhone && (
                  <button
                    type="button"
                    onClick={() => {
                      onActivateVoucher(generatedVoucher);
                      setGeneratedVoucher({ ...generatedVoucher, status: 'active' });
                    }}
                    className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white font-bold text-sm transition-colors"
                  >
                    تفعيل فوري على هذا الجهاز
                  </button>
                )}

                <div className="grid grid-cols-2 gap-2.5">
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                  >
                    <MessageCircle className="w-4 h-4 text-[#2DD4BF]" aria-hidden="true" />
                    <span>فتح واتساب</span>
                  </a>
                  <a
                    href={smsHref}
                    className="min-h-[44px] px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                  >
                    <Send className="w-4 h-4 text-[#F59E0B]" aria-hidden="true" />
                    <span>إرسال SMS</span>
                  </a>
                </div>

                <button
                  type="button"
                  onClick={handleCopyShare}
                  className="w-full min-h-[42px] px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-white text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>نسخ نص الكرت</span>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('wallet')}
                  className="w-full min-h-[42px] px-4 py-2 rounded-xl border border-white/20 text-slate-200 hover:text-white hover:bg-white/5 text-xs font-bold transition-colors"
                >
                  عرض الكرت في محفظتي ←
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setGeneratedVoucher(null);
                    setCopiedFeedback(false);
                  }}
                  className="w-full min-h-[38px] px-4 py-1.5 text-slate-400 hover:text-white text-xs font-medium transition-colors"
                >
                  إصدار كرت جديد آخر
                </button>
              </div>
            </section>
          ) : (
            <section className="rounded-3xl bg-white border border-slate-200 p-6 space-y-4">
              <h2 className="font-display text-lg font-extrabold text-[#0B1D35]">
                ملخص الطلب
              </h2>
              <div className="space-y-3 text-sm pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">الباقة</span>
                  <span className="font-bold text-[#0B1D35]">{selectedPkg.name}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">الشبكة</span>
                  <span className="font-medium text-[#0B1D35]">{YEMEN_NETWORKS[selectedCity]}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">السعة والمدة</span>
                  <span className="font-mono font-semibold text-[#0B1D35] tabular-nums">
                    {selectedPkg.dataLimitGb} جيجا · {selectedPkg.durationLabel}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">طريقة الدفع</span>
                  <span className="font-bold text-[#0B1D35]">{selectedWallet.name}</span>
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                  <span className="font-bold text-[#0B1D35]">الإجمالي المستحق</span>
                  <span className="font-display text-xl font-extrabold text-[#B45309] tabular-nums">
                    {formatYer(selectedPkg.priceYer)}
                  </span>
                </div>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed">
                بمجرد تأكيد الدفع سيظهر كرت QR حقيقي قابل للمسح الضوئي أو التفعيل الفوري أو الإرسال عبر واتساب وSMS.
              </p>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
