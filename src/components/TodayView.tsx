import React, { useEffect, useState } from 'react';
import {
  Fingerprint,
  Clock,
  AlertCircle,
  CheckCircle2,
  Edit3,
  PhoneCall,
  CalendarDays,
  ChevronLeft,
} from 'lucide-react';
import {
  AppSettings,
  AttendanceRecord,
  CompensationType,
  PunchField,
  ShiftMode,
} from '../types/attendance';
import {
  ARABIC_MONTHS,
  ARABIC_WEEKDAYS_FULL,
  classifyDayStatus,
  formatArabicDuration,
  formatDurationSeconds,
  getDayStatusLabel,
  getNextMissingPunch,
  getPeriodMinutes,
  getRecordRegularMinutes,
  isWeeklyOffDate,
  pad2,
  parseDateKey,
  timeToMinutes,
} from '../utils/attendanceEngine';

interface TodayViewProps {
  todayKey: string;
  record: AttendanceRecord | undefined;
  recentRecords: AttendanceRecord[];
  settings: AppSettings;
  onQuickPunch: (field: PunchField, timeValue: string) => void;
  onChangeShiftMode: (mode: ShiftMode) => void;
  onSaveOnCall: (enabled: boolean, reason: string, hours: number, compensation: CompensationType) => void;
  onSaveNote: (note: string) => void;
  onEditDate: (dateKey: string) => void;
  onNavigateCalendar: () => void;
}

function getCurrentTimeHHMM(date: Date): string {
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

export const TodayView: React.FC<TodayViewProps> = ({
  todayKey,
  record,
  recentRecords,
  settings,
  onQuickPunch,
  onChangeShiftMode,
  onSaveOnCall,
  onSaveNote,
  onEditDate,
  onNavigateCalendar,
}) => {
  const [now, setNow] = useState<Date>(() => new Date());
  const [onCallOpen, setOnCallOpen] = useState<boolean>(Boolean(record?.onCall?.enabled));
  const [onCallReason, setOnCallReason] = useState<string>(record?.onCall?.reason ?? '');
  const [onCallHours, setOnCallHours] = useState<string>(
    record?.onCall?.hours ? String(record.onCall.hours) : '4',
  );
  const [onCallComp, setOnCallComp] = useState<CompensationType>(
    record?.onCall?.compensation ?? 'cash',
  );
  const [onCallError, setOnCallError] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState<string>(record?.note ?? '');
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    setOnCallOpen(Boolean(record?.onCall?.enabled));
    setOnCallReason(record?.onCall?.reason ?? '');
    setOnCallHours(record?.onCall?.hours ? String(record.onCall.hours) : '4');
    setOnCallComp(record?.onCall?.compensation ?? 'cash');
    setNoteDraft(record?.note ?? '');
  }, [record?.date, record?.onCall?.enabled, record?.onCall?.reason, record?.onCall?.hours, record?.onCall?.compensation, record?.note]);

  const showToast = (msg: string) => {
    setFeedbackMessage(msg);
    setTimeout(() => setFeedbackMessage((prev) => (prev === msg ? null : prev)), 2800);
  };

  const todayDate = parseDateKey(todayKey);
  const isOffToday = isWeeklyOffDate(todayKey, settings.weeklyOffDays);
  const shiftMode: ShiftMode = record?.shiftMode ?? settings.defaultShiftMode;
  const nextPunch = getNextMissingPunch(record, isOffToday, settings.defaultShiftMode);

  // Compute live elapsed work seconds
  const currentDaySeconds =
    now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();

  const completedRegularMinutes = getRecordRegularMinutes(record);
  let activeElapsedSeconds = 0;
  if (nextPunch.activeStartTime) {
    const startSec = timeToMinutes(nextPunch.activeStartTime) * 60;
    activeElapsedSeconds =
      currentDaySeconds >= startSec
        ? currentDaySeconds - startSec
        : 86400 - startSec + currentDaySeconds;
  }
  const totalLiveSeconds = completedRegularMinutes * 60 + activeElapsedSeconds;

  const p1Minutes = getPeriodMinutes(record?.firstIn, record?.firstOut);
  const p2Minutes =
    shiftMode === 'double' ? getPeriodMinutes(record?.secondIn, record?.secondOut) : 0;

  const handlePrimaryPunch = () => {
    if (!nextPunch.field) {
      onEditDate(todayKey);
      return;
    }
    const hhmm = getCurrentTimeHHMM(new Date());
    onQuickPunch(nextPunch.field, hhmm);
    showToast(`تم تسجيل «${nextPunch.label.replace('تسجيل ', '')}» الساعة ${hhmm}`);
  };

  const handleOnCallToggle = () => {
    if (record?.onCall?.enabled) {
      onSaveOnCall(false, '', 0, 'cash');
      setOnCallOpen(false);
      showToast('تم إلغاء حالة الاستدعاء لليوم.');
    } else {
      setOnCallOpen((prev) => !prev);
      setOnCallError(null);
    }
  };

  const handleOnCallSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const hoursNum = Number(onCallHours);
    if (!onCallReason.trim()) {
      setOnCallError('يرجى كتابة سبب الاستدعاء.');
      return;
    }
    if (Number.isNaN(hoursNum) || hoursNum <= 0 || hoursNum > 24) {
      setOnCallError('يرجى إدخال عدد ساعات صحيح (0.5 إلى 24).');
      return;
    }
    setOnCallError(null);
    onSaveOnCall(true, onCallReason.trim(), hoursNum, onCallComp);
    showToast('تم توثيق الاستدعاء بنجاح.');
  };

  const handleNoteBlur = () => {
    if ((record?.note ?? '') !== noteDraft.trim()) {
      onSaveNote(noteDraft.trim());
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Greeting & Unboxed Date Metadata */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {ARABIC_WEEKDAYS_FULL[todayDate.getDay()]}
            <span className="mx-1.5" aria-hidden="true">·</span>
            <span className="tabular-nums">
              {todayDate.getDate()} {ARABIC_MONTHS[todayDate.getMonth()]} {todayDate.getFullYear()}
            </span>
            <span className="mx-1.5" aria-hidden="true">·</span>
            <span>{isOffToday ? 'يوم إجازة أسبوعية' : 'يوم دوام رسمي'}</span>
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0D1B2A] dark:text-white mt-1">
            مرحباً، {settings.employeeName.split(' ')[0]}
          </h1>
        </div>

        {/* Interactive Shift Mode Switch */}
        <div
          className="inline-flex items-center p-1 rounded-xl bg-slate-200/75 dark:bg-[#0D1B2A] border border-slate-200 dark:border-[#1E324B] self-start sm:self-auto"
          role="group"
          aria-label="نظام الدوام لليوم"
        >
          <button
            type="button"
            onClick={() => onChangeShiftMode('single')}
            className={`min-h-[38px] px-4 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              shiftMode === 'single'
                ? 'bg-white dark:bg-[#C6A75E] text-[#0D1B2A] shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-[#0D1B2A] dark:hover:text-white'
            }`}
          >
            فترة واحدة
          </button>
          <button
            type="button"
            onClick={() => onChangeShiftMode('double')}
            className={`min-h-[38px] px-4 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              shiftMode === 'double'
                ? 'bg-white dark:bg-[#C6A75E] text-[#0D1B2A] shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-[#0D1B2A] dark:hover:text-white'
            }`}
          >
            فترتان (صباحية / مسائية)
          </button>
        </div>
      </div>

      {/* Transient confirmation feedback */}
      {feedbackMessage && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-[#C6A75E]/50 bg-[#FBF7EC] dark:bg-[#172638] px-4 py-2.5 text-sm font-medium text-[#6B5117] dark:text-[#E7CA82]"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedbackMessage}</span>
        </div>
      )}

      {/* Main 2-column Desktop Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Focal Anchor Card: Live Timer & One-Tap Check-in/out */}
        <section
          aria-label="تسجيل البصمة السريع"
          className="lg:col-span-7 rounded-2xl bg-[#0D1B2A] text-white border border-[#1E324B] p-6 sm:p-8 flex flex-col justify-between gap-6 shadow-sm"
        >
          {/* Smart Status Banner inside navy focal card */}
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-medium">
                {nextPunch.isComplete ? (
                  <CheckCircle2 className="w-4 h-4 text-[#C6A75E] shrink-0" />
                ) : nextPunch.isMissingWarning ? (
                  <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
                ) : (
                  <Clock className="w-4 h-4 text-[#C6A75E] shrink-0" />
                )}
                <span className={nextPunch.isMissingWarning ? 'text-amber-300' : 'text-[#D6BC7E]'}>
                  {nextPunch.isComplete
                    ? 'حالة اليوم: مكتمل'
                    : nextPunch.isMissingWarning
                      ? 'تنبيه البصمة القادمة'
                      : 'جاهز للتسجيل'}
                </span>
              </div>
              <p className="text-sm text-slate-200 leading-relaxed max-w-md">
                {nextPunch.shortHint}
              </p>
            </div>
            <div className="text-left shrink-0">
              <span className="block text-[11px] text-slate-400">الوقت الحالي</span>
              <span className="font-mono text-lg font-semibold tabular-nums text-white" dir="ltr">
                {pad2(now.getHours())}:{pad2(now.getMinutes())}
                <span className="text-slate-400 text-sm">:{pad2(now.getSeconds())}</span>
              </span>
            </div>
          </div>

          {/* Giant Live Elapsed Counter */}
          <div className="py-4 border-y border-[#1E324B] flex flex-col items-center text-center gap-1.5">
            <span className="text-xs text-slate-400 font-medium">
              {nextPunch.activeStartTime
                ? `الوقت المنقضي منذ ${nextPunch.activeStartTime}`
                : 'إجمالي ساعات دوام اليوم'}
            </span>
            <div
              data-testid="live-elapsed-timer"
              className="font-mono text-4xl sm:text-5xl font-semibold tracking-tight tabular-nums text-white"
              dir="ltr"
            >
              {formatDurationSeconds(totalLiveSeconds)}
            </div>
            {record?.onCall?.enabled && (
              <span className="text-xs text-[#D6BC7E] mt-1">
                بالإضافة إلى {record.onCall.hours} س استدعاء ({record.onCall.compensation === 'cash' ? 'بدل مالي' : 'يوم راحة بديل'})
              </span>
            )}
          </div>

          {/* Primary One-Tap Fingerprint Button + Manual Edit */}
          <div className="flex flex-col sm:flex-row items-stretch gap-3">
            <button
              type="button"
              onClick={handlePrimaryPunch}
              className="flex-1 min-h-[56px] px-6 rounded-2xl bg-[#C6A75E] hover:bg-[#D6BC7E] active:scale-[0.99] text-[#0D1B2A] font-display font-extrabold text-base flex items-center justify-center gap-3 transition-all shadow-sm"
            >
              <Fingerprint className="w-6 h-6 shrink-0" />
              <span>{nextPunch.isComplete ? 'مراجعة وتعديل اليوم' : nextPunch.label}</span>
            </button>

            <button
              type="button"
              onClick={() => onEditDate(todayKey)}
              className="min-h-[56px] px-5 rounded-2xl border border-[#2A4361] hover:bg-[#152538] text-slate-100 text-sm font-semibold flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
            >
              <Edit3 className="w-4 h-4 text-[#C6A75E]" />
              تعديل يدوي
            </button>
          </div>
        </section>

        {/* Right Column: Today's Shift Periods Timeline */}
        <section
          aria-label="فترات الدوام لليوم"
          className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#0D1B2A] border border-slate-200 dark:border-[#1E324B] p-5 sm:p-6 flex flex-col gap-5"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-[#0D1B2A] dark:text-white">
              سجل بصمات اليوم
            </h2>
            <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
              {completedRegularMinutes > 0 ? formatArabicDuration(completedRegularMinutes) : 'لم تكتمل بعد'}
            </span>
          </div>

          <div className="space-y-4 flex-1">
            {/* Period 1 */}
            <div className="rounded-xl bg-slate-50 dark:bg-[#152538] border border-slate-200/80 dark:border-[#1E324B] p-4 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#0D1B2A] dark:text-slate-100">
                  {shiftMode === 'double' ? 'الفترة الصباحية' : 'الفترة الأساسية'}
                </span>
                <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  {p1Minutes > 0
                    ? formatArabicDuration(p1Minutes)
                    : `الافتراضي ${shiftMode === 'double' ? settings.defaultMorningIn : settings.defaultSingleIn}`}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3 pt-1 border-t border-slate-200/70 dark:border-[#1E324B]">
                <div>
                  <span className="block text-[11px] text-slate-500 dark:text-slate-400">الدخول</span>
                  <span className="block font-mono text-lg font-semibold tabular-nums text-[#0D1B2A] dark:text-white mt-0.5">
                    {record?.firstIn ?? '--:--'}
                  </span>
                </div>
                <div>
                  <span className="block text-[11px] text-slate-500 dark:text-slate-400">الانصراف</span>
                  <span
                    className={`block font-mono text-lg font-semibold tabular-nums mt-0.5 ${
                      record?.firstOut
                        ? 'text-[#0D1B2A] dark:text-white'
                        : record?.firstIn
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-slate-400 dark:text-slate-500'
                    }`}
                  >
                    {record?.firstOut ?? '--:--'}
                  </span>
                </div>
              </div>
            </div>

            {/* Period 2 (only double shift) */}
            {shiftMode === 'double' && (
              <div className="rounded-xl bg-slate-50 dark:bg-[#152538] border border-slate-200/80 dark:border-[#1E324B] p-4 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#0D1B2A] dark:text-slate-100">
                    الفترة المسائية
                  </span>
                  <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    {p2Minutes > 0
                      ? formatArabicDuration(p2Minutes)
                      : `الافتراضي ${settings.defaultEveningIn}`}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-3 pt-1 border-t border-slate-200/70 dark:border-[#1E324B]">
                  <div>
                    <span className="block text-[11px] text-slate-500 dark:text-slate-400">الدخول</span>
                    <span className="block font-mono text-lg font-semibold tabular-nums text-[#0D1B2A] dark:text-white mt-0.5">
                      {record?.secondIn ?? '--:--'}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[11px] text-slate-500 dark:text-slate-400">الانصراف</span>
                    <span
                      className={`block font-mono text-lg font-semibold tabular-nums mt-0.5 ${
                        record?.secondOut
                          ? 'text-[#0D1B2A] dark:text-white'
                          : record?.secondIn
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-slate-400 dark:text-slate-500'
                      }`}
                    >
                      {record?.secondOut ?? '--:--'}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Quick daily note */}
          <div>
            <label htmlFor="today-note-input" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              ملاحظة سريعة لليوم
            </label>
            <input
              id="today-note-input"
              type="text"
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
              onBlur={handleNoteBlur}
              placeholder="مثال: اجتماع ميداني أو سبب التأخير..."
              className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-[#1E324B] bg-slate-50 dark:bg-[#152538] px-3 text-sm text-[#0D1B2A] dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#C6A75E]"
            />
          </div>
        </section>
      </div>

      {/* Bottom Split: Quick On-Call Card + Recent Days Log */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* On-Call Toggle Card */}
        <section
          aria-label="استدعاء في يوم إجازة"
          className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#0D1B2A] border border-slate-200 dark:border-[#1E324B] p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <PhoneCall className="w-4 h-4 text-[#C6A75E]" />
                <h2 className="font-display text-base font-bold text-[#0D1B2A] dark:text-white">
                  استدعاء في يوم إجازة
                </h2>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                سجّل العمل الطارئ أو المناوبة مع تحديد السبب ونوع التعويض.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={Boolean(record?.onCall?.enabled || onCallOpen)}
              aria-label="تفعيل استدعاء في يوم إجازة"
              onClick={handleOnCallToggle}
              className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                record?.onCall?.enabled || onCallOpen
                  ? 'bg-[#C6A75E]'
                  : 'bg-slate-300 dark:bg-[#1E324B]'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                  record?.onCall?.enabled || onCallOpen ? '-translate-x-6' : '-translate-x-1'
                }`}
              />
            </button>
          </div>

          {!onCallOpen && (
            <div className="pt-3 border-t border-slate-100 dark:border-[#1E324B] flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>إجمالي استدعاءات السجلات المحفوظة</span>
              <span className="font-mono font-semibold tabular-nums text-[#0D1B2A] dark:text-[#D6BC7E]">
                {recentRecords.filter((r) => r.onCall?.enabled).length} أيام ·{' '}
                {recentRecords
                  .reduce((sum, r) => sum + (r.onCall?.enabled ? r.onCall.hours : 0), 0)
                  .toFixed(1)}{' '}
                س
              </span>
            </div>
          )}

          {onCallOpen && (
            <form onSubmit={handleOnCallSubmit} className="space-y-3.5 pt-3 border-t border-slate-100 dark:border-[#1E324B]">
              {onCallError && (
                <p className="text-xs text-red-700 dark:text-red-300">{onCallError}</p>
              )}
              <div>
                <label htmlFor="oncall-reason-input" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  سبب الاستدعاء
                </label>
                <input
                  id="oncall-reason-input"
                  type="text"
                  value={onCallReason}
                  onChange={(e) => setOnCallReason(e.target.value)}
                  placeholder="مثال: عطل شبكة طارئ في الفرع الرئيسي"
                  className="w-full min-h-[42px] rounded-xl border border-slate-300 dark:border-[#2A4361] bg-slate-50 dark:bg-[#152538] px-3 text-sm text-[#0D1B2A] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#C6A75E]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="oncall-hours-input" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    عدد الساعات
                  </label>
                  <input
                    id="oncall-hours-input"
                    type="number"
                    min="0.5"
                    max="24"
                    step="0.5"
                    value={onCallHours}
                    onChange={(e) => setOnCallHours(e.target.value)}
                    className="w-full min-h-[42px] rounded-xl border border-slate-300 dark:border-[#2A4361] bg-slate-50 dark:bg-[#152538] px-3 text-sm font-mono tabular-nums text-[#0D1B2A] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#C6A75E]"
                  />
                </div>
                <div>
                  <span className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    التعويض
                  </span>
                  <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#152538]">
                    <button
                      type="button"
                      onClick={() => setOnCallComp('cash')}
                      className={`min-h-[34px] rounded-lg text-[11px] font-semibold transition-colors ${
                        onCallComp === 'cash'
                          ? 'bg-[#0D1B2A] text-white dark:bg-[#C6A75E] dark:text-[#0D1B2A]'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      بدل مالي
                    </button>
                    <button
                      type="button"
                      onClick={() => setOnCallComp('comp_day')}
                      className={`min-h-[34px] rounded-lg text-[11px] font-semibold transition-colors ${
                        onCallComp === 'comp_day'
                          ? 'bg-[#0D1B2A] text-white dark:bg-[#C6A75E] dark:text-[#0D1B2A]'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      راحة بديلة
                    </button>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                className="w-full min-h-[44px] rounded-xl bg-[#0D1B2A] hover:bg-[#152538] dark:bg-[#C6A75E] dark:hover:bg-[#D6BC7E] text-white dark:text-[#0D1B2A] text-sm font-display font-bold transition-colors"
              >
                {record?.onCall?.enabled ? 'تحديث بيانات الاستدعاء' : 'حفظ سجل الاستدعاء'}
              </button>
            </form>
          )}
        </section>

        {/* Recent Days List */}
        <section
          aria-label="أحدث السجلات"
          className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#0D1B2A] border border-slate-200 dark:border-[#1E324B] overflow-hidden"
        >
          <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-slate-100 dark:border-[#1E324B]">
            <h2 className="font-display text-base font-bold text-[#0D1B2A] dark:text-white">
              أحدث الأيام المسجلة
            </h2>
            <button
              type="button"
              onClick={onNavigateCalendar}
              className="text-xs font-semibold text-[#9E7E36] dark:text-[#D6BC7E] hover:underline flex items-center gap-1 whitespace-nowrap"
            >
              <CalendarDays className="w-3.5 h-3.5" />
              عرض التقويم
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
          </div>

          {recentRecords.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              لا توجد سجلات بعد — ابدأ بتسجيل أول بصمة لليوم.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-[#1E324B]">
              {recentRecords.slice(0, 6).map((item) => {
                const status = classifyDayStatus(item.date, item, settings.weeklyOffDays);
                const dt = parseDateKey(item.date);
                const regMin = getRecordRegularMinutes(item);

                return (
                  <button
                    key={item.date}
                    type="button"
                    onClick={() => onEditDate(item.date)}
                    className="w-full px-5 sm:px-6 py-3.5 flex items-center justify-between gap-4 text-right hover:bg-slate-50 dark:hover:bg-[#152538]/70 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#0D1B2A] dark:text-white truncate">
                        {ARABIC_WEEKDAYS_FULL[dt.getDay()]} {dt.getDate()} {ARABIC_MONTHS[dt.getMonth()]}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                        <span
                          className={
                            status === 'missing'
                              ? 'text-amber-700 dark:text-amber-400 font-medium'
                              : status === 'on_call'
                                ? 'text-[#9E7E36] dark:text-[#D6BC7E] font-medium'
                                : ''
                          }
                        >
                          {getDayStatusLabel(status)}
                        </span>
                        {item.firstIn && (
                          <>
                            <span className="mx-1.5" aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums" dir="ltr">
                              {item.firstIn}–{item.firstOut ?? '--:--'}
                            </span>
                          </>
                        )}
                        {item.shiftMode === 'double' && item.secondIn && (
                          <>
                            <span className="mx-1.5" aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums" dir="ltr">
                              {item.secondIn}–{item.secondOut ?? '--:--'}
                            </span>
                          </>
                        )}
                      </p>
                    </div>
                    <div className="text-left shrink-0">
                      <span className="font-mono text-xs font-semibold tabular-nums text-[#0D1B2A] dark:text-slate-200">
                        {item.onCall?.enabled
                          ? `${item.onCall.hours} س`
                          : regMin > 0
                            ? formatArabicDuration(regMin)
                            : '—'}
                      </span>
                    </div>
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
