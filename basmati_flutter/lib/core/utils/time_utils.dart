class TimeUtils {
  TimeUtils._();

  static String pad2(int value) => value.toString().padLeft(2, '0');

  static String dateKey(DateTime date) =>
      '${date.year}-${pad2(date.month)}-${pad2(date.day)}';

  static String formatHHMM(DateTime date) =>
      '${pad2(date.hour)}:${pad2(date.minute)}';

  static String formatArabicDuration(int totalMinutes) {
    final safe = totalMinutes < 0 ? 0 : totalMinutes;
    final h = safe ~/ 60;
    final m = safe % 60;
    if (h == 0 && m == 0) return '0 د';
    if (h == 0) return '$m د';
    if (m == 0) return '$h س';
    return '$h س $m د';
  }
}
