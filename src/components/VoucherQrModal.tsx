import { Check, MessageCircle, QrCode, Share2, Smartphone, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Voucher } from '../types/voucher';
import { formatRemainingTimeAr, formatYer } from '../utils/voucherEngine';
import { QrCodeSvg } from './QrCodeSvg';
import { StatusIndicator } from './StatusIndicator';

interface VoucherQrModalProps {
  voucher: Voucher | null;
  onClose: () => void;
  onActivate?: (voucher: Voucher) => void;
}

export function VoucherQrModal({ voucher, onClose, onActivate }: VoucherQrModalProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setCopied(false);
  }, [voucher?.id]);

  useEffect(() => {
    if (!voucher) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [voucher, onClose]);

  if (!voucher) return null;

  const isGift = voucher.scope === 'gift';
  const canActivate =
    !isGift && (voucher.status === 'available' || voucher.status === 'reserved');

  const shareText = `كرت مسحة نت (${voucher.packageName}) — الرمز: ${voucher.shortCode} — ${voucher.networkName} — رمز المسح: ${voucher.qrPayload}`;
  const whatsappUrl = voucher.recipientPhone
    ? `https://wa.me/967${voucher.recipientPhone}?text=${encodeURIComponent(shareText)}`
    : `https://wa.me/?text=${encodeURIComponent(shareText)}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
    } catch {
      // Fallback ignored in restricted environments
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1D35]/60 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-[#F8FAFC]">
          <div className="flex items-center gap-2.5">
            <QrCode className="w-5 h-5 text-[#0D9488]" aria-hidden="true" />
            <h2 id="qr-modal-title" className="font-display text-base font-bold text-[#0B1D35]">
              بطاقة الكرت الضوئي
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق نافذة الكرت"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:text-[#0B1D35] hover:bg-slate-200/60 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="flex flex-col items-center justify-center rounded-2xl bg-[#F5F7FA] border border-slate-200 p-5">
            <div className="p-3 bg-white rounded-xl border border-slate-200">
              <QrCodeSvg
                value={voucher.qrPayload}
                size={188}
                label={`رمز QR للكرت ${voucher.shortCode}`}
              />
            </div>
            <p className="mt-3 font-mono text-base font-semibold tracking-wider text-[#0B1D35] tabular-nums">
              {voucher.shortCode}
            </p>
            <p className="mt-1 text-xs text-slate-500 text-center">
              وجّه كاميرا مسحة نت نحو الرمز للاتصال الفوري بدون كتابة
            </p>
          </div>

          <div className="space-y-2.5 text-sm">
            <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
              <span className="text-slate-500">الباقة</span>
              <span className="font-bold text-[#0B1D35]">{voucher.packageName}</span>
            </div>
            <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
              <span className="text-slate-500">الشبكة</span>
              <span className="font-medium text-[#0B1D35]">{voucher.networkName}</span>
            </div>
            <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
              <span className="text-slate-500">الحالة</span>
              <StatusIndicator status={voucher.status} />
            </div>
            {voucher.boundMacAddress && (
              <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500 inline-flex items-center gap-1">
                  <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>ربط الجهاز (MAC)</span>
                </span>
                <span className="font-mono text-xs font-semibold text-[#0B1D35] tabular-nums" dir="ltr">
                  {voucher.boundMacAddress}
                </span>
              </div>
            )}
            {isGift && voucher.recipientPhone && (
              <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">مرسل إلى</span>
                <span className="font-mono font-semibold text-[#0B1D35] tabular-nums" dir="ltr">
                  {voucher.recipientPhone}
                </span>
              </div>
            )}
            <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
              <span className="text-slate-500">الرصيد المتبقي</span>
              <span className="font-mono font-semibold text-[#0B1D35] tabular-nums">
                {voucher.remainingGb} جيجا · {formatRemainingTimeAr(voucher.remainingMinutes)}
              </span>
            </div>
            <div className="flex items-center justify-between py-1.5">
              <span className="text-slate-500">السعر</span>
              <span className="font-mono font-semibold text-[#B45309] tabular-nums">
                {formatYer(voucher.priceYer)}
              </span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
            {canActivate && onActivate && (
              <button
                type="button"
                onClick={() => {
                  onActivate(voucher);
                  onClose();
                }}
                className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white font-bold text-sm transition-colors whitespace-nowrap"
              >
                تفعيل على هذا الجهاز
              </button>
            )}
            <button
              type="button"
              onClick={handleCopy}
              className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-[#0B1D35] font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-[#0D9488]" aria-hidden="true" />
                  <span>تم النسخ</span>
                </>
              ) : (
                <>
                  <Share2 className="w-4 h-4" aria-hidden="true" />
                  <span>نسخ البيانات</span>
                </>
              )}
            </button>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#0B1D35] hover:bg-[#163156] text-white font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
            >
              <MessageCircle className="w-4 h-4 text-[#2DD4BF]" aria-hidden="true" />
              <span>واتساب</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
