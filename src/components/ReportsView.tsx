import React, { useMemo, useState } from 'react';
import {
  ChevronRight,
  ChevronLeft,
  FileText,
  Download,
  Share2,
  AlertTriangle,
  PhoneCall,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
} from 'recharts';
import { AppSettings, AttendanceRecord } from '../types/attendance';
import {
  ARABIC_MONTHS,
  ARABIC_WEEKDAYS_FULL,
  buildMonthlyCsv,
  computeMonthlyStats,
  formatArabicDuration,
  parseDateKey,
  pad2,
} from '../utils/attendanceEngine';
import { triggerFileDownload } from '../utils/storage';

interface ReportsViewProps {
  year: number;
  month: number;
  records: AttendanceRecord[];
  settings: AppSettings;
  onChangeMonth: (year: number, month: number) => void;
  onEditDate: (dateKey: string) => void;
}

export const ReportsView: React.FC<ReportsViewProps> = ({
  year,
  month,
  records,
  settings,
  onChangeMonth,
  onEditDate,
}) => {
  const [shareNote, setShareNote] = useState<string | null>(null);

  const stats = useMemo(
    () => computeMonthlyStats(records, year, month, settings.weeklyOffDays),
    [records, year, month, settings.weeklyOffDays],
  );

  const monthLabel = `${ARABIC_MONTHS[month - 1]} ${year}`;
  const isDark = settings.theme === 'dark';

  const handlePrevMonth = () => {
    if (month === 1) onChangeMonth(year - 1, 12);
    else onChangeMonth(year, month - 1);
  };

  const handleNextMonth = () => {
    if (month === 12) onChangeMonth(year + 1, 1);
    else onChangeMonth(year, month + 1);
  };

  const handleExportCsv = () => {
    const csv = buildMonthlyCsv(records, year, month, settings);
    triggerFileDownload(
      csv,
      `basmati-report-${year}-${pad2(month)}.csv`,
      'text/csv;charset=utf-8;',
    );
    setShareNote('تم تنزيل ملف CSV بنجاح (متوافق مع Excel باللغة العربية).');
    setTimeout(() => setShareNote(null), 3200);
  };

  const handleExportPdf = () => {
    window.print();
  };

  const handleShareWhatsApp = async () => {
    const summaryText = [
      `تقرير الحضور الشهري — تطبيق بصمتي (${monthLabel})`,
      `الموظف: ${settings.employeeName}`,
      `أيام الدوام الفعلية: ${stats.actualWorkDays} يوم`,
      `فترة واحدة: ${stats.singleShiftDays} | فترتان: ${stats.doubleShiftDays}`,
      `أيام الاستدعاء: ${stats.onCallDays} (${stats.onCallHours} ساعة)`,
      `البصمات الناقصة: ${stats.missingPunchDays}`,
      `إجمالي الساعات: ${formatArabicDuration(stats.totalMinutes)}`,
    ].join('\n');

    if (navigator.share) {
      try {
        await navigator.share({
          title: `تقرير بصمتي — ${monthLabel}`,
          text: summaryText,
        });
        return;
      } catch {
        // User cancelled or unsupported
      }
    }

    if (navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(summaryText);
        setShareNote('تم نسخ ملخص التقرير للحافظة — جاهز للمشاركة عبر واتساب أو البريد.');
        setTimeout(() => setShareNote(null), 3200);
      } catch {
        setShareNote('يمكنك تصدير PDF أو CSV ومشاركته مباشرة.');
      }
    }
  };

  const shiftBreakdownTotal = Math.max(1, stats.singleShiftDays + stats.doubleShiftDays);
  const singlePct = Math.round((stats.singleShiftDays / shiftBreakdownTotal) * 100);
  const doublePct = Math.round((stats.doubleShiftDays / shiftBreakdownTotal) * 100);

  return (
    <div className="space-y-6">
      {/* Header + Month Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#0D1B2A] dark:text-white">
            الإحصائيات والتقارير
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 tabular-nums">
            ملخص الأداء الشهري وإجمالي ساعات العمل والاستدعاءات
          </p>
        </div>

        <div className="inline-flex items-center gap-2 self-start sm:self-auto rounded-xl bg-white dark:bg-[#0D1B2A] border border-slate-200 dark:border-[#1E324B] p-1">
          <button
            type="button"
            onClick={handlePrevMonth}
            aria-label="الشهر السابق"
            className="min-w-[40px] min-h-[40px] rounded-lg flex items-center justify-center text-[#0D1B2A] dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-[#152538] transition-colors"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
          <span className="font-display text-sm font-bold text-[#0D1B2A] dark:text-white px-3 min-w-[126px] text-center tabular-nums">
            {monthLabel}
          </span>
          <button
            type="button"
            onClick={handleNextMonth}
            aria-label="الشهر التالي"
            className="min-w-[40px] min-h-[40px] rounded-lg flex items-center justify-center text-[#0D1B2A] dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-[#152538] transition-colors"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Export Action Bar */}
      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={handleExportPdf}
          className="min-h-[44px] px-4 rounded-xl bg-[#0D1B2A] hover:bg-[#152538] dark:bg-[#C6A75E] dark:hover:bg-[#D6BC7E] text-white dark:text-[#0D1B2A] text-sm font-display font-bold flex items-center gap-2 transition-colors whitespace-nowrap"
        >
          <FileText className="w-4 h-4" />
          تصدير تقرير PDF
        </button>

        <button
          type="button"
          onClick={handleExportCsv}
          className="min-h-[44px] px-4 rounded-xl border border-slate-300 dark:border-[#2A4361] bg-white dark:bg-[#0D1B2A] hover:bg-slate-50 dark:hover:bg-[#152538] text-[#0D1B2A] dark:text-white text-sm font-semibold flex items-center gap-2 transition-colors whitespace-nowrap"
        >
          <Download className="w-4 h-4 text-[#C6A75E]" />
          تصدير CSV (Excel)
        </button>

        <button
          type="button"
          onClick={handleShareWhatsApp}
          className="min-h-[44px] px-4 rounded-xl border border-slate-300 dark:border-[#2A4361] bg-white dark:bg-[#0D1B2A] hover:bg-slate-50 dark:hover:bg-[#152538] text-[#0D1B2A] dark:text-white text-sm font-semibold flex items-center gap-2 transition-colors whitespace-nowrap"
        >
          <Share2 className="w-4 h-4 text-[#C6A75E]" />
          مشاركة الملخص
        </button>
      </div>

      {shareNote && (
        <div
          role="status"
          className="rounded-xl border border-[#C6A75E]/50 bg-[#FBF7EC] dark:bg-[#172638] px-4 py-2.5 text-sm text-[#6B5117] dark:text-[#E7CA82]"
        >
          {shareNote}
        </div>
      )}

      {/* 4-Column KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
        <div className="rounded-2xl bg-white dark:bg-[#0D1B2A] border border-slate-200 dark:border-[#1E324B] p-4 sm:p-5">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            إجمالي أيام الدوام الفعلية
          </span>
          <div className="font-mono text-2xl sm:text-3xl font-bold tabular-nums text-[#0D1B2A] dark:text-white mt-2">
            {stats.actualWorkDays}
            <span className="text-xs font-sans font-normal text-slate-500 dark:text-slate-400 mr-1.5">يوم</span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            {formatArabicDuration(stats.totalRegularMinutes)} منتظم
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#0D1B2A] border border-slate-200 dark:border-[#1E324B] p-4 sm:p-5">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            فترة واحدة مقابل فترتين
          </span>
          <div className="font-mono text-2xl sm:text-3xl font-bold tabular-nums text-[#0D1B2A] dark:text-white mt-2">
            {stats.singleShiftDays}
            <span className="text-slate-400 font-normal mx-1">/</span>
            <span className="text-[#9E7E36] dark:text-[#D6BC7E]">{stats.doubleShiftDays}</span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            {singlePct}% واحدة · {doublePct}% فترتان
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#0D1B2A] border border-slate-200 dark:border-[#1E324B] p-4 sm:p-5">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            استدعاءات الإجازة
          </span>
          <div className="font-mono text-2xl sm:text-3xl font-bold tabular-nums text-[#9E7E36] dark:text-[#D6BC7E] mt-2">
            {stats.onCallDays}
            <span className="text-xs font-sans font-normal text-slate-500 dark:text-slate-400 mr-1.5">أيام</span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            {stats.onCallHours} ساعة · {stats.onCallCashDays} مالي · {stats.onCallCompDays} بديل
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#0D1B2A] border border-slate-200 dark:border-[#1E324B] p-4 sm:p-5">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            البصمات الناقصة
          </span>
          <div
            className={`font-mono text-2xl sm:text-3xl font-bold tabular-nums mt-2 ${
              stats.missingPunchDays > 0
                ? 'text-amber-600 dark:text-amber-400'
                : 'text-emerald-700 dark:text-emerald-400'
            }`}
          >
            {stats.missingPunchDays}
            <span className="text-xs font-sans font-normal text-slate-500 dark:text-slate-400 mr-1.5">سجلات</span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            {stats.missingPunchDays > 0 ? 'تحتاج مراجعة وتعديل' : 'كافة السجلات مكتملة'}
          </p>
        </div>
      </div>

      {/* Daily Worked Hours Bar Chart */}
      <section className="rounded-2xl bg-white dark:bg-[#0D1B2A] border border-slate-200 dark:border-[#1E324B] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold text-[#0D1B2A] dark:text-white">
              ساعات العمل اليومية — {monthLabel}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
              متوسط الدوام اليومي: {formatArabicDuration(stats.averageDailyMinutes)} · إجمالي الشهر: {formatArabicDuration(stats.totalMinutes)}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-emerald-600 dark:bg-emerald-400" />
              فترة واحدة
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#0D1B2A] dark:bg-sky-400" />
              فترتان
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#C6A75E]" />
              استدعاء
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-amber-500" />
              ناقصة
            </span>
          </div>
        </div>

        <div className="h-[250px] w-full" dir="ltr">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={stats.dailySeries} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke={isDark ? '#1E324B' : '#E2E8F0'}
              />
              <XAxis
                dataKey="label"
                tick={{ fill: isDark ? '#94A3B8' : '#475569', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: isDark ? '#94A3B8' : '#475569', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                unit="h"
              />
              <Tooltip
                cursor={{ fill: isDark ? 'rgba(198,167,94,0.08)' : 'rgba(13,27,42,0.05)' }}
                contentStyle={{
                  backgroundColor: isDark ? '#152538' : '#FFFFFF',
                  borderColor: isDark ? '#2A4361' : '#CBD5E1',
                  borderRadius: '12px',
                  fontSize: '12px',
                  color: isDark ? '#F1F5F9' : '#0D1B2A',
                  direction: 'rtl',
                }}
                formatter={(value: unknown) => [`${Number(value)} ساعة`, 'المدة']}
                labelFormatter={(day) => `اليوم ${day} ${ARABIC_MONTHS[month - 1]}`}
              />
              <Bar dataKey="hours" radius={[5, 5, 0, 0]} maxBarSize={22}>
                {stats.dailySeries.map((entry) => {
                  let fill = isDark ? '#60A5FA' : '#0D1B2A';
                  if (entry.status === 'on_call') fill = '#C6A75E';
                  else if (entry.status === 'missing') fill = '#F59E0B';
                  else if (entry.status === 'single') fill = isDark ? '#34D399' : '#059669';
                  else if (entry.status === 'off' || entry.status === 'comp_off' || entry.hours === 0)
                    fill = isDark ? '#1E324B' : '#CBD5E1';
                  return <Cell key={entry.day} fill={fill} />;
                })}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Bottom 2-column Ledger: On-Call Details & Missing Punches */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* On-Call Ledger */}
        <section className="rounded-2xl bg-white dark:bg-[#0D1B2A] border border-slate-200 dark:border-[#1E324B] overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 dark:border-[#1E324B] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <PhoneCall className="w-4 h-4 text-[#C6A75E]" />
              <h2 className="font-display text-base font-bold text-[#0D1B2A] dark:text-white">
                سجل الاستدعاءات والتعويضات
              </h2>
            </div>
            <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
              {stats.onCallHours} ساعة
            </span>
          </div>

          {stats.onCallRecords.length === 0 ? (
            <div className="p-6 text-sm text-slate-500 dark:text-slate-400 text-center">
              لا توجد استدعاءات مسجّلة خلال {monthLabel}.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-[#1E324B]">
              {stats.onCallRecords.map((rec) => {
                const dt = parseDateKey(rec.date);
                return (
                  <button
                    key={rec.date}
                    type="button"
                    onClick={() => onEditDate(rec.date)}
                    className="w-full px-5 py-3.5 flex items-start justify-between gap-4 text-right hover:bg-slate-50 dark:hover:bg-[#152538]/60 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#0D1B2A] dark:text-white truncate">
                        {rec.onCall?.reason}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                        {ARABIC_WEEKDAYS_FULL[dt.getDay()]} {dt.getDate()} {ARABIC_MONTHS[dt.getMonth()]}
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span className="text-[#9E7E36] dark:text-[#D6BC7E] font-medium">
                          {rec.onCall?.compensation === 'cash' ? 'بدل مالي' : 'يوم راحة بديل'}
                        </span>
                      </p>
                    </div>
                    <span className="font-mono text-sm font-bold tabular-nums text-[#0D1B2A] dark:text-white shrink-0">
                      {rec.onCall?.hours} س
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Missing Punches Action List */}
        <section className="rounded-2xl bg-white dark:bg-[#0D1B2A] border border-slate-200 dark:border-[#1E324B] overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 dark:border-[#1E324B] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-500" />
              <h2 className="font-display text-base font-bold text-[#0D1B2A] dark:text-white">
                البصمات الناقصة للمراجعة
              </h2>
            </div>
            <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
              {stats.missingRecords.length}
            </span>
          </div>

          {stats.missingRecords.length === 0 ? (
            <div className="p-6 text-sm text-emerald-700 dark:text-emerald-400 text-center">
              ممتاز! جميع بصمات {monthLabel} مكتملة ولا توجد نواقص.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-[#1E324B]">
              {stats.missingRecords.map((rec) => {
                const dt = parseDateKey(rec.date);
                return (
                  <button
                    key={rec.date}
                    type="button"
                    onClick={() => onEditDate(rec.date)}
                    className="w-full px-5 py-3.5 flex items-center justify-between gap-4 text-right hover:bg-amber-50/50 dark:hover:bg-amber-950/20 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#0D1B2A] dark:text-white">
                        {ARABIC_WEEKDAYS_FULL[dt.getDay()]} {dt.getDate()} {ARABIC_MONTHS[dt.getMonth()]}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono tabular-nums" dir="ltr">
                        {rec.firstIn ?? '--:--'}–{rec.firstOut ?? '--:--'}
                        {rec.shiftMode === 'double'
                          ? `  |  ${rec.secondIn ?? '--:--'}–${rec.secondOut ?? '--:--'}`
                          : ''}
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-amber-700 dark:text-amber-400 shrink-0">
                      إكمال البصمة
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
