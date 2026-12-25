import React, { useEffect, useState } from 'react';
import { X, Trash2, Save, AlertTriangle, PhoneCall } from 'lucide-react';
import {
  AttendanceRecord,
  CompensationType,
  ShiftMode,
} from '../types/attendance';
import {
  ARABIC_MONTHS,
  ARABIC_WEEKDAYS_FULL,
  formatArabicDuration,
  getPeriodMinutes,
  isWeeklyOffDate,
  parseDateKey,
} from '../utils/attendanceEngine';

interface DayEditorModalProps {
  dateKey: string | null;
  record: AttendanceRecord | undefined;
  defaultShiftMode: ShiftMode;
  weeklyOffDays: number[];
  onClose: () => void;
  onSave: (record: AttendanceRecord) => void;
  onDelete: (dateKey: string) => void;
}

export const DayEditorModal: React.FC<DayEditorModalProps> = ({
  dateKey,
  record,
  defaultShiftMode,
  weeklyOffDays,
  onClose,
  onSave,
  onDelete,
}) => {
  const [shiftMode, setShiftMode] = useState<ShiftMode>(defaultShiftMode);
  const [firstIn, setFirstIn] = useState('');
  const [firstOut, setFirstOut] = useState('');
  const [secondIn, setSecondIn] = useState('');
  const [secondOut, setSecondOut] = useState('');
  const [isOffDay, setIsOffDay] = useState(false);
  const [isCompOffDay, setIsCompOffDay] = useState(false);
  const [onCallEnabled, setOnCallEnabled] = useState(false);
  const [onCallReason, setOnCallReason] = useState('');
  const [onCallHours, setOnCallHours] = useState('4');
  const [onCallComp, setOnCallComp] = useState<CompensationType>('cash');
  const [note, setNote] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!dateKey) return;
    setShiftMode(record?.shiftMode ?? defaultShiftMode);
    setFirstIn(record?.firstIn ?? '');
    setFirstOut(record?.firstOut ?? '');
    setSecondIn(record?.secondIn ?? '');
    setSecondOut(record?.secondOut ?? '');
    setIsOffDay(Boolean(record?.isOffDay));
    setIsCompOffDay(Boolean(record?.isCompOffDay));
    setOnCallEnabled(Boolean(record?.onCall?.enabled));
    setOnCallReason(record?.onCall?.reason ?? '');
    setOnCallHours(record?.onCall?.hours ? String(record.onCall.hours) : '4');
    setOnCallComp(record?.onCall?.compensation ?? 'cash');
    setNote(record?.note ?? '');
    setFormError(null);
  }, [dateKey, record, defaultShiftMode]);

  useEffect(() => {
    if (!dateKey) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [dateKey, onClose]);

  if (!dateKey) return null;

  const parsedDate = parseDateKey(dateKey);
  const formattedHeading = `${ARABIC_WEEKDAYS_FULL[parsedDate.getDay()]}، ${parsedDate.getDate()} ${ARABIC_MONTHS[parsedDate.getMonth()]} ${parsedDate.getFullYear()}`;
  const isWeeklyOff = isWeeklyOffDate(dateKey, weeklyOffDays);

  const p1Min = getPeriodMinutes(firstIn || undefined, firstOut || undefined);
  const p2Min =
    shiftMode === 'double'
      ? getPeriodMinutes(secondIn || undefined, secondOut || undefined)
      : 0;
  const totalRegularMin = p1Min + p2Min;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (onCallEnabled) {
      const parsedHours = Number(onCallHours);
      if (!onCallReason.trim()) {
        setFormError('يرجى إدخال سبب الاستدعاء.');
        return;
      }
      if (Number.isNaN(parsedHours) || parsedHours <= 0 || parsedHours > 24) {
        setFormError('عدد ساعات الاستدعاء يجب أن يكون بين 0.5 و 24 ساعة.');
        return;
      }
    }

    const updated: AttendanceRecord = {
      date: dateKey,
      shiftMode,
      firstIn: !isCompOffDay && firstIn ? firstIn : undefined,
      firstOut: !isCompOffDay && firstOut ? firstOut : undefined,
      secondIn: !isCompOffDay && shiftMode === 'double' && secondIn ? secondIn : undefined,
      secondOut: !isCompOffDay && shiftMode === 'double' && secondOut ? secondOut : undefined,
      isOffDay: isOffDay || (isWeeklyOff && !firstIn && !secondIn),
      isCompOffDay,
      onCall: onCallEnabled
        ? {
            enabled: true,
            reason: onCallReason.trim(),
            hours: Number(onCallHours),
            compensation: onCallComp,
          }
        : undefined,
      note: note.trim() || undefined,
      updatedAt: new Date().toISOString(),
    };
    onSave(updated);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#09131F]/65 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="day-editor-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-lg max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#0D1B2A] border border-slate-200 dark:border-[#1E324B] shadow-2xl">
        {/* Grab handle on mobile */}
        <div className="sm:hidden w-10 h-1.5 rounded-full bg-slate-300 dark:bg-slate-600 mx-auto mt-3" />

        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-5 pt-4 pb-3 border-b border-slate-200 dark:border-[#1E324B]">
          <div>
            <h2 id="day-editor-title" className="font-display text-lg font-bold text-[#0D1B2A] dark:text-white">
              تعديل سجل اليوم
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 tabular-nums">
              {formattedHeading}
              {isWeeklyOff ? ' · إجازة أسبوعية' : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق نافذة التعديل"
            className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-slate-500 hover:text-[#0D1B2A] hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-[#152538] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-5">
          {formError && (
            <div className="flex items-center gap-2 rounded-xl border border-red-300 dark:border-red-800/70 bg-red-50 dark:bg-red-950/40 px-3.5 py-2.5 text-sm text-red-800 dark:text-red-200">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {/* Day classification quick toggles */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => {
                const next = !onCallEnabled;
                setOnCallEnabled(next);
                if (next) setIsCompOffDay(false);
              }}
              className={`min-h-[44px] rounded-xl border px-3 py-2 text-sm font-medium flex items-center justify-center gap-2 transition-colors ${
                onCallEnabled
                  ? 'border-[#C6A75E] bg-[#C6A75E]/15 text-[#7A5E1E] dark:text-[#E5C97F]'
                  : 'border-slate-200 dark:border-[#1E324B] text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#152538]'
              }`}
            >
              <PhoneCall className="w-4 h-4" />
              استدعاء في إجازة
            </button>
            <button
              type="button"
              onClick={() => {
                const next = !isCompOffDay;
                setIsCompOffDay(next);
                if (next) {
                  setOnCallEnabled(false);
                  setIsOffDay(true);
                }
              }}
              className={`min-h-[44px] rounded-xl border px-3 py-2 text-sm font-medium transition-colors ${
                isCompOffDay
                  ? 'border-sky-500 bg-sky-500/12 text-sky-800 dark:text-sky-300'
                  : 'border-slate-200 dark:border-[#1E324B] text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#152538]'
              }`}
            >
              يوم راحة بديل
            </button>
          </div>

          {/* On-call details */}
          {onCallEnabled && (
            <div className="rounded-xl border border-[#C6A75E]/40 bg-[#FBF7EC] dark:bg-[#1A2634] p-4 space-y-3.5">
              <div>
                <label htmlFor="modal-oncall-reason" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  سبب الاستدعاء
                </label>
                <input
                  id="modal-oncall-reason"
                  type="text"
                  value={onCallReason}
                  onChange={(e) => setOnCallReason(e.target.value)}
                  placeholder="مثال: صيانة طارئة للخادم الرئيسي"
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-[#2A4361] bg-white dark:bg-[#0D1B2A] px-3 text-sm text-[#0D1B2A] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#C6A75E]"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="modal-oncall-hours" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    عدد الساعات
                  </label>
                  <input
                    id="modal-oncall-hours"
                    type="number"
                    min="0.5"
                    max="24"
                    step="0.5"
                    value={onCallHours}
                    onChange={(e) => setOnCallHours(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-[#2A4361] bg-white dark:bg-[#0D1B2A] px-3 text-sm font-mono tabular-nums text-[#0D1B2A] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#C6A75E]"
                  />
                </div>
                <div>
                  <span className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    نوع التعويض
                  </span>
                  <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-[#09131F]">
                    <button
                      type="button"
                      onClick={() => setOnCallComp('cash')}
                      className={`min-h-[36px] rounded-lg text-xs font-medium transition-colors ${
                        onCallComp === 'cash'
                          ? 'bg-[#0D1B2A] text-white dark:bg-[#C6A75E] dark:text-[#0D1B2A]'
                          : 'text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      بدل مالي
                    </button>
                    <button
                      type="button"
                      onClick={() => setOnCallComp('comp_day')}
                      className={`min-h-[36px] rounded-lg text-xs font-medium transition-colors ${
                        onCallComp === 'comp_day'
                          ? 'bg-[#0D1B2A] text-white dark:bg-[#C6A75E] dark:text-[#0D1B2A]'
                          : 'text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      راحة بديلة
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Regular shift punches */}
          {!isCompOffDay && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm font-semibold text-[#0D1B2A] dark:text-white">
                  نظام الدوام
                </span>
                <div className="inline-flex rounded-xl p-1 bg-slate-100 dark:bg-[#09131F] border border-slate-200 dark:border-[#1E324B]">
                  <button
                    type="button"
                    onClick={() => setShiftMode('single')}
                    className={`min-h-[36px] px-3 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                      shiftMode === 'single'
                        ? 'bg-white dark:bg-[#1E324B] text-[#0D1B2A] dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    فترة واحدة
                  </button>
                  <button
                    type="button"
                    onClick={() => setShiftMode('double')}
                    className={`min-h-[36px] px-3 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                      shiftMode === 'double'
                        ? 'bg-white dark:bg-[#1E324B] text-[#0D1B2A] dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    فترتان
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    {shiftMode === 'double' ? 'الفترة الصباحية' : 'بصمات الدوام'}
                  </span>
                  {p1Min > 0 && (
                    <span className="text-xs font-mono tabular-nums text-[#8F7028] dark:text-[#D6BC7E]">
                      {formatArabicDuration(p1Min)}
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="modal-first-in" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                      دخول
                    </label>
                    <input
                      id="modal-first-in"
                      type="time"
                      value={firstIn}
                      onChange={(e) => setFirstIn(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-[#2A4361] bg-white dark:bg-[#152538] px-3 text-sm font-mono tabular-nums text-[#0D1B2A] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#C6A75E]"
                    />
                  </div>
                  <div>
                    <label htmlFor="modal-first-out" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                      انصراف
                    </label>
                    <input
                      id="modal-first-out"
                      type="time"
                      value={firstOut}
                      onChange={(e) => setFirstOut(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-[#2A4361] bg-white dark:bg-[#152538] px-3 text-sm font-mono tabular-nums text-[#0D1B2A] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#C6A75E]"
                    />
                  </div>
                </div>
              </div>

              {shiftMode === 'double' && (
                <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-[#1E324B]">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                      الفترة المسائية
                    </span>
                    {p2Min > 0 && (
                      <span className="text-xs font-mono tabular-nums text-[#8F7028] dark:text-[#D6BC7E]">
                        {formatArabicDuration(p2Min)}
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="modal-second-in" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                        دخول
                      </label>
                      <input
                        id="modal-second-in"
                        type="time"
                        value={secondIn}
                        onChange={(e) => setSecondIn(e.target.value)}
                        className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-[#2A4361] bg-white dark:bg-[#152538] px-3 text-sm font-mono tabular-nums text-[#0D1B2A] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#C6A75E]"
                      />
                    </div>
                    <div>
                      <label htmlFor="modal-second-out" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                        انصراف
                      </label>
                      <input
                        id="modal-second-out"
                        type="time"
                        value={secondOut}
                        onChange={(e) => setSecondOut(e.target.value)}
                        className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-[#2A4361] bg-white dark:bg-[#152538] px-3 text-sm font-mono tabular-nums text-[#0D1B2A] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#C6A75E]"
                      />
                    </div>
                  </div>
                </div>
              )}

              {totalRegularMin > 0 && (
                <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300 pt-1">
                  <span>إجمالي ساعات الدوام</span>
                  <span className="font-mono font-semibold tabular-nums text-[#0D1B2A] dark:text-[#D6BC7E]">
                    {formatArabicDuration(totalRegularMin)}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Note */}
          <div>
            <label htmlFor="modal-day-note" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
              ملاحظة اليوم (اختياري)
            </label>
            <textarea
              id="modal-day-note"
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="أضف سبباً، مهمة، أو تفاصيل التأخير..."
              className="w-full rounded-xl border border-slate-300 dark:border-[#2A4361] bg-white dark:bg-[#152538] px-3 py-2.5 text-sm text-[#0D1B2A] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#C6A75E] resize-none"
            />
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2.5 pt-2">
            <button
              type="submit"
              className="flex-1 min-h-[46px] rounded-xl bg-[#0D1B2A] hover:bg-[#152538] dark:bg-[#C6A75E] dark:hover:bg-[#D6BC7E] text-white dark:text-[#0D1B2A] font-display font-bold text-sm flex items-center justify-center gap-2 transition-colors"
            >
              <Save className="w-4 h-4" />
              حفظ التعديلات
            </button>
            {record && (
              <button
                type="button"
                onClick={() => {
                  onDelete(dateKey);
                  onClose();
                }}
                aria-label="حذف سجل اليوم"
                className="min-h-[46px] px-4 rounded-xl border border-red-200 dark:border-red-900/60 text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/40 flex items-center justify-center transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};
