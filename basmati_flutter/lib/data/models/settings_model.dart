import '../../domain/entities/app_settings.dart';

class SettingsModel extends AppSettings {
  const SettingsModel({
    super.employeeName,
    super.jobTitle,
    super.defaultShiftMode,
    super.morningIn,
    super.morningOut,
    super.eveningIn,
    super.eveningOut,
    super.weeklyOffDays,
    super.darkMode,
    super.remindersEnabled,
  });

  factory SettingsModel.fromEntity(AppSettings entity) => SettingsModel(
        employeeName: entity.employeeName,
        jobTitle: entity.jobTitle,
        defaultShiftMode: entity.defaultShiftMode,
        morningIn: entity.morningIn,
        morningOut: entity.morningOut,
        eveningIn: entity.eveningIn,
        eveningOut: entity.eveningOut,
        weeklyOffDays: entity.weeklyOffDays,
        darkMode: entity.darkMode,
        remindersEnabled: entity.remindersEnabled,
      );

  factory SettingsModel.fromJson(Map<String, dynamic> json) =>
      SettingsModel.fromEntity(AppSettings.fromJson(json));
}
