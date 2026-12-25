import { ChevronLeft, ChevronRight, PlusCircle, QrCode, Search, Store } from 'lucide-react';
import { useMemo, useState } from 'react';
import { POS_OUTLETS, WIFI_PACKAGES } from '../data/seedData';
import { PosOutlet, PosStats, Voucher, VoucherStatus, WifiPackage } from '../types/voucher';
import { formatYer, paginateList } from '../utils/voucherEngine';
import { StatusIndicator } from './StatusIndicator';

interface PosDashboardViewProps {
  vouchers: Voucher[];
  stats: PosStats;
  onGenerateBatch: (params: {
    outlet: PosOutlet;
    pkg: WifiPackage;
    count: number;
  }) => Promise<Voucher[]>;
  onPreviewQr: (voucher: Voucher) => void;
}

const PAGE_SIZE = 10;

export function PosDashboardView({
  vouchers,
  stats,
  onGenerateBatch,
  onPreviewQr,
}: PosDashboardViewProps) {
  const [selectedOutletId, setSelectedOutletId] = useState<string>(POS_OUTLETS[0].id);
  const [selectedPkgId, setSelectedPkgId] = useState<string>(WIFI_PACKAGES[0].id);
  const [batchCount, setBatchCount] = useState<number>(3);
  const [recentBatch, setRecentBatch] = useState<Voucher[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'all' | VoucherStatus>('all');
  const [outletFilter, setOutletFilter] = useState<string>('all');
  const [page, setPage] = useState<number>(1);

  const selectedOutlet =
    POS_OUTLETS.find((o) => o.id === selectedOutletId) ?? POS_OUTLETS[0];
  const selectedPkg =
    WIFI_PACKAGES.find((p) => p.id === selectedPkgId) ?? WIFI_PACKAGES[0];

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    const created = await onGenerateBatch({
      outlet: selectedOutlet,
      pkg: selectedPkg,
      count: batchCount,
    });
    setRecentBatch(created);
    setPage(1);
  };

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return vouchers.filter((v) => {
      if (statusFilter !== 'all' && v.status !== statusFilter) return false;
      if (outletFilter !== 'all') {
        const outletObj = POS_OUTLETS.find((o) => o.id === outletFilter);
        if (outletObj && !v.sourceLabel.includes(outletObj.name)) return false;
      }
      if (!q) return true;
      return (
        v.shortCode.toLowerCase().includes(q) ||
        v.packageName.toLowerCase().includes(q) ||
        v.sourceLabel.toLowerCase().includes(q) ||
        v.city.toLowerCase().includes(q)
      );
    });
  }, [vouchers, searchQuery, statusFilter, outletFilter]);

  const paginated = useMemo(
    () => paginateList(filteredRows, page, PAGE_SIZE),
    [filteredRows, page]
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0B1D35]">
          لوحة الشبكة ونقاط البيع
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          متابعة الكروت النشطة والمُصدرة وإصدار دفعات كروت QR للبقالات ونقاط البيع المحلية.
        </p>
      </div>

      {/* 4-Column KPI Summary Strip */}
      <section aria-label="ملخص مؤشرات الشبكة" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white border border-slate-200 p-5">
          <span className="text-xs font-medium text-slate-500">إجمالي كروت QR المُصدرة</span>
          <p className="mt-1.5 font-display text-2xl font-extrabold text-[#0B1D35] tabular-nums">
            {stats.totalGenerated}
          </p>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-5">
          <span className="text-xs font-medium text-slate-500">الكروت النشطة حالياً</span>
          <p className="mt-1.5 font-display text-2xl font-extrabold text-[#0D9488] tabular-nums">
            {stats.activeCount}
          </p>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-5">
          <span className="text-xs font-medium text-slate-500">المستخدمة والمنتهية</span>
          <p className="mt-1.5 font-display text-2xl font-extrabold text-slate-700 tabular-nums">
            {stats.usedOrExpiredCount}
          </p>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-5">
          <span className="text-xs font-medium text-slate-500">إجمالي المبيعات</span>
          <p className="mt-1.5 font-display text-2xl font-extrabold text-[#B45309] tabular-nums">
            {formatYer(stats.totalSalesYer)}
          </p>
        </div>
      </section>

      {/* POS Batch Generator */}
      <section
        aria-labelledby="pos-generator-title"
        className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 space-y-4"
      >
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h2
            id="pos-generator-title"
            className="font-display text-lg font-bold text-[#0B1D35] inline-flex items-center gap-2"
          >
            <Store className="w-5 h-5 text-[#B45309]" aria-hidden="true" />
            <span>إصدار دفعة كروت QR لنقاط البيع (البقالات)</span>
          </h2>
          <span className="text-xs text-slate-500">
            قيمة الدفعة:{' '}
            <strong className="font-mono text-[#0B1D35] tabular-nums">
              {formatYer(selectedPkg.priceYer * batchCount)}
            </strong>
          </span>
        </div>

        <form onSubmit={handleGenerate} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 items-end">
          <div>
            <label htmlFor="pos-outlet" className="block text-xs font-bold text-slate-700 mb-1.5">
              نقطة البيع / البقالة
            </label>
            <select
              id="pos-outlet"
              value={selectedOutletId}
              onChange={(e) => setSelectedOutletId(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm font-medium text-[#0B1D35] focus:outline-none focus:border-[#0D9488]"
            >
              {POS_OUTLETS.map((outlet) => (
                <option key={outlet.id} value={outlet.id}>
                  {outlet.name} — {outlet.city}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="pos-package" className="block text-xs font-bold text-slate-700 mb-1.5">
              الباقة المطلوبة
            </label>
            <select
              id="pos-package"
              value={selectedPkgId}
              onChange={(e) => setSelectedPkgId(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm font-medium text-[#0B1D35] focus:outline-none focus:border-[#0D9488]"
            >
              {WIFI_PACKAGES.map((pkg) => (
                <option key={pkg.id} value={pkg.id}>
                  {pkg.name} ({formatYer(pkg.priceYer)})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="pos-count" className="block text-xs font-bold text-slate-700 mb-1.5">
              عدد الكروت بالدفعة
            </label>
            <select
              id="pos-count"
              value={batchCount}
              onChange={(e) => setBatchCount(Number(e.target.value))}
              className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm font-mono font-semibold text-[#0B1D35] focus:outline-none focus:border-[#0D9488]"
            >
              {[1, 2, 3, 5, 10].map((n) => (
                <option key={n} value={n}>
                  {n} كروت QR
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#0B1D35] hover:bg-[#163156] text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
          >
            <PlusCircle className="w-4 h-4 text-[#2DD4BF]" aria-hidden="true" />
            <span>إصدار دفعة كروت QR</span>
          </button>
        </form>

        {recentBatch.length > 0 && (
          <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
            <span className="font-bold text-[#0F766E]">
              تم إصدار {recentBatch.length} كروت جديدة بنجاح لـ {recentBatch[0].sourceLabel}:
            </span>
            <div className="flex flex-wrap gap-2">
              {recentBatch.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => onPreviewQr(v)}
                  className="min-h-[36px] px-3 py-1 rounded-lg bg-[#F5F7FA] hover:bg-slate-200 border border-slate-200 font-mono font-semibold text-[#0B1D35] inline-flex items-center gap-1.5 transition-colors"
                >
                  <QrCode className="w-3.5 h-3.5 text-[#0D9488]" aria-hidden="true" />
                  <span>{v.shortCode}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Vouchers Ledger Table with Pagination */}
      <section className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-baseline gap-2.5">
            <h2 className="font-display text-lg font-bold text-[#0B1D35]">
              سجل الكروت وحالات التفعيل
            </h2>
            <span className="text-xs font-mono text-slate-500 tabular-nums">
              ({filteredRows.length} كرت)
            </span>
          </div>

          <div className="flex flex-col sm:flex-row flex-wrap gap-2.5">
            <div className="relative">
              <Search
                className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <label htmlFor="pos-search" className="sr-only">
                البحث برمز الكرت أو نقطة البيع
              </label>
              <input
                id="pos-search"
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="بحث برمز الكرت أو البقالة..."
                className="min-h-[42px] w-full sm:w-52 pr-9 pl-3 py-2 rounded-xl border border-slate-300 text-sm text-[#0B1D35] placeholder:text-slate-400 focus:outline-none focus:border-[#0D9488]"
              />
            </div>

            <label htmlFor="pos-outlet-filter" className="sr-only">
              تصفية حسب نقطة البيع
            </label>
            <select
              id="pos-outlet-filter"
              value={outletFilter}
              onChange={(e) => {
                setOutletFilter(e.target.value);
                setPage(1);
              }}
              className="min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm font-medium text-[#0B1D35] focus:outline-none focus:border-[#0D9488]"
            >
              <option value="all">كل نقاط البيع والمصادر</option>
              {POS_OUTLETS.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name} ({o.city})
                </option>
              ))}
            </select>

            <label htmlFor="pos-status-filter" className="sr-only">
              تصفية حسب الحالة
            </label>
            <select
              id="pos-status-filter"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as 'all' | VoucherStatus);
                setPage(1);
              }}
              className="min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm font-medium text-[#0B1D35] focus:outline-none focus:border-[#0D9488]"
            >
              <option value="all">جميع الحالات</option>
              <option value="active">نشط</option>
              <option value="available">متاح</option>
              <option value="reserved">محجوز</option>
              <option value="used">مستخدم</option>
              <option value="expired">منتهي</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right border-collapse">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-slate-200 text-xs font-bold text-slate-500">
                <th className="py-3 px-4 whitespace-nowrap">رمز الكرت</th>
                <th className="py-3 px-4 whitespace-nowrap">الباقة</th>
                <th className="py-3 px-4 whitespace-nowrap">المصدر / نقطة البيع</th>
                <th className="py-3 px-4 whitespace-nowrap">المدينة</th>
                <th className="py-3 px-4 whitespace-nowrap">الحالة</th>
                <th className="py-3 px-4 whitespace-nowrap">المتبقي</th>
                <th className="py-3 px-4 whitespace-nowrap">السعر</th>
                <th className="py-3 px-4 whitespace-nowrap">بطاقة QR</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {paginated.items.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-500">
                    لا توجد كروت مطابقة لمعايير البحث الحالية.
                  </td>
                </tr>
              ) : (
                paginated.items.map((v) => (
                  <tr key={v.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 font-mono font-semibold text-[#0B1D35] tabular-nums whitespace-nowrap">
                      {v.shortCode}
                    </td>
                    <td className="py-3 px-4 font-medium text-[#0B1D35] whitespace-nowrap">
                      {v.packageName}
                    </td>
                    <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                      {v.sourceLabel}
                    </td>
                    <td className="py-3 px-4 text-slate-600 whitespace-nowrap">{v.city}</td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <StatusIndicator status={v.status} />
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                      {v.remainingGb} / {v.totalGb} جيجا
                    </td>
                    <td className="py-3 px-4 font-mono font-semibold text-[#B45309] tabular-nums whitespace-nowrap">
                      {formatYer(v.priceYer)}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onPreviewQr(v)}
                        aria-label={`معاينة رمز QR للكرت ${v.shortCode}`}
                        className="min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-200 hover:border-[#0D9488] hover:text-[#0D9488] text-xs font-bold text-[#0B1D35] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                      >
                        <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>معاينة</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls */}
        {paginated.totalPages > 1 && (
          <div className="px-5 py-3.5 border-t border-slate-200 bg-[#F8FAFC] flex items-center justify-between gap-3 text-xs sm:text-sm">
            <span className="text-slate-600 tabular-nums">
              صفحة <strong>{paginated.currentPage}</strong> من{' '}
              <strong>{paginated.totalPages}</strong>
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={paginated.currentPage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-40 text-xs font-bold text-[#0B1D35] inline-flex items-center gap-1 transition-colors"
              >
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
                <span>السابق</span>
              </button>
              <button
                type="button"
                disabled={paginated.currentPage >= paginated.totalPages}
                onClick={() => setPage((p) => Math.min(paginated.totalPages, p + 1))}
                className="min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-40 text-xs font-bold text-[#0B1D35] inline-flex items-center gap-1 transition-colors"
              >
                <span>التالي</span>
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
