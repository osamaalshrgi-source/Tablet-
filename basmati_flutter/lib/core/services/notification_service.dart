import 'package:flutter_local_notifications/flutter_local_notifications.dart';
import 'package:flutter_timezone/flutter_timezone.dart';
import 'package:timezone/data/latest_all.dart' as tz;
import 'package:timezone/timezone.dart' as tz;
import '../../domain/entities/app_settings.dart';
import '../../domain/entities/attendance_record.dart';

class NotificationService {
  NotificationService._();
  static final NotificationService instance = NotificationService._();

  final FlutterLocalNotificationsPlugin _plugin =
      FlutterLocalNotificationsPlugin();

  Future<void> init() async {
    tz.initializeTimeZones();
    final timeZoneName = await FlutterTimezone.getLocalTimezone();
    tz.setLocalLocation(tz.getLocation(timeZoneName));

    const androidSettings = AndroidInitializationSettings('@mipmap/ic_launcher');
    const iosSettings = DarwinInitializationSettings(
      requestAlertPermission: true,
      requestBadgePermission: true,
      requestSoundPermission: true,
    );

    await _plugin.initialize(
      const InitializationSettings(
        android: androidSettings,
        iOS: iosSettings,
      ),
    );
  }

  Future<void> scheduleDailyReminders(AppSettings settings) async {
    await _plugin.cancelAll();
    if (!settings.remindersEnabled) return;

    await _scheduleDaily(
      id: 101,
      title: 'بصمتي — تذكير الدخول الصباحي',
      body: 'لا تنسَ تسجيل بصمة الدخول للفترة الصباحية.',
      hhmm: settings.morningIn,
    );
    await _scheduleDaily(
      id: 102,
      title: 'بصمتي — تذكير الانصراف الصباحي',
      body: 'حان وقت تسجيل بصمة الانصراف.',
      hhmm: settings.morningOut,
    );
    if (settings.defaultShiftMode == ShiftMode.double) {
      await _scheduleDaily(
        id: 103,
        title: 'بصمتي — تذكير الدخول المسائي',
        body: 'لا تنسَ تسجيل دخول الفترة المسائية.',
        hhmm: settings.eveningIn,
      );
      await _scheduleDaily(
        id: 104,
        title: 'بصمتي — تذكير الانصراف المسائي',
        body: 'أوشك دوام اليوم على الانتهاء — سجّل بصمة الخروج.',
        hhmm: settings.eveningOut,
      );
    }
  }

  Future<void> _scheduleDaily({
    required int id,
    required String title,
    required String body,
    required String hhmm,
  }) async {
    final parts = hhmm.split(':');
    final hour = int.parse(parts[0]);
    final minute = int.parse(parts[1]);

    final now = tz.TZDateTime.now(tz.local);
    var scheduled = tz.TZDateTime(tz.local, now.year, now.month, now.day, hour, minute);
    if (scheduled.isBefore(now)) {
      scheduled = scheduled.add(const Duration(days: 1));
    }

    await _plugin.zonedSchedule(
      id,
      title,
      body,
      scheduled,
      const NotificationDetails(
        android: AndroidNotificationDetails(
          'basmati_daily_reminders',
          'تنبيهات بصمتي اليومية',
          channelDescription: 'تنبيهات محلية لمنع نسيان بصمة الدخول أو الخروج',
          importance: Importance.high,
          priority: Priority.high,
        ),
        iOS: DarwinNotificationDetails(),
      ),
      androidScheduleMode: AndroidScheduleMode.exactAllowWhileIdle,
      uiLocalNotificationDateInterpretation:
          UILocalNotificationDateInterpretation.absoluteTime,
      matchDateTimeComponents: DateTimeComponents.time,
    );
  }
}
