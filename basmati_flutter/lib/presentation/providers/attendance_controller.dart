import 'package:flutter_riverpod/flutter_riverpod.dart';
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
      '${d.year}-${d.month.toString().padLeft(2, '0')}-${d.day.toString().padLeft(2, '0')}';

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
