import 'package:flutter_test/flutter_test.dart';
import 'package:basmati/domain/entities/attendance_record.dart';
import 'package:basmati/domain/usecases/attendance_calculator.dart';

void main() {
  test('حساب مدة الفترة الصباحية والمسائية وما بعد منتصف الليل', () {
    expect(AttendanceCalculator.periodMinutes('08:00', '12:30'), 270);
    expect(AttendanceCalculator.periodMinutes('22:00', '02:00'), 240);
  });

  test('كشف البصمة الناقصة لنظام الفترتين', () {
    final record = AttendanceRecord(
      date: '2026-12-10',
      shiftMode: ShiftMode.double,
      firstIn: '08:00',
      firstOut: '12:30',
      updatedAt: '2026-12-10T12:30:00Z',
    );
    expect(AttendanceCalculator.hasMissingPunch(record), isTrue);
  });

  test('تصنيف يوم الاستدعاء يتقدم على الإجازة الأسبوعية', () {
    final friday = DateTime(2026, 12, 25);
    final record = AttendanceRecord(
      date: '2026-12-25',
      shiftMode: ShiftMode.single,
      onCall: const OnCallDetails(
        enabled: true,
        reason: 'صيانة طارئة',
        hours: 4.5,
        compensation: CompensationType.cash,
      ),
      updatedAt: '2026-12-25T10:00:00Z',
    );
    final status = AttendanceCalculator.classify(
      friday,
      record,
      const [DateTime.friday, DateTime.saturday],
    );
    expect(status, DayStatus.onCall);
  });
}
