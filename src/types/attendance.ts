export type ShiftMode = 'single' | 'double';

export type CompensationType = 'cash' | 'comp_day';

export type DayStatus =
  | 'single'
  | 'double'
  | 'on_call'
  | 'missing'
  | 'off'
  | 'comp_off'
  | 'empty';

export type PunchField = 'firstIn' | 'firstOut' | 'secondIn' | 'secondOut';

export interface OnCallDetails {
  enabled: boolean;
  reason: string;
  hours: number;
  compensation: CompensationType;
}

export interface AttendanceRecord {
  date: string; // YYYY-MM-DD
  shiftMode: ShiftMode;
  firstIn?: string; // HH:mm
  firstOut?: string; // HH:mm
  secondIn?: string; // HH:mm
  secondOut?: string; // HH:mm
  isOffDay?: boolean;
  isCompOffDay?: boolean;
  onCall?: OnCallDetails;
  note?: string;
  updatedAt: string; // ISO string
}

export interface ReminderSettings {
  enabled: boolean;
  morningIn: string; // HH:mm
  morningOut: string; // HH:mm
  eveningIn: string; // HH:mm
  eveningOut: string; // HH:mm
  minutesBefore: number;
}

export interface AppSettings {
  employeeName: string;
  jobTitle: string;
  department: string;
  defaultShiftMode: ShiftMode;
  defaultSingleIn: string;
  defaultSingleOut: string;
  defaultMorningIn: string;
  defaultMorningOut: string;
  defaultEveningIn: string;
  defaultEveningOut: string;
  weeklyOffDays: number[]; // 0 = Sunday .. 6 = Saturday (JS Date.getDay)
  theme: 'light' | 'dark';
  reminders: ReminderSettings;
}

export interface NextPunchAction {
  field: PunchField | null;
  label: string;
  shortHint: string;
  isComplete: boolean;
  isMissingWarning: boolean;
  activeStartTime?: string; // HH:mm if currently clocked in
}

export interface DailyChartPoint {
  day: number;
  label: string;
  hours: number;
  status: DayStatus;
  onCallHours: number;
}

export interface MonthlyStats {
  year: number;
  month: number; // 1-12
  actualWorkDays: number;
  singleShiftDays: number;
  doubleShiftDays: number;
  onCallDays: number;
  onCallHours: number;
  onCallCashDays: number;
  onCallCompDays: number;
  missingPunchDays: number;
  offDaysCount: number;
  compOffUsedDays: number;
  totalMinutes: number;
  totalRegularMinutes: number;
  averageDailyMinutes: number;
  dailySeries: DailyChartPoint[];
  onCallRecords: AttendanceRecord[];
  missingRecords: AttendanceRecord[];
}

export interface BackupPayload {
  app: 'basmati';
  version: number;
  exportedAt: string;
  settings: AppSettings;
  records: AttendanceRecord[];
}
