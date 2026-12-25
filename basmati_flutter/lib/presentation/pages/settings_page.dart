import 'package:flutter/material.dart';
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
                    content: Text('تمت استعادة ${res.records.length} سجل بنجاح.'),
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
