import 'dart:convert';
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
    final fileName = 'basmati-backup-${DateTime.now().toIso8601String().substring(0, 10)}.json';
    final file = File('${dir.path}/$fileName');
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
