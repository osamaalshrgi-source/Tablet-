import React, { useMemo } from 'react';
import { ChevronRight, ChevronLeft, AlertTriangle, PhoneCall } from 'lucide-react';
import { AppSettings, AttendanceRecord, DayStatus } from '../types/attendance';
import {
  ARABIC_MONTHS,
  ARABIC_WEEKDAYS_SHORT,
  classifyDayStatus,
  computeMonthlyStats,
  formatArabicDuration,
  getDayStatusLabel,
  getMonthCalendarCells,
  getRecordRegularMinutes,
} from '../utils/attendanceEngine';

interface CalendarViewProps {
  year: number;
  month: number; // 1-12
  todayKey: string;
  records: AttendanceRecord[];
  settings: AppSettings;
  onChangeMonth: (year: number, month: number) => void;
  onSelectDate: (dateKey: string) => void;
}

const WEEK_STARTS_ON = 6; // Saturday first in Arabic workweek

function getDayCellClasses(status: DayStatus, isCurrentMonth: boolean, isToday: boolean): string {
  const base =
    'relative rounded-xl border p-2 sm:p-2.5 flex flex-col justify-between text-right transition-colors min-h-[68px] sm:min-h-[86px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6A75E]';

  const opacity = isCurrentMonth ? '' : 'opacity-40';
  const todayRing = isToday ? ' ring-2 ring-[#C6A75E] ring-offset-1 ring-offset-white dark:ring-offset-[#09131F]' : '';

  switch (status) {
    case 'single':
      return `${base} ${opacity} ${todayRing} bg-emerald-50/75 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/60 hover:bg-emerald-100/70 dark:hover:bg-emerald-950/50`;
    case 'double':
      return `${base} ${opacity} ${todayRing} bg-[#0D1B2A]/6 dark:bg-[#162B44] border-[#0D1B2A]/20 dark:border-[#2C4A6E] hover:bg-[#0D1B2A]/12 dark:hover:bg-[#1C3554]`;
    case 'on_call':
      return `${base} ${opacity} ${todayRing} bg-[#FBF5E6] dark:bg-[#2B2415] border-[#C6A75E]/60 hover:bg-[#F5EBD1] dark:hover:bg-[#382F1B]`;
    case 'missing':
      return `${base} ${opacity} ${todayRing} bg-amber-50 dark:bg-amber-950/35 border-amber-300 dark:border-amber-700/70 hover:bg-amber-100/70 dark:hover:bg-amber-950/55`;
    case 'comp_off':
      return `${base} ${opacity} ${todayRing} bg-sky-50 dark:bg-sky-950/30 border-sky-200 dark:border-sky-800/60 hover:bg-sky-100/70 dark:hover:bg-sky-950/50`;
    case 'off':
      return `${base} ${opacity} ${todayRing} bg-slate-100/80 dark:bg-[#0B1623] border-slate-200/80 dark:border-[#18283B] hover:bg-slate-200/60 dark:hover:bg-[#112134]`;
    default:
      return `${base} ${opacity} ${todayRing} bg-white dark:bg-[#0D1B2A] border-slate-200/70 dark:border-[#1E324B] hover:bg-slate-50 dark:hover:bg-[#152538]`;
  }
}

export const CalendarView: React.FC<CalendarViewProps> = ({
  year,
  month,
  todayKey,
  records,
  settings,
  onChangeMonth,
  onSelectDate,
}) => {
  const recordMap = useMemo(() => {
    const map = new Map<string, AttendanceRecord>();
    for (const r of records) map.set(r.date, r);
    return map;
  }, [records]);

  const cells = useMemo(
    () => getMonthCalendarCells(year, month, WEEK_STARTS_ON),
    [year, month],
  );

  const stats = useMemo(
    () => computeMonthlyStats(records, year, month, settings.weeklyOffDays),
    [records, year, month, settings.weeklyOffDays],
  );

  const weekdayHeaders = useMemo(() => {
    const arr: string[] = [];
    for (let i = 0; i < 7; i++) {
      arr.push(ARABIC_WEEKDAYS_SHORT[(WEEK_STARTS_ON + i) % 7]);
    }
    return arr;
  }, []);

  const handlePrevMonth = () => {
    if (month === 1) onChangeMonth(year - 1, 12);
    else onChangeMonth(year, month - 1);
  };

  const handleNextMonth = () => {
    if (month === 12) onChangeMonth(year + 1, 1);
    else onChangeMonth(year, month + 1);
  };

  const legendItems: Array<{ status: DayStatus; swatch: string }> = [
    { status: 'single', swatch: 'bg-emerald-500' },
    { status: 'double', swatch: 'bg-[#0D1B2A] dark:bg-sky-300' },
    { status: 'on_call', swatch: 'bg-[#C6A75E]' },
    { status: 'missing', swatch: 'bg-amber-500' },
    { status: 'comp_off', swatch: 'bg-sky-500' },
    { status: 'off', swatch: 'bg-slate-400' },
  ];

  return (
    <div className="space-y-6">
      {/* Header & Month Navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#0D1B2A] dark:text-white">
            التقويم الشهري
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 tabular-nums">
            {stats.actualWorkDays} يوم دوام فعلي
            <span className="mx-1.5" aria-hidden="true">·</span>
            {stats.onCallDays} استدعاء
            <span className="mx-1.5" aria-hidden="true">·</span>
            {stats.missingPunchDays} بصمة ناقصة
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
            {ARABIC_MONTHS[month - 1]} {year}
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

      {/* Color-coded + Labeled Legend */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-600 dark:text-slate-300">
        {legendItems.map((item) => (
          <div key={item.status} className="inline-flex items-center gap-1.5">
            <span className={`w-2.5 h-2.5 rounded-sm ${item.swatch}`} aria-hidden="true" />
            <span>{getDayStatusLabel(item.status)}</span>
          </div>
        ))}
      </div>

      {/* Calendar Grid */}
      <div className="rounded-2xl bg-white dark:bg-[#0D1B2A] border border-slate-200 dark:border-[#1E324B] p-3 sm:p-5">
        <div className="grid grid-cols-7 gap-1.5 sm:gap-2 mb-2">
          {weekdayHeaders.map((dayName) => (
            <div
              key={dayName}
              className="text-center text-xs font-semibold text-slate-500 dark:text-slate-400 py-1"
            >
              {dayName}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
          {cells.map((cell) => {
            const record = recordMap.get(cell.dateKey);
            const status = classifyDayStatus(cell.dateKey, record, settings.weeklyOffDays);
            const isToday = cell.dateKey === todayKey;
            const regMinutes = getRecordRegularMinutes(record);

            return (
              <button
                key={cell.dateKey}
                type="button"
                aria-label={`${cell.dateKey} — ${getDayStatusLabel(status)}`}
                onClick={() => onSelectDate(cell.dateKey)}
                className={getDayCellClasses(status, cell.isCurrentMonth, isToday)}
              >
                <div className="flex items-center justify-between w-full gap-1">
                  <span
                    className={`font-mono text-xs sm:text-sm font-bold tabular-nums ${
                      isToday
                        ? 'text-[#9E7E36] dark:text-[#E5C97F]'
                        : 'text-[#0D1B2A] dark:text-slate-100'
                    }`}
                  >
                    {cell.day}
                  </span>
                  {status === 'missing' && (
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                  )}
                  {status === 'on_call' && (
                    <PhoneCall className="w-3.5 h-3.5 text-[#9E7E36] dark:text-[#D6BC7E] shrink-0" />
                  )}
                </div>

                <div className="mt-1 space-y-0.5 w-full">
                  <span
                    className={`block text-[10px] sm:text-[11px] font-medium truncate ${
                      status === 'single'
                        ? 'text-emerald-800 dark:text-emerald-300'
                        : status === 'double'
                          ? 'text-[#0D1B2A] dark:text-sky-200'
                          : status === 'on_call'
                            ? 'text-[#7A5E1E] dark:text-[#E5C97F]'
                            : status === 'missing'
                              ? 'text-amber-800 dark:text-amber-300'
                              : status === 'comp_off'
                                ? 'text-sky-800 dark:text-sky-300'
                                : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {status === 'empty' ? '' : getDayStatusLabel(status)}
                  </span>
                  <span className="hidden sm:block font-mono text-[10px] tabular-nums text-slate-600 dark:text-slate-400 truncate">
                    {record?.onCall?.enabled
                      ? `${record.onCall.hours} س`
                      : regMinutes > 0
                        ? formatArabicDuration(regMinutes)
                        : ''}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Helpful instruction note */}
      <p className="text-xs text-slate-500 dark:text-slate-400 text-center">
        اضغط على أي يوم في التقويم لتعديل البصمات، تسجيل استدعاء، أو إضافة ملاحظة.
      </p>
    </div>
  );
};
