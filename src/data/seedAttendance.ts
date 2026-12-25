import { AttendanceRecord } from '../types/attendance';
import { formatDateKey, pad2 } from '../utils/attendanceEngine';

/**
 * Generates deterministic, realistic Arabic sample records for the current month
 * so every screen (Today, Calendar, Statistics) opens with meaningful data.
 */
export function generateSeedRecords(referenceDate: Date = new Date()): AttendanceRecord[] {
  const year = referenceDate.getFullYear();
  const month = referenceDate.getMonth() + 1;
  const todayDay = referenceDate.getDate();
  const todayKey = formatDateKey(referenceDate);
  const nowIso = referenceDate.toISOString();

  const records: AttendanceRecord[] = [];
  const makeDate = (d: number) => `${year}-${pad2(month)}-${pad2(d)}`;

  for (let d = 1; d < todayDay; d++) {
    const dt = new Date(year, month - 1, d, 12, 0, 0);
    const weekday = dt.getDay();
    const dateKey = makeDate(d);

    // Friday (5) & Saturday (6) are weekend off days
    if (weekday === 5 || weekday === 6) {
      // Distinct realistic on-call emergencies on weekend off-days
      if (d === 4 || d === 5) {
        records.push({
          date: dateKey,
          shiftMode: 'single',
          isOffDay: true,
          onCall: {
            enabled: true,
            reason:
              d === 4
                ? 'صيانة طارئة لخادم قواعد البيانات الرئيسي'
                : 'فحص ومطابقة النسخ الاحتياطية بعد الصيانة',
            hours: d === 4 ? 4.5 : 3.5,
            compensation: 'cash',
          },
          note:
            d === 4
              ? 'تم حل العطل وإعادة تشغيل الخدمة بنجاح.'
              : 'تأكيد سلامة كافة السجلات واستقرار الأداء.',
          updatedAt: nowIso,
        });
      } else if (d === 18 || d === 19) {
        records.push({
          date: dateKey,
          shiftMode: 'single',
          isOffDay: true,
          onCall: {
            enabled: true,
            reason:
              d === 18
                ? 'مناوبة إطلاق التحديث الشهري للأنظمة'
                : 'معالجة تذاكر دعم فني عاجلة بعد التحديث',
            hours: d === 18 ? 6 : 4,
            compensation: 'comp_day',
          },
          note: 'مستحق يوم راحة بديل خلال الأسبوع القادم.',
          updatedAt: nowIso,
        });
      }
      continue;
    }

    // One comp off day taken
    if (d === 22 && d < todayDay) {
      records.push({
        date: dateKey,
        shiftMode: 'single',
        isCompOffDay: true,
        note: 'يوم راحة بديل عن مناوبة الدعم الفني.',
        updatedAt: nowIso,
      });
      continue;
    }

    // A couple of missing-punch days to showcase smart alerts
    if (d === 10 || d === 21) {
      records.push({
        date: dateKey,
        shiftMode: 'double',
        firstIn: '08:05',
        firstOut: '12:30',
        secondIn: '16:10',
        // Missing secondOut!
        note: 'يرجى التحقق من وقت الانصراف المسائي وتحديثه.',
        updatedAt: nowIso,
      });
      continue;
    }

    // Mix of single-shift and double-shift days
    if (weekday === 3 || d % 5 === 0) {
      records.push({
        date: dateKey,
        shiftMode: 'single',
        firstIn: d % 2 === 0 ? '07:55' : '08:08',
        firstOut: d % 2 === 0 ? '15:58' : '16:15',
        note: d === 15 ? 'اجتماع مراجعة الربع السنوي' : undefined,
        updatedAt: nowIso,
      });
    } else {
      records.push({
        date: dateKey,
        shiftMode: 'double',
        firstIn: d % 3 === 0 ? '08:02' : '07:54',
        firstOut: d % 3 === 0 ? '12:35' : '12:28',
        secondIn: d % 2 === 0 ? '16:00' : '15:55',
        secondOut: d % 2 === 0 ? '20:10' : '19:58',
        note: d === 8 ? 'إتمام تسليم المرحلة الأولى' : undefined,
        updatedAt: nowIso,
      });
    }
  }

  // Ensure Today opens with an active morning check-in on a workday,
  // or a helpful state on a weekend so the live timer & next-punch UI shine immediately.
  const todayWeekday = referenceDate.getDay();
  if (todayWeekday === 5 || todayWeekday === 6) {
    records.push({
      date: todayKey,
      shiftMode: 'double',
      firstIn: '08:15',
      note: 'مناوبة متابعة تشغيلية خفيفة.',
      updatedAt: nowIso,
    });
  } else {
    records.push({
      date: todayKey,
      shiftMode: 'double',
      firstIn: '08:02',
      updatedAt: nowIso,
    });
  }

  return records;
}
