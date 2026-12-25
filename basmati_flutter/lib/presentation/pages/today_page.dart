import 'dart:async';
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
      '${d.hour.toString().padLeft(2, '0')}:${d.minute.toString().padLeft(2, '0')}';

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
          'مرحباً، ${state.settings.employeeName}',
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
                '${_hhmm(_now)}:${_now.second.toString().padLeft(2, '0')}',
                style: const TextStyle(
                  color: Colors.white,
                  fontSize: 44,
                  fontWeight: FontWeight.w700,
                  fontFeatures: [FontFeature.tabularFigures()],
                ),
              ),
              const SizedBox(height: 6),
              Text(
                'إجمالي الساعات المسجلة اليوم: ${(completedMin ~/ 60)} س ${(completedMin % 60)} د',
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
                  'نظام الدوام: ${(record?.shiftMode ?? state.settings.defaultShiftMode) == ShiftMode.double ? "فترتان" : "فترة واحدة"}',
                  style: const TextStyle(fontWeight: FontWeight.bold),
                ),
                const SizedBox(height: 12),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text('صباحية: ${record?.firstIn ?? "--:--"} - ${record?.firstOut ?? "--:--"}'),
                    if ((record?.shiftMode ?? state.settings.defaultShiftMode) == ShiftMode.double)
                      Text('مسائية: ${record?.secondIn ?? "--:--"} - ${record?.secondOut ?? "--:--"}'),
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
