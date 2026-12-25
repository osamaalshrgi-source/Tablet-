import {
  AppSettings,
  AttendanceRecord,
  BackupPayload,
  DailyChartPoint,
  DayStatus,
  MonthlyStats,
  NextPunchAction,
  PunchField,
} from '../types/attendance';

export const DEFAULT_SETTINGS: AppSettings = {
  employeeName: 'أسامة الشرقي',
  jobTitle: 'مهندس أنظمة وتشغيل',
  department: 'إدارة التقنية والمشاريع',
  defaultShiftMode: 'double',
  defaultSingleIn: '08:00',
  defaultSingleOut: '16:00',
  defaultMorningIn: '08:00',
  defaultMorningOut: '12:30',
  defaultEveningIn: '16:00',
  defaultEveningOut: '20:00',
  weeklyOffDays: [5, 6], // Friday & Saturday
  theme: 'dark',
  reminders: {
    enabled: true,
    morningIn: '07:50',
    morningOut: '12:25',
    eveningIn: '15:50',
    eveningOut: '19:55',
    minutesBefore: 10,
  },
};

export const ARABIC_MONTHS = [
  'يناير',
  'فبراير',
  'مارس',
  'أبريل',
  'مايو',
  'يونيو',
  'يوليو',
  'أغسطس',
  'سبتمبر',
  'أكتوبر',
  'نوفمبر',
  'ديسمبر',
];

export const ARABIC_WEEKDAYS_SHORT = [
  'أحد',
  'إثنين',
  'ثلاثاء',
  'أربعاء',
  'خميس',
  'جمعة',
  'سبت',
];

export const ARABIC_WEEKDAYS_FULL = [
  'الأحد',
  'الإثنين',
  'الثلاثاء',
  'الأربعاء',
  'الخميس',
  'الجمعة',
  'السبت',
];

export function pad2(value: number): string {
  return String(Math.floor(value)).padStart(2, '0');
}

export function formatDateKey(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0);
}

export function getMonthKey(year: number, month: number): string {
  return `${year}-${pad2(month)}`;
}

export function isValidTimeString(value?: string): value is string {
  if (!value) return false;
  return /^([01]\d|2[0-3]):([0-5]\d)$/.test(value);
}

export function timeToMinutes(value: string): number {
  const [h, m] = value.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function minutesToTime(totalMinutes: number): string {
  const normalized = ((totalMinutes % 1440) + 1440) % 1440;
  return `${pad2(Math.floor(normalized / 60))}:${pad2(normalized % 60)}`;
}

export function formatDurationMinutes(totalMinutes: number): string {
  const safe = Math.max(0, Math.round(totalMinutes));
  const hours = Math.floor(safe / 60);
  const minutes = safe % 60;
  return `${pad2(hours)}:${pad2(minutes)}`;
}

export function formatArabicDuration(totalMinutes: number): string {
  const safe = Math.max(0, Math.round(totalMinutes));
  const hours = Math.floor(safe / 60);
  const minutes = safe % 60;
  if (hours === 0 && minutes === 0) return '0 د';
  if (hours === 0) return `${minutes} د`;
  if (minutes === 0) return `${hours} س`;
  return `${hours} س ${minutes} د`;
}

export function formatDurationSeconds(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  return `${pad2(h)}:${pad2(m)}:${pad2(s)}`;
}

/**
 * Computes duration in minutes between two HH:mm strings.
 * Handles cross-midnight shifts safely (e.g., 22:00 -> 02:00 = 240 min).
 */
export function getPeriodMinutes(start?: string, end?: string): number {
  if (!isValidTimeString(start) || !isValidTimeString(end)) return 0;
  const startMin = timeToMinutes(start);
  const endMin = timeToMinutes(end);
  if (endMin >= startMin) return endMin - startMin;
  return 1440 - startMin + endMin;
}

export function getRecordRegularMinutes(record?: AttendanceRecord): number {
  if (!record) return 0;
  const p1 = getPeriodMinutes(record.firstIn, record.firstOut);
  const p2 =
    record.shiftMode === 'double'
      ? getPeriodMinutes(record.secondIn, record.secondOut)
      : 0;
  return p1 + p2;
}

export function getRecordTotalMinutes(record?: AttendanceRecord): number {
  if (!record) return 0;
  const regular = getRecordRegularMinutes(record);
  const onCallMinutes =
    record.onCall?.enabled && record.onCall.hours > 0
      ? Math.round(record.onCall.hours * 60)
      : 0;
  return regular + onCallMinutes;
}

export function hasMissingPunch(record?: AttendanceRecord): boolean {
  if (!record) return false;
  if (record.isCompOffDay || record.isOffDay) return false;

  const hasFirstIn = isValidTimeString(record.firstIn);
  const hasFirstOut = isValidTimeString(record.firstOut);
  const hasSecondIn = isValidTimeString(record.secondIn);
  const hasSecondOut = isValidTimeString(record.secondOut);

  // Incomplete first period
  if (hasFirstIn !== hasFirstOut) return true;

  if (record.shiftMode === 'double') {
    // Incomplete second period
    if (hasSecondIn !== hasSecondOut) return true;
    // User logged only first period without starting second period?
    // That is treated as partial/incomplete if second period is missing on a double-shift day.
    if (hasFirstIn && hasFirstOut && !hasSecondIn && !hasSecondOut) return true;
    // User logged second period without first period
    if (!hasFirstIn && !hasFirstOut && hasSecondIn && hasSecondOut) return true;
  }

  return false;
}

export function isWeeklyOffDate(dateKey: string, weeklyOffDays: number[]): boolean {
  const day = parseDateKey(dateKey).getDay();
  return weeklyOffDays.includes(day);
}

export function classifyDayStatus(
  dateKey: string,
  record: AttendanceRecord | undefined,
  weeklyOffDays: number[],
): DayStatus {
  if (record?.onCall?.enabled) {
    return 'on_call';
  }
  if (record?.isCompOffDay) {
    return 'comp_off';
  }
  if (record && hasMissingPunch(record)) {
    return 'missing';
  }
  if (record) {
    const hasP1 = isValidTimeString(record.firstIn) && isValidTimeString(record.firstOut);
    const hasP2 =
      record.shiftMode === 'double' &&
      isValidTimeString(record.secondIn) &&
      isValidTimeString(record.secondOut);
    if (hasP1 && hasP2) return 'double';
    if (hasP1) return 'single';
    if (record.isOffDay) return 'off';
  }
  if (isWeeklyOffDate(dateKey, weeklyOffDays)) {
    return 'off';
  }
  return 'empty';
}

export function getDayStatusLabel(status: DayStatus): string {
  switch (status) {
    case 'single':
      return 'فترة واحدة';
    case 'double':
      return 'فترتان';
    case 'on_call':
      return 'استدعاء';
    case 'missing':
      return 'بصمة ناقصة';
    case 'comp_off':
      return 'راحة بديلة';
    case 'off':
      return 'إجازة';
    case 'empty':
      return 'غير مسجل';
  }
}

export function getNextMissingPunch(
  record: AttendanceRecord | undefined,
  isOffToday: boolean,
  defaultShiftMode: 'single' | 'double',
): NextPunchAction {
  const shiftMode = record?.shiftMode ?? defaultShiftMode;

  if (record?.onCall?.enabled) {
    return {
      field: null,
      label: 'يوم استدعاء مسجّل',
      shortHint: `تم توثيق استدعاء لمدة ${record.onCall.hours} ساعات (${
        record.onCall.compensation === 'cash' ? 'بدل مالي' : 'يوم راحة بديل'
      }).`,
      isComplete: true,
      isMissingWarning: false,
    };
  }

  if (record?.isCompOffDay) {
    return {
      field: null,
      label: 'يوم راحة بديل',
      shortHint: 'اليوم مسجّل كيوم راحة بديل عن استدعاء سابق.',
      isComplete: true,
      isMissingWarning: false,
    };
  }

  const hasFirstIn = isValidTimeString(record?.firstIn);
  const hasFirstOut = isValidTimeString(record?.firstOut);
  const hasSecondIn = isValidTimeString(record?.secondIn);
  const hasSecondOut = isValidTimeString(record?.secondOut);

  if (!hasFirstIn) {
    if (isOffToday && !record) {
      return {
        field: 'firstIn',
        label: 'تسجيل دخول استثنائي',
        shortHint: 'اليوم إجازة أسبوعية — يمكنك تفعيل الاستدعاء أو تسجيل بصمة استثنائية.',
        isComplete: false,
        isMissingWarning: false,
      };
    }
    return {
      field: 'firstIn',
      label: shiftMode === 'double' ? 'تسجيل دخول صباحي' : 'تسجيل الدخول',
      shortHint:
        shiftMode === 'double'
          ? 'البصمة التالية: دخول الفترة الصباحية.'
          : 'البصمة التالية: تسجيل بداية الدوام.',
      isComplete: false,
      isMissingWarning: false,
    };
  }

  if (!hasFirstOut) {
    return {
      field: 'firstOut',
      label: shiftMode === 'double' ? 'تسجيل انصراف صباحي' : 'تسجيل الانصراف',
      shortHint:
        shiftMode === 'double'
          ? 'بصمة الانصراف الصباحي مطلوبة لإغلاق الفترة الأولى.'
          : 'أنت الآن على رأس العمل — لا تنسَ بصمة الانصراف.',
      isComplete: false,
      isMissingWarning: true,
      activeStartTime: record?.firstIn,
    };
  }

  if (shiftMode === 'double') {
    if (!hasSecondIn) {
      return {
        field: 'secondIn',
        label: 'تسجيل دخول مسائي',
        shortHint: 'أُغلقت الفترة الصباحية — البصمة التالية دخول الفترة المسائية.',
        isComplete: false,
        isMissingWarning: true,
      };
    }
    if (!hasSecondOut) {
      return {
        field: 'secondOut',
        label: 'تسجيل انصراف مسائي',
        shortHint: 'الفترة المسائية مفتوحة — البصمة التالية إغلاق الدوام.',
        isComplete: false,
        isMissingWarning: true,
        activeStartTime: record?.secondIn,
      };
    }
  }

  return {
    field: null,
    label: 'اكتمل دوام اليوم',
    shortHint:
      shiftMode === 'double'
        ? 'تم تسجيل بصمات الفترتين الصباحية والمسائية بالكامل.'
        : 'تم تسجيل بصمتي الدخول والخروج لهذا اليوم.',
    isComplete: true,
    isMissingWarning: false,
  };
}

export function applyPunchToRecord(
  existing: AttendanceRecord | undefined,
  dateKey: string,
  field: PunchField,
  timeValue: string,
  defaultShiftMode: 'single' | 'double',
): AttendanceRecord {
  const base: AttendanceRecord = existing
    ? { ...existing }
    : {
        date: dateKey,
        shiftMode: defaultShiftMode,
        updatedAt: new Date().toISOString(),
      };

  base[field] = timeValue;
  base.isOffDay = false;
  base.isCompOffDay = false;
  base.updatedAt = new Date().toISOString();
  return base;
}

export function getMonthCalendarCells(
  year: number,
  month: number, // 1-12
  weekStartsOn: number = 6, // Saturday default for Arabic workweeks
): Array<{ dateKey: string; day: number; isCurrentMonth: boolean }> {
  const firstOfMonth = new Date(year, month - 1, 1, 12, 0, 0);
  const daysInMonth = new Date(year, month, 0).getDate();
  const leadingOffset = (firstOfMonth.getDay() - weekStartsOn + 7) % 7;

  const cells: Array<{ dateKey: string; day: number; isCurrentMonth: boolean }> = [];

  for (let i = leadingOffset - 1; i >= 0; i--) {
    const prevDate = new Date(year, month - 1, -i, 12, 0, 0);
    cells.push({
      dateKey: formatDateKey(prevDate),
      day: prevDate.getDate(),
      isCurrentMonth: false,
    });
  }

  for (let d = 1; d <= daysInMonth; d++) {
    const current = new Date(year, month - 1, d, 12, 0, 0);
    cells.push({
      dateKey: formatDateKey(current),
      day: d,
      isCurrentMonth: true,
    });
  }

  const trailing = (7 - (cells.length % 7)) % 7;
  for (let d = 1; d <= trailing; d++) {
    const nextDate = new Date(year, month, d, 12, 0, 0);
    cells.push({
      dateKey: formatDateKey(nextDate),
      day: d,
      isCurrentMonth: false,
    });
  }

  return cells;
}

export function computeMonthlyStats(
  records: AttendanceRecord[],
  year: number,
  month: number, // 1-12
  weeklyOffDays: number[],
): MonthlyStats {
  const prefix = getMonthKey(year, month);
  const recordMap = new Map<string, AttendanceRecord>();
  for (const rec of records) {
    if (rec.date.startsWith(prefix)) {
      recordMap.set(rec.date, rec);
    }
  }

  const daysInMonth = new Date(year, month, 0).getDate();
  let singleShiftDays = 0;
  let doubleShiftDays = 0;
  let onCallDays = 0;
  let onCallHours = 0;
  let onCallCashDays = 0;
  let onCallCompDays = 0;
  let missingPunchDays = 0;
  let offDaysCount = 0;
  let compOffUsedDays = 0;
  let totalMinutes = 0;
  let totalRegularMinutes = 0;

  const dailySeries: DailyChartPoint[] = [];
  const onCallRecords: AttendanceRecord[] = [];
  const missingRecords: AttendanceRecord[] = [];

  for (let d = 1; d <= daysInMonth; d++) {
    const dateKey = `${prefix}-${pad2(d)}`;
    const record = recordMap.get(dateKey);
    const status = classifyDayStatus(dateKey, record, weeklyOffDays);

    const regularMinutes = getRecordRegularMinutes(record);
    const callHours = record?.onCall?.enabled ? Number(record.onCall.hours || 0) : 0;
    const totalDayMinutes = regularMinutes + Math.round(callHours * 60);

    totalRegularMinutes += regularMinutes;
    totalMinutes += totalDayMinutes;

    if (status === 'single') singleShiftDays += 1;
    if (status === 'double') doubleShiftDays += 1;
    if (status === 'off') offDaysCount += 1;
    if (status === 'comp_off') compOffUsedDays += 1;
    if (status === 'missing' && record) {
      missingPunchDays += 1;
      missingRecords.push(record);
    }
    if (status === 'on_call' && record && record.onCall) {
      onCallDays += 1;
      onCallHours += callHours;
      if (record.onCall.compensation === 'cash') onCallCashDays += 1;
      else onCallCompDays += 1;
      onCallRecords.push(record);
    }

    dailySeries.push({
      day: d,
      label: String(d),
      hours: Number((totalDayMinutes / 60).toFixed(2)),
      status,
      onCallHours: Number(callHours.toFixed(2)),
    });
  }

  const actualWorkDays = singleShiftDays + doubleShiftDays + missingPunchDays;
  const averageDailyMinutes =
    actualWorkDays > 0 ? Math.round(totalRegularMinutes / actualWorkDays) : 0;

  return {
    year,
    month,
    actualWorkDays,
    singleShiftDays,
    doubleShiftDays,
    onCallDays,
    onCallHours: Number(onCallHours.toFixed(1)),
    onCallCashDays,
    onCallCompDays,
    missingPunchDays,
    offDaysCount,
    compOffUsedDays,
    totalMinutes,
    totalRegularMinutes,
    averageDailyMinutes,
    dailySeries,
    onCallRecords,
    missingRecords,
  };
}

function escapeCsvCell(value: string | number | undefined): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildMonthlyCsv(
  records: AttendanceRecord[],
  year: number,
  month: number,
  settings: AppSettings,
): string {
  const prefix = getMonthKey(year, month);
  const recordMap = new Map<string, AttendanceRecord>();
  for (const r of records) {
    if (r.date.startsWith(prefix)) recordMap.set(r.date, r);
  }

  const daysInMonth = new Date(year, month, 0).getDate();
  const lines: string[] = [];

  // UTF-8 BOM for proper Arabic rendering in Excel
  const headers = [
    'التاريخ',
    'اليوم',
    'الحالة',
    'النظام',
    'دخول صباحي',
    'خروج صباحي',
    'دخول مسائي',
    'خروج مسائي',
    'ساعات الدوام',
    'استدعاء',
    'سبب الاستدعاء',
    'ساعات الاستدعاء',
    'نوع التعويض',
    'ملاحظة',
  ];

  lines.push(headers.map(escapeCsvCell).join(','));

  for (let d = 1; d <= daysInMonth; d++) {
    const dateKey = `${prefix}-${pad2(d)}`;
    const record = recordMap.get(dateKey);
    const weekday = ARABIC_WEEKDAYS_FULL[parseDateKey(dateKey).getDay()];
    const status = classifyDayStatus(dateKey, record, settings.weeklyOffDays);
    const regMinutes = getRecordRegularMinutes(record);

    const row = [
      dateKey,
      weekday,
      getDayStatusLabel(status),
      record ? (record.shiftMode === 'double' ? 'فترتان' : 'فترة واحدة') : '-',
      record?.firstIn ?? '',
      record?.firstOut ?? '',
      record?.shiftMode === 'double' ? (record?.secondIn ?? '') : '',
      record?.shiftMode === 'double' ? (record?.secondOut ?? '') : '',
      regMinutes > 0 ? formatDurationMinutes(regMinutes) : '00:00',
      record?.onCall?.enabled ? 'نعم' : 'لا',
      record?.onCall?.enabled ? record.onCall.reason : '',
      record?.onCall?.enabled ? record.onCall.hours : '',
      record?.onCall?.enabled
        ? record.onCall.compensation === 'cash'
          ? 'بدل مالي'
          : 'يوم راحة بديل'
        : '',
      record?.note ?? '',
    ];

    lines.push(row.map(escapeCsvCell).join(','));
  }

  return '\uFEFF' + lines.join('\r\n');
}

export function createBackupPayload(
  records: AttendanceRecord[],
  settings: AppSettings,
): BackupPayload {
  return {
    app: 'basmati',
    version: 1,
    exportedAt: new Date().toISOString(),
    settings,
    records,
  };
}

export function validateBackupPayload(raw: unknown): {
  valid: boolean;
  payload?: BackupPayload;
  error?: string;
} {
  if (!raw || typeof raw !== 'object') {
    return { valid: false, error: 'صيغة الملف غير صالحة.' };
  }
  const obj = raw as Partial<BackupPayload>;
  if (obj.app !== 'basmati' || !Array.isArray(obj.records) || !obj.settings) {
    return {
      valid: false,
      error: 'هذا الملف ليس نسخة احتياطية صالحة من تطبيق بصمتي.',
    };
  }

  const validRecords: AttendanceRecord[] = [];
  for (const item of obj.records) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Partial<AttendanceRecord>;
    if (typeof rec.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(rec.date)) {
      continue;
    }
    validRecords.push({
      date: rec.date,
      shiftMode: rec.shiftMode === 'single' ? 'single' : 'double',
      firstIn: isValidTimeString(rec.firstIn) ? rec.firstIn : undefined,
      firstOut: isValidTimeString(rec.firstOut) ? rec.firstOut : undefined,
      secondIn: isValidTimeString(rec.secondIn) ? rec.secondIn : undefined,
      secondOut: isValidTimeString(rec.secondOut) ? rec.secondOut : undefined,
      isOffDay: Boolean(rec.isOffDay),
      isCompOffDay: Boolean(rec.isCompOffDay),
      onCall: rec.onCall?.enabled
        ? {
            enabled: true,
            reason: String(rec.onCall.reason || ''),
            hours: Math.max(0, Number(rec.onCall.hours || 0)),
            compensation: rec.onCall.compensation === 'comp_day' ? 'comp_day' : 'cash',
          }
        : undefined,
      note: rec.note ? String(rec.note) : undefined,
      updatedAt: rec.updatedAt || new Date().toISOString(),
    });
  }

  const s = obj.settings as Partial<AppSettings>;
  const mergedSettings: AppSettings = {
    ...DEFAULT_SETTINGS,
    ...s,
    weeklyOffDays: Array.isArray(s.weeklyOffDays)
      ? s.weeklyOffDays.filter((n) => typeof n === 'number' && n >= 0 && n <= 6)
      : DEFAULT_SETTINGS.weeklyOffDays,
    reminders: {
      ...DEFAULT_SETTINGS.reminders,
      ...(s.reminders || {}),
    },
  };

  return {
    valid: true,
    payload: {
      app: 'basmati',
      version: 1,
      exportedAt: obj.exportedAt || new Date().toISOString(),
      settings: mergedSettings,
      records: validRecords,
    },
  };
}
