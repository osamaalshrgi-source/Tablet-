import { QrCode, ShoppingBag, Store, Wallet, Wifi, WifiOff } from 'lucide-react';
import { AppView, Voucher } from '../types/voucher';

interface NavbarProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  activeVoucher: Voucher | null;
}

const NAV_ITEMS: Array<{
  id: AppView;
  label: string;
  mobileLabel: string;
  icon: typeof QrCode;
}> = [
  { id: 'scan', label: 'المسح الفوري', mobileLabel: 'المسح', icon: QrCode },
  { id: 'wallet', label: 'محفظة كروتي', mobileLabel: 'محفظتي', icon: Wallet },
  { id: 'buy', label: 'شراء وإرسال', mobileLabel: 'شراء كرت', icon: ShoppingBag },
  { id: 'pos', label: 'نقاط البيع', mobileLabel: 'نقاط البيع', icon: Store },
];

export function Navbar({ activeView, onNavigate, activeVoucher }: NavbarProps) {
  const isConnected = Boolean(activeVoucher);

  return (
    <>
      {/* Desktop & Mobile Top Header — Strict 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-30 h-14 md:h-16 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Title */}
          <a
            href="#scan"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('scan');
            }}
            className="font-display text-xl font-extrabold text-[#0B1D35] whitespace-nowrap shrink-0 tracking-tight"
          >
            مسحة نت
          </a>

          {/* Zone 2: 4 single-line text navigation links */}
          <nav aria-label="التنقل الرئيسي" className="hidden md:flex items-center gap-7">
            {NAV_ITEMS.map((item) => {
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className={`relative py-2 text-sm font-bold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0D9488] ${
                    isActive
                      ? 'text-[#0D9488]'
                      : 'text-slate-600 hover:text-[#0B1D35]'
                  }`}
                >
                  <span>{item.label}</span>
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 -bottom-[17px] h-0.5 bg-[#0D9488]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action / Connection Status Button */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => onNavigate(isConnected ? 'wallet' : 'scan')}
              className={`min-h-[40px] px-4 py-2 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 ${
                isConnected
                  ? 'bg-[#0D9488] hover:bg-[#0F766E] text-white'
                  : 'bg-[#0B1D35] hover:bg-[#142D4F] text-white'
              }`}
            >
              {isConnected ? (
                <>
                  <Wifi className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>متصل · {activeVoucher!.remainingGb} جيجا</span>
                </>
              ) : (
                <>
                  <WifiOff className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>امسح الكرت</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Thumb-Zone Tab Bar (56px + 64px = 120px <= 15% of 844px) */}
      <nav
        aria-label="التنقل السريع للجوال"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/95 backdrop-blur-md border-t border-slate-200 grid grid-cols-4 items-center"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`h-full min-h-[44px] flex flex-col items-center justify-center gap-1 transition-colors ${
                isActive ? 'text-[#0D9488]' : 'text-slate-500 hover:text-[#0B1D35]'
              }`}
            >
              <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span className="text-[11px] font-bold whitespace-nowrap">{item.mobileLabel}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
