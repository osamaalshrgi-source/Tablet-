import '../../domain/entities/app_settings.dart';
import '../../domain/entities/attendance_record.dart';
import '../../domain/repositories/attendance_repository.dart';
import '../datasources/hive_local_datasource.dart';

class AttendanceRepositoryImpl implements AttendanceRepository {
  AttendanceRepositoryImpl(this._localDataSource);

  final HiveLocalDataSource _localDataSource;

  @override
  Map<String, AttendanceRecord> loadAllRecords() =>
      _localDataSource.loadAllRecords();

  @override
  Future<void> saveRecord(AttendanceRecord record) =>
      _localDataSource.saveRecord(record);

  @override
  Future<void> deleteRecord(String dateKey) =>
      _localDataSource.deleteRecord(dateKey);

  @override
  Future<void> replaceAllRecords(List<AttendanceRecord> records) =>
      _localDataSource.replaceAllRecords(records);

  @override
  AppSettings loadSettings() => _localDataSource.loadSettings();

  @override
  Future<void> saveSettings(AppSettings settings) =>
      _localDataSource.saveSettings(settings);
}
