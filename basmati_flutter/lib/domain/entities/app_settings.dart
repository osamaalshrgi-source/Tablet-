import 'attendance_record.dart';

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
