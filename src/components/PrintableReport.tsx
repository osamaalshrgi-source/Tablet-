import React from 'react';
import { AppSettings, AttendanceRecord } from '../types/attendance';
import {
  ARABIC_MONTHS,
  ARABIC_WEEKDAYS_FULL,
  classifyDayStatus,
  computeMonthlyStats,
  formatArabicDuration,
  formatDurationMinutes,
  getDayStatusLabel,
  getMonthKey,
  getRecordRegularMinutes,
  pad2,
  parseDateKey,
} from '../utils/attendanceEngine';

interface PrintableReportProps {
  year: number;
  month: number;
  records: AttendanceRecord[];
  settings: AppSettings;
}

/**
 * Hidden on screen, rendered natively on A4 Arabic RTL print / Save as PDF.
 * Native browser printing ensures 100% correct Arabic shaping and Cairo typography.
 */
export const PrintableReport: React.FC<PrintableReportProps> = ({
  year,
  month,
  records,
  settings,
}) => {
  const stats = computeMonthlyStats(records, year, month, settings.weeklyOffDays);
  const prefix = getMonthKey(year, month);
  const recordMap = new Map<string, AttendanceRecord>();
  for (const r of records) {
    if (r.date.startsWith(prefix)) recordMap.set(r.date, r);
  }
  const daysInMonth = new Date(year, month, 0).getDate();

  return (
    <div className="print-only text-[#0D1B2A] bg-white font-sans" dir="rtl">
      {/* Header Banner */}
      <div className="flex items-start justify-between pb-4 border-b-2 border-[#0D1B2A]">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#0D1B2A]">
            تقرير الحضور والانصراف الشهري — بصمتي
          </h1>
          <p className="text-xs text-slate-600 mt-1">
            الموظف: {settings.employeeName} · {settings.jobTitle} · {settings.department}
          </p>
        </div>
        <div className="text-left">
          <div className="font-display text-base font-bold text-[#9E7E36]">
            {ARABIC_MONTHS[month - 1]} {year}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
            أُصدر بتاريخ {new Date().toLocaleDateString('ar-EG')}
          </div>
        </div>
      </div>

      {/* KPI Summary Row */}
      <div className="grid grid-cols-4 gap-3 my-5">
        <div className="border border-slate-300 rounded-lg p-3">
          <div className="text-[11px] text-slate-600">أيام الدوام الفعلية</div>
          <div className="font-mono text-lg font-bold mt-1">{stats.actualWorkDays} يوم</div>
        </div>
        <div className="border border-slate-300 rounded-lg p-3">
          <div className="text-[11px] text-slate-600">فترة واحدة / فترتان</div>
          <div className="font-mono text-lg font-bold mt-1">
            {stats.singleShiftDays} / {stats.doubleShiftDays}
          </div>
        </div>
        <div className="border border-slate-300 rounded-lg p-3">
          <div className="text-[11px] text-slate-600">الاستدعاءات</div>
          <div className="font-mono text-lg font-bold mt-1">
            {stats.onCallDays} ({stats.onCallHours} س)
          </div>
        </div>
        <div className="border border-slate-300 rounded-lg p-3">
          <div className="text-[11px] text-slate-600">إجمالي الساعات</div>
          <div className="font-mono text-lg font-bold mt-1">
            {formatArabicDuration(stats.totalMinutes)}
          </div>
        </div>
      </div>

      {/* Daily Table */}
      <table className="w-full border-collapse text-[11px]">
        <thead>
          <tr className="bg-[#0D1B2A] text-white">
            <th className="border border-[#0D1B2A] px-2 py-1.5 text-right">التاريخ</th>
            <th className="border border-[#0D1B2A] px-2 py-1.5 text-right">اليوم</th>
            <th className="border border-[#0D1B2A] px-2 py-1.5 text-right">الحالة</th>
            <th className="border border-[#0D1B2A] px-2 py-1.5 text-center">صباحية</th>
            <th className="border border-[#0D1B2A] px-2 py-1.5 text-center">مسائية</th>
            <th className="border border-[#0D1B2A] px-2 py-1.5 text-center">المدة</th>
            <th className="border border-[#0D1B2A] px-2 py-1.5 text-right">ملاحظات / استدعاء</th>
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: daysInMonth }, (_, i) => {
            const d = i + 1;
            const dateKey = `${prefix}-${pad2(d)}`;
            const rec = recordMap.get(dateKey);
            const dt = parseDateKey(dateKey);
            const status = classifyDayStatus(dateKey, rec, settings.weeklyOffDays);
            const regMin = getRecordRegularMinutes(rec);
            return (
              <tr key={dateKey} className={d % 2 === 0 ? 'bg-slate-50' : 'bg-white'}>
                <td className="border border-slate-200 px-2 py-1 font-mono">{dateKey}</td>
                <td className="border border-slate-200 px-2 py-1">
                  {ARABIC_WEEKDAYS_FULL[dt.getDay()]}
                </td>
                <td className="border border-slate-200 px-2 py-1">{getDayStatusLabel(status)}</td>
                <td className="border border-slate-200 px-2 py-1 text-center font-mono" dir="ltr">
                  {rec?.firstIn || rec?.firstOut
                    ? `${rec.firstIn ?? '--:--'} - ${rec.firstOut ?? '--:--'}`
                    : '—'}
                </td>
                <td className="border border-slate-200 px-2 py-1 text-center font-mono" dir="ltr">
                  {rec?.shiftMode === 'double' && (rec.secondIn || rec.secondOut)
                    ? `${rec.secondIn ?? '--:--'} - ${rec.secondOut ?? '--:--'}`
                    : '—'}
                </td>
                <td className="border border-slate-200 px-2 py-1 text-center font-mono">
                  {rec?.onCall?.enabled
                    ? `${rec.onCall.hours} س`
                    : regMin > 0
                      ? formatDurationMinutes(regMin)
                      : '—'}
                </td>
                <td className="border border-slate-200 px-2 py-1">
                  {rec?.onCall?.enabled
                    ? `استدعاء (${rec.onCall.compensation === 'cash' ? 'بدل مالي' : 'راحة بديلة'}): ${rec.onCall.reason}`
                    : rec?.note ?? ''}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      {/* Footer signatures */}
      <div className="print-break-inside-avoid grid grid-cols-2 gap-10 mt-10 pt-6 border-t border-slate-300 text-xs text-slate-600">
        <div>
          <p className="font-semibold text-[#0D1B2A]">توقيع الموظف: {settings.employeeName}</p>
          <div className="h-8 border-b border-dashed border-slate-400 mt-4" />
        </div>
        <div>
          <p className="font-semibold text-[#0D1B2A]">اعتماد المدير المباشر</p>
          <div className="h-8 border-b border-dashed border-slate-400 mt-4" />
        </div>
      </div>
    </div>
  );
};
