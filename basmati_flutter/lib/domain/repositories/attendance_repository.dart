import '../entities/app_settings.dart';
import '../entities/attendance_record.dart';

abstract class AttendanceRepository {
  Map<String, AttendanceRecord> loadAllRecords();
  Future<void> saveRecord(AttendanceRecord record);
  Future<void> deleteRecord(String dateKey);
  Future<void> replaceAllRecords(List<AttendanceRecord> records);
  AppSettings loadSettings();
  Future<void> saveSettings(AppSettings settings);
}
