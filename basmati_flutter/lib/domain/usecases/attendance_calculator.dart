import '../entities/attendance_record.dart';

class NextPunchHint {
  final String? field; // firstIn | firstOut | secondIn | secondOut
  final String label;
  final String description;
  final bool isComplete;

  const NextPunchHint({
    required this.field,
    required this.label,
    required this.description,
    required this.isComplete,
  });
}

class MonthlySummary {
  final int actualWorkDays;
  final int singleShiftDays;
  final int doubleShiftDays;
  final int onCallDays;
  final double onCallHours;
  final int missingPunchDays;
  final int totalMinutes;

  const MonthlySummary({
    required this.actualWorkDays,
    required this.singleShiftDays,
    required this.doubleShiftDays,
    required this.onCallDays,
    required this.onCallHours,
    required this.missingPunchDays,
    required this.totalMinutes,
  });
}

class AttendanceCalculator {
  static int periodMinutes(String? start, String? end) {
    if (start == null || end == null || start.isEmpty || end.isEmpty) return 0;
    final s = start.split(':');
    final e = end.split(':');
    final startMin = int.parse(s[0]) * 60 + int.parse(s[1]);
    final endMin = int.parse(e[0]) * 60 + int.parse(e[1]);
    return endMin >= startMin ? endMin - startMin : (1440 - startMin + endMin);
  }

  static int regularMinutes(AttendanceRecord? r) {
    if (r == null) return 0;
    final p1 = periodMinutes(r.firstIn, r.firstOut);
    final p2 = r.shiftMode == ShiftMode.double
        ? periodMinutes(r.secondIn, r.secondOut)
        : 0;
    return p1 + p2;
  }

  static bool hasMissingPunch(AttendanceRecord? r) {
    if (r == null || r.isOffDay || r.isCompOffDay) return false;
    final p1In = (r.firstIn ?? '').isNotEmpty;
    final p1Out = (r.firstOut ?? '').isNotEmpty;
    final p2In = (r.secondIn ?? '').isNotEmpty;
    final p2Out = (r.secondOut ?? '').isNotEmpty;
    if (p1In != p1Out) return true;
    if (r.shiftMode == ShiftMode.double) {
      if (p2In != p2Out) return true;
      if (p1In && p1Out && !p2In && !p2Out) return true;
    }
    return false;
  }

  static DayStatus classify(
    DateTime date,
    AttendanceRecord? r,
    List<int> weeklyOffDays,
  ) {
    if (r?.onCall?.enabled == true) return DayStatus.onCall;
    if (r?.isCompOffDay == true) return DayStatus.compOff;
    if (hasMissingPunch(r)) return DayStatus.missing;
    if (r != null) {
      final hasP1 = (r.firstIn ?? '').isNotEmpty && (r.firstOut ?? '').isNotEmpty;
      final hasP2 = r.shiftMode == ShiftMode.double &&
          (r.secondIn ?? '').isNotEmpty &&
          (r.secondOut ?? '').isNotEmpty;
      if (hasP1 && hasP2) return DayStatus.double;
      if (hasP1) return DayStatus.single;
      if (r.isOffDay) return DayStatus.off;
    }
    if (weeklyOffDays.contains(date.weekday)) return DayStatus.off;
    return DayStatus.empty;
  }

  static NextPunchHint nextPunch(AttendanceRecord? r, ShiftMode fallbackMode) {
    final mode = r?.shiftMode ?? fallbackMode;
    if (r?.onCall?.enabled == true) {
      return const NextPunchHint(
        field: null,
        label: 'يوم استدعاء مسجّل',
        description: 'تم توثيق الاستدعاء وحساب ساعاته.',
        isComplete: true,
      );
    }
    if ((r?.firstIn ?? '').isEmpty) {
      return NextPunchHint(
        field: 'firstIn',
        label: mode == ShiftMode.double ? 'تسجيل دخول صباحي' : 'تسجيل الدخول',
        description: 'البصمة التالية: بداية الدوام.',
        isComplete: false,
      );
    }
    if ((r?.firstOut ?? '').isEmpty) {
      return NextPunchHint(
        field: 'firstOut',
        label: mode == ShiftMode.double ? 'تسجيل انصراف صباحي' : 'تسجيل الانصراف',
        description: 'لا تنسَ تسجيل بصمة الانصراف لإغلاق الفترة.',
        isComplete: false,
      );
    }
    if (mode == ShiftMode.double) {
      if ((r?.secondIn ?? '').isEmpty) {
        return const NextPunchHint(
          field: 'secondIn',
          label: 'تسجيل دخول مسائي',
          description: 'البصمة التالية: بداية الفترة المسائية.',
          isComplete: false,
        );
      }
      if ((r?.secondOut ?? '').isEmpty) {
        return const NextPunchHint(
          field: 'secondOut',
          label: 'تسجيل انصراف مسائي',
          description: 'البصمة التالية: نهاية دوام اليوم.',
          isComplete: false,
        );
      }
    }
    return const NextPunchHint(
      field: null,
      label: 'اكتمل دوام اليوم',
      description: 'تم تسجيل كافة بصمات اليوم بنجاح.',
      isComplete: true,
    );
  }

  static MonthlySummary summarizeMonth(
    int year,
    int month,
    Map<String, AttendanceRecord> recordsMap,
    List<int> weeklyOffDays,
  ) {
    final daysInMonth = DateTime(year, month + 1, 0).day;
    int single = 0, dbl = 0, onCall = 0, missing = 0, totalMin = 0;
    double onCallHrs = 0;

    for (var d = 1; d <= daysInMonth; d++) {
      final date = DateTime(year, month, d);
      final key =
          '${date.year}-${date.month.toString().padLeft(2, '0')}-${date.day.toString().padLeft(2, '0')}';
      final rec = recordsMap[key];
      final status = classify(date, rec, weeklyOffDays);
      totalMin += regularMinutes(rec);

      if (status == DayStatus.single) single++;
      if (status == DayStatus.double) dbl++;
      if (status == DayStatus.missing) missing++;
      if (status == DayStatus.onCall && rec?.onCall != null) {
        onCall++;
        onCallHrs += rec!.onCall!.hours;
        totalMin += (rec.onCall!.hours * 60).round();
      }
    }

    return MonthlySummary(
      actualWorkDays: single + dbl + missing,
      singleShiftDays: single,
      doubleShiftDays: dbl,
      onCallDays: onCall,
      onCallHours: onCallHrs,
      missingPunchDays: missing,
      totalMinutes: totalMin,
    );
  }
}
