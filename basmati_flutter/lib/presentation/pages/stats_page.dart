import 'package:flutter/material.dart';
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
            _StatCard('أيام الدوام الفعلية', '${summary.actualWorkDays} يوم'),
            _StatCard('فترة واحدة / فترتان', '${summary.singleShiftDays} / ${summary.doubleShiftDays}'),
            _StatCard('أيام الاستدعاء', '${summary.onCallDays} (${summary.onCallHours} س)'),
            _StatCard('البصمات الناقصة', '${summary.missingPunchDays} سجل'),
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
