import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_SETTINGS,
  applyPunchToRecord,
  buildMonthlyCsv,
  classifyDayStatus,
  computeMonthlyStats,
  createBackupPayload,
  formatArabicDuration,
  getNextMissingPunch,
  getPeriodMinutes,
  getRecordRegularMinutes,
  hasMissingPunch,
  validateBackupPayload,
} from './attendanceEngine';
import { AttendanceRecord } from '../types/attendance';

test('getPeriodMinutes handles standard and cross-midnight shifts', () => {
  assert.equal(getPeriodMinutes('08:00', '12:30'), 270);
  assert.equal(getPeriodMinutes('16:00', '20:15'), 255);
  assert.equal(getPeriodMinutes('22:00', '02:00'), 240);
  assert.equal(getPeriodMinutes('08:00', undefined), 0);
});

test('hasMissingPunch accurately detects incomplete single and double shift records', () => {
  const missingSingleOut: AttendanceRecord = {
    date: '2026-12-01',
    shiftMode: 'single',
    firstIn: '08:00',
    updatedAt: '2026-12-01T08:00:00Z',
  };
  assert.equal(hasMissingPunch(missingSingleOut), true);

  const completeSingle: AttendanceRecord = {
    date: '2026-12-01',
    shiftMode: 'single',
    firstIn: '08:00',
    firstOut: '16:00',
    updatedAt: '2026-12-01T16:00:00Z',
  };
  assert.equal(hasMissingPunch(completeSingle), false);

  const missingSecondPeriod: AttendanceRecord = {
    date: '2026-12-02',
    shiftMode: 'double',
    firstIn: '08:00',
    firstOut: '12:00',
    updatedAt: '2026-12-02T12:00:00Z',
  };
  assert.equal(hasMissingPunch(missingSecondPeriod), true);

  const completeDouble: AttendanceRecord = {
    date: '2026-12-02',
    shiftMode: 'double',
    firstIn: '08:00',
    firstOut: '12:00',
    secondIn: '16:00',
    secondOut: '20:00',
    updatedAt: '2026-12-02T20:00:00Z',
  };
  assert.equal(hasMissingPunch(completeDouble), false);
  assert.equal(getRecordRegularMinutes(completeDouble), 480);
});

test('classifyDayStatus respects status priority', () => {
  const offDays = [5, 6]; // Fri, Sat
  // 2026-12-25 is a Friday
  assert.equal(classifyDayStatus('2026-12-25', undefined, offDays), 'off');

  const onCallOnFriday: AttendanceRecord = {
    date: '2026-12-25',
    shiftMode: 'single',
    onCall: { enabled: true, reason: 'طوارئ', hours: 5, compensation: 'cash' },
    updatedAt: '2026-12-25T10:00:00Z',
  };
  assert.equal(classifyDayStatus('2026-12-25', onCallOnFriday, offDays), 'on_call');

  const compOff: AttendanceRecord = {
    date: '2026-12-20',
    shiftMode: 'single',
    isCompOffDay: true,
    updatedAt: '2026-12-20T10:00:00Z',
  };
  assert.equal(classifyDayStatus('2026-12-20', compOff, offDays), 'comp_off');
});

test('getNextMissingPunch guides user sequentially through double shift', () => {
  const step1 = getNextMissingPunch(undefined, false, 'double');
  assert.equal(step1.field, 'firstIn');
  assert.equal(step1.isComplete, false);

  const after1 = applyPunchToRecord(undefined, '2026-12-10', 'firstIn', '08:00', 'double');
  const step2 = getNextMissingPunch(after1, false, 'double');
  assert.equal(step2.field, 'firstOut');
  assert.equal(step2.activeStartTime, '08:00');

  const after2 = applyPunchToRecord(after1, '2026-12-10', 'firstOut', '12:30', 'double');
  const step3 = getNextMissingPunch(after2, false, 'double');
  assert.equal(step3.field, 'secondIn');

  const after3 = applyPunchToRecord(after2, '2026-12-10', 'secondIn', '16:00', 'double');
  const step4 = getNextMissingPunch(after3, false, 'double');
  assert.equal(step4.field, 'secondOut');

  const after4 = applyPunchToRecord(after3, '2026-12-10', 'secondOut', '20:00', 'double');
  const step5 = getNextMissingPunch(after4, false, 'double');
  assert.equal(step5.field, null);
  assert.equal(step5.isComplete, true);
});

test('computeMonthlyStats aggregates shift types, on-call compensation, and missing punches', () => {
  const records: AttendanceRecord[] = [
    {
      date: '2026-12-01',
      shiftMode: 'single',
      firstIn: '08:00',
      firstOut: '16:00',
      updatedAt: '2026-12-01T16:00:00Z',
    },
    {
      date: '2026-12-02',
      shiftMode: 'double',
      firstIn: '08:00',
      firstOut: '12:00',
      secondIn: '16:00',
      secondOut: '20:00',
      updatedAt: '2026-12-02T20:00:00Z',
    },
    {
      date: '2026-12-03',
      shiftMode: 'double',
      firstIn: '08:00',
      firstOut: '12:00',
      secondIn: '16:00',
      updatedAt: '2026-12-03T16:00:00Z',
    },
    {
      date: '2026-12-04',
      shiftMode: 'single',
      isOffDay: true,
      onCall: { enabled: true, reason: 'صيانة', hours: 4, compensation: 'cash' },
      updatedAt: '2026-12-04T12:00:00Z',
    },
    {
      date: '2026-12-05',
      shiftMode: 'single',
      isOffDay: true,
      onCall: { enabled: true, reason: 'مناوبة', hours: 6, compensation: 'comp_day' },
      updatedAt: '2026-12-05T18:00:00Z',
    },
  ];

  const stats = computeMonthlyStats(records, 2026, 12, [5, 6]);
  assert.equal(stats.singleShiftDays, 1);
  assert.equal(stats.doubleShiftDays, 1);
  assert.equal(stats.missingPunchDays, 1);
  assert.equal(stats.actualWorkDays, 3);
  assert.equal(stats.onCallDays, 2);
  assert.equal(stats.onCallHours, 10);
  assert.equal(stats.onCallCashDays, 1);
  assert.equal(stats.onCallCompDays, 1);
  assert.equal(stats.totalRegularMinutes, 480 + 480 + 240);
  assert.equal(stats.totalMinutes, 1200 + 600);
});

test('buildMonthlyCsv outputs UTF-8 BOM and escaped Arabic fields', () => {
  const csv = buildMonthlyCsv(
    [
      {
        date: '2026-12-01',
        shiftMode: 'single',
        firstIn: '08:00',
        firstOut: '16:00',
        note: 'ملاحظة, مع فاصلة',
        updatedAt: '2026-12-01T16:00:00Z',
      },
    ],
    2026,
    12,
    DEFAULT_SETTINGS,
  );
  assert.equal(csv.startsWith('\uFEFF'), true);
  assert.equal(csv.includes('التاريخ,اليوم,الحالة'), true);
  assert.equal(csv.includes('"ملاحظة, مع فاصلة"'), true);
});

test('backup payload serialization and validation round-trips safely', () => {
  const payload = createBackupPayload(
    [
      {
        date: '2026-12-01',
        shiftMode: 'single',
        firstIn: '08:00',
        firstOut: '15:30',
        updatedAt: '2026-12-01T15:30:00Z',
      },
    ],
    DEFAULT_SETTINGS,
  );
  const result = validateBackupPayload(payload);
  assert.equal(result.valid, true);
  assert.equal(result.payload?.records.length, 1);
  assert.equal(validateBackupPayload({ foo: 'bar' }).valid, false);
  assert.equal(formatArabicDuration(150), '2 س 30 د');
});
