import 'dart:convert';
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
