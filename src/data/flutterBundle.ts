export interface FlutterFileEntry {
  path: string;
  title: string;
  layer: 'config' | 'core' | 'domain' | 'data' | 'presentation' | 'android';
  language: 'yaml' | 'dart' | 'xml' | 'md';
  code: string;
}

export const FLUTTER_TREE_TEXT = `basmati/
├── pubspec.yaml
├── android/
│   └── app/src/main/AndroidManifest.xml
├── assets/
│   └── fonts/
│       ├── Cairo-Regular.ttf
│       ├── Cairo-Bold.ttf
│       └── Tajawal-Regular.ttf
└── lib/
    ├── main.dart
    ├── core/
    │   ├── theme/
    │   │   └── app_theme.dart
    │   ├── constants/
    │   │   └── app_colors.dart
    │   ├── services/
    │   │   ├── notification_service.dart
    │   │   ├── backup_service.dart
    │   │   └── report_export_service.dart
    │   └── utils/
    │       └── time_utils.dart
    ├── domain/
    │   ├── entities/
    │   │   ├── attendance_record.dart
    │   │   └── app_settings.dart
    │   ├── repositories/
    │   │   └── attendance_repository.dart
    │   └── usecases/
    │       └── attendance_calculator.dart
    ├── data/
    │   ├── models/
    │   │   ├── attendance_model.dart
    │   │   └── settings_model.dart
    │   ├── datasources/
    │   │   └── hive_local_datasource.dart
    │   └── repositories/
    │       └── attendance_repository_impl.dart
    └── presentation/
        ├── providers/
        │   └── attendance_controller.dart
        ├── pages/
        │   ├── main_shell_page.dart
        │   ├── today_page.dart
        │   ├── calendar_page.dart
        │   ├── stats_page.dart
        │   └── settings_page.dart
        └── widgets/
            └── day_editor_sheet.dart`;

export const FLUTTER_FILES: FlutterFileEntry[] = [
  {
    path: 'pubspec.yaml',
    title: 'إعدادات المشروع والمكتبات (pubspec.yaml)',
    layer: 'config',
    language: 'yaml',
    code: `name: basmati
description: تطبيق بصمتي لتتبع الحضور والانصراف والاستدعاءات بدون إنترنت بالكامل (RTL).
publish_to: 'none'
version: 1.0.0+1

environment:
  sdk: '>=3.4.0 <4.0.0'

dependencies:
  flutter:
    sdk: flutter
  flutter_localizations:
    sdk: flutter

  # إدارة الحالة (State Management)
  flutter_riverpod: ^2.6.1

  # قاعدة البيانات المحلية السريعة بدون إنترنت (Hive)
  hive: ^2.2.3
  hive_flutter: ^1.1.0

  # التقويم والتواريخ والترجمة العربية
  table_calendar: ^3.1.2
  intl: ^0.19.0

  # الإشعارات المحلية في الخلفية
  flutter_local_notifications: ^17.2.3
  timezone: ^0.9.4
  flutter_timezone: ^3.0.1

  # توليد التقارير PDF و CSV ومشاركتها
  pdf: ^3.11.1
  printing: ^5.13.3
  csv: ^6.0.0
  path_provider: ^2.1.4
  share_plus: ^10.0.2
  file_picker: ^8.1.2

  # الخطوط والأيقونات
  google_fonts: ^6.2.1
  cupertino_icons: ^1.0.8

dev_dependencies:
  flutter_test:
    sdk: flutter
  flutter_lints: ^4.0.0

flutter:
  uses-material-design: true
  assets:
    - assets/fonts/
  fonts:
    - family: Cairo
      fonts:
        - asset: assets/fonts/Cairo-Regular.ttf
          weight: 400
        - asset: assets/fonts/Cairo-Bold.ttf
          weight: 700
    - family: Tajawal
      fonts:
        - asset: assets/fonts/Tajawal-Regular.ttf
          weight: 400
`,
  },
  {
    path: 'android/app/src/main/AndroidManifest.xml',
    title: 'صلاحيات الإشعارات والمنبّهات الدقيقة (AndroidManifest.xml)',
    layer: 'android',
    language: 'xml',
    code: `<manifest xmlns:android="http://schemas.android.com/apk/res/android">
    <!-- صلاحيات الإشعارات المحلية في الخلفية (Android 13+) -->
    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />
    <uses-permission android:name="android.permission.RECEIVE_BOOT_COMPLETED" />
    <uses-permission android:name="android.permission.SCHEDULE_EXACT_ALARM" />
    <uses-permission android:name="android.permission.USE_EXACT_ALARM" />

    <application
        android:label="بصمتي"
        android:name="\${applicationName}"
        android:icon="@mipmap/ic_launcher">
        <activity
            android:name=".MainActivity"
            android:exported="true"
            android:launchMode="singleTop"
            android:theme="@style/LaunchTheme"
            android:configChanges="orientation|keyboardHidden|keyboard|screenSize|smallestScreenSize|locale|layoutDirection|fontScale|screenLayout|density|uiMode"
            android:hardwareAccelerated="true"
            android:windowSoftInputMode="adjustResize">
            <intent-filter>
                <action android:name="android.intent.action.MAIN"/>
                <category android:name="android.intent.category.LAUNCHER"/>
            </intent-filter>
        </activity>

        <!-- إعادة جدولة التنبيهات تلقائياً بعد إعادة تشغيل الجهاز -->
        <receiver
            android:exported="false"
            android:name="com.dexterous.flutterlocalnotifications.ScheduledNotificationBootReceiver">
            <intent-filter>
                <action android:name="android.intent.action.BOOT_COMPLETED"/>
                <action android:name="android.intent.action.MY_PACKAGE_REPLACED"/>
            </intent-filter>
        </receiver>
        <receiver
            android:exported="false"
            android:name="com.dexterous.flutterlocalnotifications.ScheduledNotificationReceiver" />

        <meta-data
            android:name="flutterEmbedding"
            android:value="2" />
    </application>
</manifest>
`,
  },
  {
    path: 'lib/core/constants/app_colors.dart',
    title: 'لوحة الألوان الرسمية (#0D1B2A و #C6A75E)',
    layer: 'core',
    language: 'dart',
    code: `import 'package:flutter/material.dart';

class AppColors {
  AppColors._();

  // الهوية الأساسية: كحلي داكن + ذهبي
  static const Color navy950 = Color(0xFF09131F);
  static const Color navy900 = Color(0xFF0D1B2A);
  static const Color navy800 = Color(0xFF152538);
  static const Color navy700 = Color(0xFF1E324B);
  static const Color navy600 = Color(0xFF2A4361);

  static const Color gold600 = Color(0xFF9E7E36);
  static const Color gold500 = Color(0xFFC6A75E);
  static const Color gold400 = Color(0xFFD6BC7E);
  static const Color goldSoft = Color(0xFFFBF5E6);

  // ألوان الوضع النهاري
  static const Color lightBg = Color(0xFFF4F5F7);
  static const Color lightCard = Color(0xFFFFFFFF);
  static const Color lightBorder = Color(0xFFE2E8F0);

  // ألوان الحالات الدلالية في التقويم
  static const Color singleShift = Color(0xFF059669);
  static const Color doubleShift = Color(0xFF0D1B2A);
  static const Color onCall = Color(0xFFC6A75E);
  static const Color missingPunch = Color(0xFFF59E0B);
  static const Color compOff = Color(0xFF0284C7);
  static const Color offDay = Color(0xFF64748B);
}
`,
  },
  {
    path: 'lib/core/theme/app_theme.dart',
    title: 'السمات النهارية والداكنة مع خطي Cairo و Tajawal',
    layer: 'core',
    language: 'dart',
    code: `import 'package:flutter/material.dart';
import '../constants/app_colors.dart';

class AppTheme {
  AppTheme._();

  static ThemeData light() {
    final base = ThemeData(
      useMaterial3: true,
      brightness: Brightness.light,
      fontFamily: 'Tajawal',
      scaffoldBackgroundColor: AppColors.lightBg,
      colorScheme: const ColorScheme.light(
        primary: AppColors.navy900,
        secondary: AppColors.gold500,
        surface: AppColors.lightCard,
        onPrimary: Colors.white,
        onSecondary: AppColors.navy900,
        onSurface: AppColors.navy900,
      ),
    );

    return base.copyWith(
      appBarTheme: const AppBarTheme(
        backgroundColor: AppColors.lightCard,
        foregroundColor: AppColors.navy900,
        elevation: 0,
        centerTitle: false,
      ),
      cardTheme: CardTheme(
        color: AppColors.lightCard,
        elevation: 0,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(18),
          side: const BorderSide(color: AppColors.lightBorder),
        ),
      ),
      textTheme: base.textTheme.copyWith(
        headlineMedium: base.textTheme.headlineMedium?.copyWith(
          fontFamily: 'Cairo',
          fontWeight: FontWeight.w800,
          color: AppColors.navy900,
        ),
        titleLarge: base.textTheme.titleLarge?.copyWith(
          fontFamily: 'Cairo',
          fontWeight: FontWeight.w700,
          color: AppColors.navy900,
        ),
      ),
    );
  }

  static ThemeData dark() {
    final base = ThemeData(
      useMaterial3: true,
      brightness: Brightness.dark,
      fontFamily: 'Tajawal',
      scaffoldBackgroundColor: AppColors.navy950,
      colorScheme: const ColorScheme.dark(
        primary: AppColors.gold500,
        secondary: AppColors.gold400,
        surface: AppColors.navy900,
        onPrimary: AppColors.navy900,
        onSecondary: AppColors.navy900,
        onSurface: Colors.white,
      ),
    );

    return base.copyWith(
      appBarTheme: const AppBarTheme(
        backgroundColor: AppColors.navy900,
        foregroundColor: Colors.white,
        elevation: 0,
        centerTitle: false,
      ),
      cardTheme: CardTheme(
        color: AppColors.navy900,
        elevation: 0,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(18),
          side: const BorderSide(color: AppColors.navy700),
        ),
      ),
      textTheme: base.textTheme.copyWith(
        headlineMedium: base.textTheme.headlineMedium?.copyWith(
          fontFamily: 'Cairo',
          fontWeight: FontWeight.w800,
          color: Colors.white,
        ),
        titleLarge: base.textTheme.titleLarge?.copyWith(
          fontFamily: 'Cairo',
          fontWeight: FontWeight.w700,
          color: Colors.white,
        ),
      ),
    );
  }
}
`,
  },
  {
    path: 'lib/domain/entities/attendance_record.dart',
    title: 'كيان سجل الحضور والاستدعاء (Domain Entity)',
    layer: 'domain',
    language: 'dart',
    code: `enum ShiftMode { single, double }

enum CompensationType { cash, compDay }

enum DayStatus { single, double, onCall, missing, compOff, off, empty }

class OnCallDetails {
  final bool enabled;
  final String reason;
  final double hours;
  final CompensationType compensation;

  const OnCallDetails({
    required this.enabled,
    required this.reason,
    required this.hours,
    required this.compensation,
  });

  Map<String, dynamic> toJson() => {
        'enabled': enabled,
        'reason': reason,
        'hours': hours,
        'compensation': compensation == CompensationType.compDay ? 'comp_day' : 'cash',
      };

  factory OnCallDetails.fromJson(Map<String, dynamic> json) => OnCallDetails(
        enabled: json['enabled'] == true,
        reason: (json['reason'] ?? '').toString(),
        hours: (json['hours'] as num?)?.toDouble() ?? 0.0,
        compensation: json['compensation'] == 'comp_day'
            ? CompensationType.compDay
            : CompensationType.cash,
      );
}

class AttendanceRecord {
  final String date; // YYYY-MM-DD
  final ShiftMode shiftMode;
  final String? firstIn; // HH:mm
  final String? firstOut;
  final String? secondIn;
  final String? secondOut;
  final bool isOffDay;
  final bool isCompOffDay;
  final OnCallDetails? onCall;
  final String? note;
  final String updatedAt;

  const AttendanceRecord({
    required this.date,
    required this.shiftMode,
    this.firstIn,
    this.firstOut,
    this.secondIn,
    this.secondOut,
    this.isOffDay = false,
    this.isCompOffDay = false,
    this.onCall,
    this.note,
    required this.updatedAt,
  });

  AttendanceRecord copyWith({
    ShiftMode? shiftMode,
    String? firstIn,
    String? firstOut,
    String? secondIn,
    String? secondOut,
    bool? isOffDay,
    bool? isCompOffDay,
    OnCallDetails? onCall,
    String? note,
    String? updatedAt,
  }) {
    return AttendanceRecord(
      date: date,
      shiftMode: shiftMode ?? this.shiftMode,
      firstIn: firstIn ?? this.firstIn,
      firstOut: firstOut ?? this.firstOut,
      secondIn: secondIn ?? this.secondIn,
      secondOut: secondOut ?? this.secondOut,
      isOffDay: isOffDay ?? this.isOffDay,
      isCompOffDay: isCompOffDay ?? this.isCompOffDay,
      onCall: onCall ?? this.onCall,
      note: note ?? this.note,
      updatedAt: updatedAt ?? DateTime.now().toIso8601String(),
    );
  }

  Map<String, dynamic> toJson() => {
        'date': date,
        'shiftMode': shiftMode == ShiftMode.single ? 'single' : 'double',
        'firstIn': firstIn,
        'firstOut': firstOut,
        'secondIn': secondIn,
        'secondOut': secondOut,
        'isOffDay': isOffDay,
        'isCompOffDay': isCompOffDay,
        'onCall': onCall?.toJson(),
        'note': note,
        'updatedAt': updatedAt,
      };

  factory AttendanceRecord.fromJson(Map<String, dynamic> json) => AttendanceRecord(
        date: json['date'].toString(),
        shiftMode: json['shiftMode'] == 'single' ? ShiftMode.single : ShiftMode.double,
        firstIn: json['firstIn']?.toString(),
        firstOut: json['firstOut']?.toString(),
        secondIn: json['secondIn']?.toString(),
        secondOut: json['secondOut']?.toString(),
        isOffDay: json['isOffDay'] == true,
        isCompOffDay: json['isCompOffDay'] == true,
        onCall: json['onCall'] is Map
            ? OnCallDetails.fromJson(Map<String, dynamic>.from(json['onCall']))
            : null,
        note: json['note']?.toString(),
        updatedAt: (json['updatedAt'] ?? DateTime.now().toIso8601String()).toString(),
      );
}
`,
  },
  {
    path: 'lib/domain/entities/app_settings.dart',
    title: 'كيان إعدادات التطبيق والتنبيهات',
    layer: 'domain',
    language: 'dart',
    code: `import 'attendance_record.dart';

class AppSettings {
  final String employeeName;
  final String jobTitle;
  final ShiftMode defaultShiftMode;
  final String morningIn;
  final String morningOut;
  final String eveningIn;
  final String eveningOut;
  final List<int> weeklyOffDays; // Dart DateTime.weekday: 1=Mon .. 5=Fri, 6=Sat, 7=Sun
  final bool darkMode;
  final bool remindersEnabled;

  const AppSettings({
    this.employeeName = 'اسم الموظف',
    this.jobTitle = 'مهندس أنظمة',
    this.defaultShiftMode = ShiftMode.double,
    this.morningIn = '08:00',
    this.morningOut = '12:30',
    this.eveningIn = '16:00',
    this.eveningOut = '20:00',
    this.weeklyOffDays = const [DateTime.friday, DateTime.saturday],
    this.darkMode = true,
    this.remindersEnabled = true,
  });

  AppSettings copyWith({
    String? employeeName,
    String? jobTitle,
    ShiftMode? defaultShiftMode,
    String? morningIn,
    String? morningOut,
    String? eveningIn,
    String? eveningOut,
    List<int>? weeklyOffDays,
    bool? darkMode,
    bool? remindersEnabled,
  }) =>
      AppSettings(
        employeeName: employeeName ?? this.employeeName,
        jobTitle: jobTitle ?? this.jobTitle,
        defaultShiftMode: defaultShiftMode ?? this.defaultShiftMode,
        morningIn: morningIn ?? this.morningIn,
        morningOut: morningOut ?? this.morningOut,
        eveningIn: eveningIn ?? this.eveningIn,
        eveningOut: eveningOut ?? this.eveningOut,
        weeklyOffDays: weeklyOffDays ?? this.weeklyOffDays,
        darkMode: darkMode ?? this.darkMode,
        remindersEnabled: remindersEnabled ?? this.remindersEnabled,
      );

  Map<String, dynamic> toJson() => {
        'employeeName': employeeName,
        'jobTitle': jobTitle,
        'defaultShiftMode': defaultShiftMode == ShiftMode.single ? 'single' : 'double',
        'morningIn': morningIn,
        'morningOut': morningOut,
        'eveningIn': eveningIn,
        'eveningOut': eveningOut,
        'weeklyOffDays': weeklyOffDays,
        'darkMode': darkMode,
        'remindersEnabled': remindersEnabled,
      };

  factory AppSettings.fromJson(Map<String, dynamic> json) => AppSettings(
        employeeName: (json['employeeName'] ?? 'اسم الموظف').toString(),
        jobTitle: (json['jobTitle'] ?? '').toString(),
        defaultShiftMode:
            json['defaultShiftMode'] == 'single' ? ShiftMode.single : ShiftMode.double,
        morningIn: (json['morningIn'] ?? '08:00').toString(),
        morningOut: (json['morningOut'] ?? '12:30').toString(),
        eveningIn: (json['eveningIn'] ?? '16:00').toString(),
        eveningOut: (json['eveningOut'] ?? '20:00').toString(),
        weeklyOffDays: (json['weeklyOffDays'] as List?)
                ?.map((e) => (e as num).toInt())
                .toList() ??
            const [DateTime.friday, DateTime.saturday],
        darkMode: json['darkMode'] != false,
        remindersEnabled: json['remindersEnabled'] != false,
      );
}
`,
  },
  {
    path: 'lib/domain/usecases/attendance_calculator.dart',
    title: 'منطق حساب الساعات، كشف البصمة الناقصة، والإحصائيات',
    layer: 'domain',
    language: 'dart',
    code: `import '../entities/attendance_record.dart';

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
          '\${date.year}-\${date.month.toString().padLeft(2, '0')}-\${date.day.toString().padLeft(2, '0')}';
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
`,
  },
  {
    path: 'lib/data/datasources/hive_local_datasource.dart',
    title: 'تخزين Hive المحلي بالكامل بدون إنترنت',
    layer: 'data',
    language: 'dart',
    code: `import 'dart:convert';
import 'package:hive_flutter/hive_flutter.dart';
import '../../domain/entities/attendance_record.dart';
import '../../domain/entities/app_settings.dart';

class HiveLocalDataSource {
  static const String recordsBoxName = 'basmati_records';
  static const String settingsBoxName = 'basmati_settings';
  static const String settingsKey = 'app_settings';

  Future<void> init() async {
    await Hive.initFlutter();
    await Hive.openBox<String>(recordsBoxName);
    await Hive.openBox<String>(settingsBoxName);
  }

  Box<String> get _recordsBox => Hive.box<String>(recordsBoxName);
  Box<String> get _settingsBox => Hive.box<String>(settingsBoxName);

  Map<String, AttendanceRecord> loadAllRecords() {
    final result = <String, AttendanceRecord>{};
    for (final key in _recordsBox.keys) {
      final raw = _recordsBox.get(key);
      if (raw != null) {
        final decoded = jsonDecode(raw) as Map<String, dynamic>;
        final rec = AttendanceRecord.fromJson(decoded);
        result[rec.date] = rec;
      }
    }
    return result;
  }

  Future<void> saveRecord(AttendanceRecord record) async {
    await _recordsBox.put(record.date, jsonEncode(record.toJson()));
  }

  Future<void> deleteRecord(String dateKey) async {
    await _recordsBox.delete(dateKey);
  }

  Future<void> replaceAllRecords(List<AttendanceRecord> records) async {
    await _recordsBox.clear();
    for (final r in records) {
      await _recordsBox.put(r.date, jsonEncode(r.toJson()));
    }
  }

  AppSettings loadSettings() {
    final raw = _settingsBox.get(settingsKey);
    if (raw == null) return const AppSettings();
    return AppSettings.fromJson(jsonDecode(raw) as Map<String, dynamic>);
  }

  Future<void> saveSettings(AppSettings settings) async {
    await _settingsBox.put(settingsKey, jsonEncode(settings.toJson()));
  }
}
`,
  },
  {
    path: 'lib/core/services/notification_service.dart',
    title: 'خدمة التنبيهات المحلية في الخلفية (flutter_local_notifications + timezone)',
    layer: 'core',
    language: 'dart',
    code: `import 'package:flutter_local_notifications/flutter_local_notifications.dart';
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
`,
  },
  {
    path: 'lib/core/services/backup_service.dart',
    title: 'خدمة النسخ الاحتياطي والاستعادة JSON (file_picker + share_plus)',
    layer: 'core',
    language: 'dart',
    code: `import 'dart:convert';
import 'dart:io';
import 'package:file_picker/file_picker.dart';
import 'package:path_provider/path_provider.dart';
import 'package:share_plus/share_plus.dart';
import '../../domain/entities/app_settings.dart';
import '../../domain/entities/attendance_record.dart';

class BackupResult {
  final AppSettings settings;
  final List<AttendanceRecord> records;

  BackupResult(this.settings, this.records);
}

class BackupService {
  static Future<void> exportBackup({
    required AppSettings settings,
    required List<AttendanceRecord> records,
  }) async {
    final payload = {
      'app': 'basmati',
      'version': 1,
      'exportedAt': DateTime.now().toIso8601String(),
      'settings': settings.toJson(),
      'records': records.map((e) => e.toJson()).toList(),
    };

    final dir = await getTemporaryDirectory();
    final fileName = 'basmati-backup-\${DateTime.now().toIso8601String().substring(0, 10)}.json';
    final file = File('\${dir.path}/\$fileName');
    await file.writeAsString(const JsonEncoder.withIndent('  ').convert(payload));

    await Share.shareXFiles([XFile(file.path)], text: 'نسخة احتياطية — تطبيق بصمتي');
  }

  static Future<BackupResult?> importBackup() async {
    final picked = await FilePicker.platform.pickFiles(
      type: FileType.custom,
      allowedExtensions: ['json'],
    );
    if (picked == null || picked.files.single.path == null) return null;

    final raw = await File(picked.files.single.path!).readAsString();
    final decoded = jsonDecode(raw) as Map<String, dynamic>;
    if (decoded['app'] != 'basmati' || decoded['records'] is! List) {
      throw const FormatException('ملف النسخة الاحتياطية غير صالح لتطبيق بصمتي.');
    }

    final settings = AppSettings.fromJson(
      Map<String, dynamic>.from(decoded['settings'] ?? {}),
    );
    final records = (decoded['records'] as List)
        .map((item) => AttendanceRecord.fromJson(Map<String, dynamic>.from(item)))
        .toList();

    return BackupResult(settings, records);
  }
}
`,
  },
  {
    path: 'lib/core/services/report_export_service.dart',
    title: 'تصدير التقارير الشهرية PDF عربي و CSV ومشاركتها',
    layer: 'core',
    language: 'dart',
    code: `import 'dart:io';
import 'package:csv/csv.dart';
import 'package:flutter/services.dart';
import 'package:path_provider/path_provider.dart';
import 'package:pdf/pdf.dart';
import 'package:pdf/widgets.dart' as pw;
import 'package:share_plus/share_plus.dart';
import '../../domain/entities/app_settings.dart';
import '../../domain/entities/attendance_record.dart';
import '../../domain/usecases/attendance_calculator.dart';

class ReportExportService {
  static Future<void> exportMonthlyPdf({
    required int year,
    required int month,
    required AppSettings settings,
    required Map<String, AttendanceRecord> recordsMap,
  }) async {
    final cairoRegular = pw.Font.ttf(
      await rootBundle.load('assets/fonts/Cairo-Regular.ttf'),
    );
    final cairoBold = pw.Font.ttf(
      await rootBundle.load('assets/fonts/Cairo-Bold.ttf'),
    );

    final summary = AttendanceCalculator.summarizeMonth(
      year,
      month,
      recordsMap,
      settings.weeklyOffDays,
    );

    final doc = pw.Document();
    final daysInMonth = DateTime(year, month + 1, 0).day;

    doc.addPage(
      pw.MultiPage(
        pageFormat: PdfPageFormat.a4,
        textDirection: pw.TextDirection.rtl,
        theme: pw.ThemeData.withFont(base: cairoRegular, bold: cairoBold),
        build: (context) => [
          pw.Container(
            padding: const pw.EdgeInsets.only(bottom: 12),
            decoration: const pw.BoxDecoration(
              border: pw.Border(
                bottom: pw.BorderSide(color: PdfColor.fromInt(0xFF0D1B2A), width: 2),
              ),
            ),
            child: pw.Row(
              mainAxisAlignment: pw.MainAxisAlignment.spaceBetween,
              children: [
                pw.Column(
                  crossAxisAlignment: pw.CrossAxisAlignment.start,
                  children: [
                    pw.Text(
                      'تقرير الحضور الشهري — بصمتي',
                      style: pw.TextStyle(font: cairoBold, fontSize: 18),
                    ),
                    pw.Text('\${settings.employeeName} · \${settings.jobTitle}'),
                  ],
                ),
                pw.Text(
                  '\$year / \${month.toString().padLeft(2, '0')}',
                  style: pw.TextStyle(
                    font: cairoBold,
                    color: const PdfColor.fromInt(0xFF9E7E36),
                  ),
                ),
              ],
            ),
          ),
          pw.SizedBox(height: 14),
          pw.Text(
            'أيام الدوام الفعلية: \${summary.actualWorkDays} | فترة واحدة: \${summary.singleShiftDays} | فترتان: \${summary.doubleShiftDays} | الاستدعاءات: \${summary.onCallDays} (\${summary.onCallHours} س) | البصمات الناقصة: \${summary.missingPunchDays}',
            style: const pw.TextStyle(fontSize: 10),
          ),
          pw.SizedBox(height: 12),
          pw.TableHelper.fromTextArray(
            headers: ['التاريخ', 'الصباحية', 'المسائية', 'استدعاء', 'ملاحظة'],
            headerStyle: pw.TextStyle(
              font: cairoBold,
              fontSize: 9,
              color: PdfColors.white,
            ),
            headerDecoration: const pw.BoxDecoration(
              color: PdfColor.fromInt(0xFF0D1B2A),
            ),
            cellStyle: const pw.TextStyle(fontSize: 8),
            data: List.generate(daysInMonth, (i) {
              final d = i + 1;
              final key =
                  '\$year-\${month.toString().padLeft(2, '0')}-\${d.toString().padLeft(2, '0')}';
              final r = recordsMap[key];
              return [
                key,
                r == null ? '-' : '\${r.firstIn ?? '؟'} - \${r.firstOut ?? '؟'}',
                r?.shiftMode == ShiftMode.double
                    ? '\${r?.secondIn ?? '؟'} - \${r?.secondOut ?? '؟'}'
                    : '-',
                r?.onCall?.enabled == true ? '\${r!.onCall!.hours} س' : '-',
                r?.onCall?.enabled == true ? r!.onCall!.reason : (r?.note ?? ''),
              ];
            }),
          ),
        ],
      ),
    );

    final dir = await getTemporaryDirectory();
    final file = File('\${dir.path}/basmati-\$year-\${month.toString().padLeft(2, '0')}.pdf');
    await file.writeAsBytes(await doc.save());
    await Share.shareXFiles([XFile(file.path)], text: 'تقرير الحضور الشهري PDF');
  }

  static Future<void> exportMonthlyCsv({
    required int year,
    required int month,
    required Map<String, AttendanceRecord> recordsMap,
  }) async {
    final daysInMonth = DateTime(year, month + 1, 0).day;
    final rows = <List<dynamic>>[
      ['التاريخ', 'النظام', 'دخول صباحي', 'خروج صباحي', 'دخول مسائي', 'خروج مسائي', 'استدعاء', 'الساعات', 'التعويض', 'ملاحظة'],
    ];

    for (var d = 1; d <= daysInMonth; d++) {
      final key =
          '\$year-\${month.toString().padLeft(2, '0')}-\${d.toString().padLeft(2, '0')}';
      final r = recordsMap[key];
      rows.add([
        key,
        r == null ? '-' : (r.shiftMode == ShiftMode.double ? 'فترتان' : 'فترة واحدة'),
        r?.firstIn ?? '',
        r?.firstOut ?? '',
        r?.secondIn ?? '',
        r?.secondOut ?? '',
        r?.onCall?.enabled == true ? 'نعم' : 'لا',
        r?.onCall?.enabled == true ? r!.onCall!.hours : '',
        r?.onCall?.enabled == true
            ? (r!.onCall!.compensation == CompensationType.cash ? 'بدل مالي' : 'راحة بديلة')
            : '',
        r?.note ?? '',
      ]);
    }

    final csvString = '\\uFEFF\${const ListToCsvConverter().convert(rows)}';
    final dir = await getTemporaryDirectory();
    final file = File('\${dir.path}/basmati-\$year-\${month.toString().padLeft(2, '0')}.csv');
    await file.writeAsString(csvString);
    await Share.shareXFiles([XFile(file.path)], text: 'تقرير الحضور الشهري CSV');
  }
}
`,
  },
  {
    path: 'lib/main.dart',
    title: 'نقطة الدخول الرئيسية (RTL عربي + Riverpod + Hive)',
    layer: 'presentation',
    language: 'dart',
    code: `import 'package:flutter/material.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'core/services/notification_service.dart';
import 'core/theme/app_theme.dart';
import 'data/datasources/hive_local_datasource.dart';
import 'presentation/pages/main_shell_page.dart';
import 'presentation/providers/attendance_controller.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();

  final dataSource = HiveLocalDataSource();
  await dataSource.init();

  await NotificationService.instance.init();
  final initialSettings = dataSource.loadSettings();
  await NotificationService.instance.scheduleDailyReminders(initialSettings);

  runApp(
    ProviderScope(
      overrides: [
        hiveDataSourceProvider.overrideWithValue(dataSource),
      ],
      child: const BasmatiApp(),
    ),
  );
}

class BasmatiApp extends ConsumerWidget {
  const BasmatiApp({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final settings = ref.watch(attendanceControllerProvider).settings;

    return MaterialApp(
      title: 'بصمتي',
      debugShowCheckedModeBanner: false,
      locale: const Locale('ar'),
      supportedLocales: const [Locale('ar')],
      localizationsDelegates: const [
        GlobalMaterialLocalizations.delegate,
        GlobalWidgetsLocalizations.delegate,
        GlobalCupertinoLocalizations.delegate,
      ],
      theme: AppTheme.light(),
      darkTheme: AppTheme.dark(),
      themeMode: settings.darkMode ? ThemeMode.dark : ThemeMode.light,
      home: const Directionality(
        textDirection: TextDirection.rtl,
        child: MainShellPage(),
      ),
    );
  }
}
`,
  },
  {
    path: 'lib/presentation/pages/main_shell_page.dart',
    title: 'شريط التنقل السفلي (اليوم · التقويم · الإحصائيات · الإعدادات)',
    layer: 'presentation',
    language: 'dart',
    code: `import 'package:flutter/material.dart';
import '../../core/constants/app_colors.dart';
import 'today_page.dart';
import 'calendar_page.dart';
import 'stats_page.dart';
import 'settings_page.dart';

class MainShellPage extends StatefulWidget {
  const MainShellPage({super.key});

  @override
  State<MainShellPage> createState() => _MainShellPageState();
}

class _MainShellPageState extends State<MainShellPage> {
  int _index = 0;

  final _pages = const [
    TodayPage(),
    CalendarPage(),
    StatsPage(),
    SettingsPage(),
  ];

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    return Scaffold(
      body: SafeArea(child: IndexedStack(index: _index, children: _pages)),
      bottomNavigationBar: NavigationBar(
        selectedIndex: _index,
        onDestinationSelected: (i) => setState(() => _index = i),
        backgroundColor: isDark ? AppColors.navy900 : Colors.white,
        indicatorColor: AppColors.gold500.withOpacity(0.22),
        destinations: const [
          NavigationDestination(
            icon: Icon(Icons.fingerprint),
            label: 'اليوم',
          ),
          NavigationDestination(
            icon: Icon(Icons.calendar_month_outlined),
            selectedIcon: Icon(Icons.calendar_month),
            label: 'التقويم',
          ),
          NavigationDestination(
            icon: Icon(Icons.bar_chart_outlined),
            selectedIcon: Icon(Icons.bar_chart),
            label: 'الإحصائيات',
          ),
          NavigationDestination(
            icon: Icon(Icons.settings_outlined),
            selectedIcon: Icon(Icons.settings),
            label: 'الإعدادات',
          ),
        ],
      ),
    );
  }
}
`,
  },
  {
    path: 'lib/presentation/pages/calendar_page.dart',
    title: 'شاشة التقويم الشهري (table_calendar بألوان كل حالة)',
    layer: 'presentation',
    language: 'dart',
    code: `import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:table_calendar/table_calendar.dart';
import '../../core/constants/app_colors.dart';
import '../../domain/entities/attendance_record.dart';
import '../../domain/usecases/attendance_calculator.dart';
import '../providers/attendance_controller.dart';
import '../widgets/day_editor_sheet.dart';

class CalendarPage extends ConsumerStatefulWidget {
  const CalendarPage({super.key});

  @override
  ConsumerState<CalendarPage> createState() => _CalendarPageState();
}

class _CalendarPageState extends ConsumerState<CalendarPage> {
  DateTime _focusedDay = DateTime.now();

  Color _statusColor(DayStatus status) => switch (status) {
        DayStatus.single => AppColors.singleShift,
        DayStatus.double => AppColors.navy700,
        DayStatus.onCall => AppColors.gold500,
        DayStatus.missing => AppColors.missingPunch,
        DayStatus.compOff => AppColors.compOff,
        DayStatus.off => AppColors.offDay,
        DayStatus.empty => Colors.transparent,
      };

  @override
  Widget build(BuildContext context) {
    final state = ref.watch(attendanceControllerProvider);

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Text('التقويم الشهري', style: Theme.of(context).textTheme.headlineMedium),
        const SizedBox(height: 16),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(12),
            child: TableCalendar(
              locale: 'ar',
              firstDay: DateTime(2020, 1, 1),
              lastDay: DateTime(2035, 12, 31),
              focusedDay: _focusedDay,
              startingDayOfWeek: StartingDayOfWeek.saturday,
              headerStyle: const HeaderStyle(
                formatButtonVisible: false,
                titleCentered: true,
              ),
              onPageChanged: (day) => setState(() => _focusedDay = day),
              onDaySelected: (selected, focused) {
                setState(() => _focusedDay = focused);
                showModalBottomSheet(
                  context: context,
                  isScrollControlled: true,
                  builder: (_) => DayEditorSheet(date: selected),
                );
              },
              calendarBuilders: CalendarBuilders(
                defaultBuilder: (context, day, focused) {
                  final key =
                      '\${day.year}-\${day.month.toString().padLeft(2, '0')}-\${day.day.toString().padLeft(2, '0')}';
                  final status = AttendanceCalculator.classify(
                    day,
                    state.records[key],
                    state.settings.weeklyOffDays,
                  );
                  final tint = _statusColor(status);
                  return Container(
                    margin: const EdgeInsets.all(3),
                    decoration: BoxDecoration(
                      color: tint == Colors.transparent
                          ? null
                          : tint.withOpacity(0.18),
                      borderRadius: BorderRadius.circular(10),
                      border: status == DayStatus.onCall
                          ? Border.all(color: AppColors.gold500)
                          : null,
                    ),
                    alignment: Alignment.center,
                    child: Text('\${day.day}'),
                  );
                },
              ),
            ),
          ),
        ),
      ],
    );
  }
}
`,
  },
  {
    path: 'lib/presentation/providers/attendance_controller.dart',
    title: 'إدارة الحالة (Riverpod Controller) المتصلة بـ Hive',
    layer: 'presentation',
    language: 'dart',
    code: `import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/services/notification_service.dart';
import '../../data/datasources/hive_local_datasource.dart';
import '../../domain/entities/app_settings.dart';
import '../../domain/entities/attendance_record.dart';

final hiveDataSourceProvider = Provider<HiveLocalDataSource>((ref) {
  throw UnimplementedError('يجب حقن HiveLocalDataSource داخل main.dart');
});

class AttendanceState {
  final Map<String, AttendanceRecord> records;
  final AppSettings settings;

  const AttendanceState({required this.records, required this.settings});

  AttendanceState copyWith({
    Map<String, AttendanceRecord>? records,
    AppSettings? settings,
  }) =>
      AttendanceState(
        records: records ?? this.records,
        settings: settings ?? this.settings,
      );
}

class AttendanceController extends StateNotifier<AttendanceState> {
  AttendanceController(this._ds)
      : super(AttendanceState(
          records: _ds.loadAllRecords(),
          settings: _ds.loadSettings(),
        ));

  final HiveLocalDataSource _ds;

  String keyFor(DateTime d) =>
      '\${d.year}-\${d.month.toString().padLeft(2, '0')}-\${d.day.toString().padLeft(2, '0')}';

  Future<void> saveRecord(AttendanceRecord record) async {
    await _ds.saveRecord(record);
    final next = Map<String, AttendanceRecord>.from(state.records);
    next[record.date] = record;
    state = state.copyWith(records: next);
  }

  Future<void> deleteRecord(String dateKey) async {
    await _ds.deleteRecord(dateKey);
    final next = Map<String, AttendanceRecord>.from(state.records);
    next.remove(dateKey);
    state = state.copyWith(records: next);
  }

  Future<void> quickPunch(DateTime date, String field, String hhmm) async {
    final key = keyFor(date);
    final existing = state.records[key];
    final base = existing ??
        AttendanceRecord(
          date: key,
          shiftMode: state.settings.defaultShiftMode,
          updatedAt: DateTime.now().toIso8601String(),
        );
    final updated = switch (field) {
      'firstIn' => base.copyWith(firstIn: hhmm, isOffDay: false, isCompOffDay: false),
      'firstOut' => base.copyWith(firstOut: hhmm),
      'secondIn' => base.copyWith(secondIn: hhmm),
      'secondOut' => base.copyWith(secondOut: hhmm),
      _ => base,
    };
    await saveRecord(updated);
  }

  Future<void> updateSettings(AppSettings settings) async {
    await _ds.saveSettings(settings);
    state = state.copyWith(settings: settings);
    await NotificationService.instance.scheduleDailyReminders(settings);
  }

  Future<void> restoreBackup(
    AppSettings settings,
    List<AttendanceRecord> records,
  ) async {
    await _ds.replaceAllRecords(records);
    await _ds.saveSettings(settings);
    state = AttendanceState(
      records: {for (final r in records) r.date: r},
      settings: settings,
    );
    await NotificationService.instance.scheduleDailyReminders(settings);
  }
}

final attendanceControllerProvider =
    StateNotifierProvider<AttendanceController, AttendanceState>((ref) {
  final ds = ref.watch(hiveDataSourceProvider);
  return AttendanceController(ds);
});
`,
  },
  {
    path: 'lib/presentation/pages/today_page.dart',
    title: 'شاشة اليوم (بصمة سريعة + عداد + فترتان + استدعاء)',
    layer: 'presentation',
    language: 'dart',
    code: `import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/constants/app_colors.dart';
import '../../domain/entities/attendance_record.dart';
import '../../domain/usecases/attendance_calculator.dart';
import '../providers/attendance_controller.dart';
import '../widgets/day_editor_sheet.dart';

class TodayPage extends ConsumerStatefulWidget {
  const TodayPage({super.key});

  @override
  ConsumerState<TodayPage> createState() => _TodayPageState();
}

class _TodayPageState extends ConsumerState<TodayPage> {
  Timer? _timer;
  DateTime _now = DateTime.now();

  @override
  void initState() {
    super.initState();
    _timer = Timer.periodic(const Duration(seconds: 1), (_) {
      setState(() => _now = DateTime.now());
    });
  }

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  String _hhmm(DateTime d) =>
      '\${d.hour.toString().padLeft(2, '0')}:\${d.minute.toString().padLeft(2, '0')}';

  @override
  Widget build(BuildContext context) {
    final state = ref.watch(attendanceControllerProvider);
    final controller = ref.read(attendanceControllerProvider.notifier);
    final todayKey = controller.keyFor(_now);
    final record = state.records[todayKey];
    final nextHint = AttendanceCalculator.nextPunch(
      record,
      state.settings.defaultShiftMode,
    );
    final completedMin = AttendanceCalculator.regularMinutes(record);

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Text(
          'مرحباً، \${state.settings.employeeName}',
          style: Theme.of(context).textTheme.headlineMedium,
        ),
        const SizedBox(height: 16),
        Container(
          padding: const EdgeInsets.all(22),
          decoration: BoxDecoration(
            color: AppColors.navy900,
            borderRadius: BorderRadius.circular(22),
            border: Border.all(color: AppColors.navy700),
          ),
          child: Column(
            children: [
              Text(
                nextHint.description,
                textAlign: TextAlign.center,
                style: const TextStyle(color: AppColors.gold400, fontSize: 13),
              ),
              const SizedBox(height: 18),
              Text(
                '\${_hhmm(_now)}:\${_now.second.toString().padLeft(2, '0')}',
                style: const TextStyle(
                  color: Colors.white,
                  fontSize: 44,
                  fontWeight: FontWeight.w700,
                  fontFeatures: [FontFeature.tabularFigures()],
                ),
              ),
              const SizedBox(height: 6),
              Text(
                'إجمالي الساعات المسجلة اليوم: \${(completedMin ~/ 60)} س \${(completedMin % 60)} د',
                style: const TextStyle(color: Colors.white70, fontSize: 12),
              ),
              const SizedBox(height: 22),
              SizedBox(
                width: double.infinity,
                height: 54,
                child: FilledButton.icon(
                  style: FilledButton.styleFrom(
                    backgroundColor: AppColors.gold500,
                    foregroundColor: AppColors.navy900,
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(16),
                    ),
                  ),
                  icon: const Icon(Icons.fingerprint, size: 24),
                  label: Text(
                    nextHint.label,
                    style: const TextStyle(fontFamily: 'Cairo', fontWeight: FontWeight.w800),
                  ),
                  onPressed: () {
                    if (nextHint.field != null) {
                      controller.quickPunch(_now, nextHint.field!, _hhmm(_now));
                    } else {
                      showModalBottomSheet(
                        context: context,
                        isScrollControlled: true,
                        builder: (_) => DayEditorSheet(date: _now),
                      );
                    }
                  },
                ),
              ),
              const SizedBox(height: 10),
              TextButton.icon(
                onPressed: () => showModalBottomSheet(
                  context: context,
                  isScrollControlled: true,
                  builder: (_) => DayEditorSheet(date: _now),
                ),
                icon: const Icon(Icons.edit_outlined, color: AppColors.gold400),
                label: const Text(
                  'تعديل يدوي أو تسجيل استدعاء في يوم إجازة',
                  style: TextStyle(color: Colors.white),
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 16),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'نظام الدوام: \${(record?.shiftMode ?? state.settings.defaultShiftMode) == ShiftMode.double ? "فترتان" : "فترة واحدة"}',
                  style: const TextStyle(fontWeight: FontWeight.bold),
                ),
                const SizedBox(height: 12),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text('صباحية: \${record?.firstIn ?? "--:--"} - \${record?.firstOut ?? "--:--"}'),
                    if ((record?.shiftMode ?? state.settings.defaultShiftMode) == ShiftMode.double)
                      Text('مسائية: \${record?.secondIn ?? "--:--"} - \${record?.secondOut ?? "--:--"}'),
                  ],
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }
}
`,
  },
  {
    path: 'lib/presentation/pages/stats_page.dart',
    title: 'شاشة الإحصائيات وتصدير تقارير PDF و CSV',
    layer: 'presentation',
    language: 'dart',
    code: `import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/services/report_export_service.dart';
import '../../domain/usecases/attendance_calculator.dart';
import '../providers/attendance_controller.dart';

class StatsPage extends ConsumerWidget {
  const StatsPage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final now = DateTime.now();
    final state = ref.watch(attendanceControllerProvider);
    final summary = AttendanceCalculator.summarizeMonth(
      now.year,
      now.month,
      state.records,
      state.settings.weeklyOffDays,
    );

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Text('الإحصائيات والتقارير', style: Theme.of(context).textTheme.headlineMedium),
        const SizedBox(height: 16),
        GridView.count(
          crossAxisCount: 2,
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          crossAxisSpacing: 12,
          mainAxisSpacing: 12,
          childAspectRatio: 1.5,
          children: [
            _StatCard('أيام الدوام الفعلية', '\${summary.actualWorkDays} يوم'),
            _StatCard('فترة واحدة / فترتان', '\${summary.singleShiftDays} / \${summary.doubleShiftDays}'),
            _StatCard('أيام الاستدعاء', '\${summary.onCallDays} (\${summary.onCallHours} س)'),
            _StatCard('البصمات الناقصة', '\${summary.missingPunchDays} سجل'),
          ],
        ),
        const SizedBox(height: 20),
        FilledButton.icon(
          icon: const Icon(Icons.picture_as_pdf_outlined),
          label: const Text('تصدير التقرير الشهري PDF ومشاركته'),
          onPressed: () => ReportExportService.exportMonthlyPdf(
            year: now.year,
            month: now.month,
            settings: state.settings,
            recordsMap: state.records,
          ),
        ),
        const SizedBox(height: 10),
        OutlinedButton.icon(
          icon: const Icon(Icons.table_chart_outlined),
          label: const Text('تصدير ملف CSV (Excel)'),
          onPressed: () => ReportExportService.exportMonthlyCsv(
            year: now.year,
            month: now.month,
            recordsMap: state.records,
          ),
        ),
      ],
    );
  }
}

class _StatCard extends StatelessWidget {
  final String label;
  final String value;
  const _StatCard(this.label, this.value);

  @override
  Widget build(BuildContext context) {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Text(label, style: const TextStyle(fontSize: 12)),
            const SizedBox(height: 6),
            Text(
              value,
              style: const TextStyle(
                fontFamily: 'Cairo',
                fontSize: 20,
                fontWeight: FontWeight.w800,
              ),
            ),
          ],
        ),
      ),
    );
  }
}
`,
  },
  {
    path: 'lib/presentation/pages/settings_page.dart',
    title: 'شاشة الإعدادات والنسخ الاحتياطي والاستعادة',
    layer: 'presentation',
    language: 'dart',
    code: `import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/services/backup_service.dart';
import '../providers/attendance_controller.dart';

class SettingsPage extends ConsumerWidget {
  const SettingsPage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final state = ref.watch(attendanceControllerProvider);
    final controller = ref.read(attendanceControllerProvider.notifier);

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Text('الإعدادات', style: Theme.of(context).textTheme.headlineMedium),
        const SizedBox(height: 16),
        SwitchListTile(
          title: const Text('الوضع الداكن (كحلي + ذهبي)'),
          value: state.settings.darkMode,
          onChanged: (v) =>
              controller.updateSettings(state.settings.copyWith(darkMode: v)),
        ),
        SwitchListTile(
          title: const Text('تفعيل التنبيهات المحلية اليومية'),
          subtitle: const Text('تعمل في الخلفية بدون إنترنت لمنع نسيان البصمة'),
          value: state.settings.remindersEnabled,
          onChanged: (v) => controller
              .updateSettings(state.settings.copyWith(remindersEnabled: v)),
        ),
        const Divider(height: 32),
        FilledButton.icon(
          icon: const Icon(Icons.upload_file),
          label: const Text('تصدير نسخة احتياطية (JSON)'),
          onPressed: () => BackupService.exportBackup(
            settings: state.settings,
            records: state.records.values.toList(),
          ),
        ),
        const SizedBox(height: 10),
        OutlinedButton.icon(
          icon: const Icon(Icons.download_outlined),
          label: const Text('استعادة نسخة احتياطية من ملف JSON'),
          onPressed: () async {
            final res = await BackupService.importBackup();
            if (res != null) {
              await controller.restoreBackup(res.settings, res.records);
              if (context.mounted) {
                ScaffoldMessenger.of(context).showSnackBar(
                  SnackBar(
                    content: Text('تمت استعادة \${res.records.length} سجل بنجاح.'),
                  ),
                );
              }
            }
          },
        ),
      ],
    );
  }
}
`,
  },
  {
    path: 'lib/presentation/widgets/day_editor_sheet.dart',
    title: 'نافذة تعديل البصمات وتسجيل الاستدعاء والملاحظة',
    layer: 'presentation',
    language: 'dart',
    code: `import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../domain/entities/attendance_record.dart';
import '../providers/attendance_controller.dart';

class DayEditorSheet extends ConsumerStatefulWidget {
  final DateTime date;
  const DayEditorSheet({super.key, required this.date});

  @override
  ConsumerState<DayEditorSheet> createState() => _DayEditorSheetState();
}

class _DayEditorSheetState extends ConsumerState<DayEditorSheet> {
  late ShiftMode _mode;
  late TextEditingController _noteCtrl;
  late TextEditingController _reasonCtrl;
  late TextEditingController _hoursCtrl;
  String? _fIn, _fOut, _sIn, _sOut;
  bool _onCall = false;
  CompensationType _comp = CompensationType.cash;

  @override
  void initState() {
    super.initState();
    final controller = ref.read(attendanceControllerProvider.notifier);
    final state = ref.read(attendanceControllerProvider);
    final rec = state.records[controller.keyFor(widget.date)];
    _mode = rec?.shiftMode ?? state.settings.defaultShiftMode;
    _fIn = rec?.firstIn;
    _fOut = rec?.firstOut;
    _sIn = rec?.secondIn;
    _sOut = rec?.secondOut;
    _onCall = rec?.onCall?.enabled == true;
    _comp = rec?.onCall?.compensation ?? CompensationType.cash;
    _noteCtrl = TextEditingController(text: rec?.note ?? '');
    _reasonCtrl = TextEditingController(text: rec?.onCall?.reason ?? '');
    _hoursCtrl = TextEditingController(
      text: rec?.onCall?.hours.toString() ?? '4',
    );
  }

  Future<void> _pickTime(ValueChanged<String> onSelected) async {
    final t = await showTimePicker(context: context, initialTime: TimeOfDay.now());
    if (t != null) {
      onSelected(
        '\${t.hour.toString().padLeft(2, '0')}:\${t.minute.toString().padLeft(2, '0')}',
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final controller = ref.read(attendanceControllerProvider.notifier);
    final key = controller.keyFor(widget.date);

    return Padding(
      padding: EdgeInsets.fromLTRB(
        16,
        20,
        16,
        MediaQuery.of(context).viewInsets.bottom + 24,
      ),
      child: SingleChildScrollView(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text('تعديل يوم \$key', style: Theme.of(context).textTheme.titleLarge),
            const SizedBox(height: 12),
            SegmentedButton<ShiftMode>(
              segments: const [
                ButtonSegment(value: ShiftMode.single, label: Text('فترة واحدة')),
                ButtonSegment(value: ShiftMode.double, label: Text('فترتان')),
              ],
              selected: {_mode},
              onSelectionChanged: (s) => setState(() => _mode = s.first),
            ),
            const SizedBox(height: 12),
            SwitchListTile(
              title: const Text('استدعاء في يوم إجازة'),
              value: _onCall,
              onChanged: (v) => setState(() => _onCall = v),
            ),
            if (_onCall) ...[
              TextField(
                controller: _reasonCtrl,
                decoration: const InputDecoration(labelText: 'سبب الاستدعاء'),
              ),
              TextField(
                controller: _hoursCtrl,
                keyboardType: TextInputType.number,
                decoration: const InputDecoration(labelText: 'عدد الساعات'),
              ),
              SegmentedButton<CompensationType>(
                segments: const [
                  ButtonSegment(value: CompensationType.cash, label: Text('بدل مالي')),
                  ButtonSegment(value: CompensationType.compDay, label: Text('راحة بديلة')),
                ],
                selected: {_comp},
                onSelectionChanged: (s) => setState(() => _comp = s.first),
              ),
            ],
            const SizedBox(height: 12),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: [
                OutlinedButton(
                  onPressed: () => _pickTime((v) => setState(() => _fIn = v)),
                  child: Text('دخول 1: \${_fIn ?? "--:--"}'),
                ),
                OutlinedButton(
                  onPressed: () => _pickTime((v) => setState(() => _fOut = v)),
                  child: Text('خروج 1: \${_fOut ?? "--:--"}'),
                ),
                if (_mode == ShiftMode.double) ...[
                  OutlinedButton(
                    onPressed: () => _pickTime((v) => setState(() => _sIn = v)),
                    child: Text('دخول 2: \${_sIn ?? "--:--"}'),
                  ),
                  OutlinedButton(
                    onPressed: () => _pickTime((v) => setState(() => _sOut = v)),
                    child: Text('خروج 2: \${_sOut ?? "--:--"}'),
                  ),
                ],
              ],
            ),
            const SizedBox(height: 12),
            TextField(
              controller: _noteCtrl,
              decoration: const InputDecoration(labelText: 'ملاحظة'),
            ),
            const SizedBox(height: 16),
            FilledButton(
              onPressed: () async {
                final rec = AttendanceRecord(
                  date: key,
                  shiftMode: _mode,
                  firstIn: _fIn,
                  firstOut: _fOut,
                  secondIn: _mode == ShiftMode.double ? _sIn : null,
                  secondOut: _mode == ShiftMode.double ? _sOut : null,
                  onCall: _onCall
                      ? OnCallDetails(
                          enabled: true,
                          reason: _reasonCtrl.text.trim(),
                          hours: double.tryParse(_hoursCtrl.text) ?? 0,
                          compensation: _comp,
                        )
                      : null,
                  note: _noteCtrl.text.trim().isEmpty ? null : _noteCtrl.text.trim(),
                  updatedAt: DateTime.now().toIso8601String(),
                );
                await controller.saveRecord(rec);
                if (context.mounted) Navigator.pop(context);
              },
              child: const Text('حفظ السجل'),
            ),
          ],
        ),
      ),
    );
  }
}
`,
  },
];

export const BUILD_APK_COMMANDS = `# 1. إنشاء مشروع Flutter جديد
flutter create basmati --org com.basmati.app
cd basmati

# 2. نسخ ملف pubspec.yaml ومجلد lib/ و AndroidManifest.xml وملفات الخطوط (Cairo / Tajawal)
# 3. تحميل المكتبات
flutter pub get

# 4. بناء ملف APK الجاهز للتثبيت المباشر على أندرويد
flutter build apk --release

# المسار الناتج للملف:
# build/app/outputs/flutter-apk/app-release.apk`;
