import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:table_calendar/table_calendar.dart';
import '../../core/constants/app_colors.dart';
import '../../domain/entities/attendance_record.dart';
import '../../domain/usecases/attendance_calculator.dart';
import '../providers/attendance_controller.dart';
import '../widgets/day_editor_sheet.dart';

class CalendarPage extends ConsumerStatefulWidget {
  const CalendarPage({super.key});

  @override
  ConsumerState<CalendarPage> createState() => _CalendarPageState();
}

class _CalendarPageState extends ConsumerState<CalendarPage> {
  DateTime _focusedDay = DateTime.now();

  Color _statusColor(DayStatus status) => switch (status) {
        DayStatus.single => AppColors.singleShift,
        DayStatus.double => AppColors.navy700,
        DayStatus.onCall => AppColors.gold500,
        DayStatus.missing => AppColors.missingPunch,
        DayStatus.compOff => AppColors.compOff,
        DayStatus.off => AppColors.offDay,
        DayStatus.empty => Colors.transparent,
      };

  @override
  Widget build(BuildContext context) {
    final state = ref.watch(attendanceControllerProvider);

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Text('التقويم الشهري', style: Theme.of(context).textTheme.headlineMedium),
        const SizedBox(height: 16),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(12),
            child: TableCalendar(
              locale: 'ar',
              firstDay: DateTime(2020, 1, 1),
              lastDay: DateTime(2035, 12, 31),
              focusedDay: _focusedDay,
              startingDayOfWeek: StartingDayOfWeek.saturday,
              headerStyle: const HeaderStyle(
                formatButtonVisible: false,
                titleCentered: true,
              ),
              onPageChanged: (day) => setState(() => _focusedDay = day),
              onDaySelected: (selected, focused) {
                setState(() => _focusedDay = focused);
                showModalBottomSheet(
                  context: context,
                  isScrollControlled: true,
                  builder: (_) => DayEditorSheet(date: selected),
                );
              },
              calendarBuilders: CalendarBuilders(
                defaultBuilder: (context, day, focused) {
                  final key =
                      '${day.year}-${day.month.toString().padLeft(2, '0')}-${day.day.toString().padLeft(2, '0')}';
                  final status = AttendanceCalculator.classify(
                    day,
                    state.records[key],
                    state.settings.weeklyOffDays,
                  );
                  final tint = _statusColor(status);
                  return Container(
                    margin: const EdgeInsets.all(3),
                    decoration: BoxDecoration(
                      color: tint == Colors.transparent
                          ? null
                          : tint.withOpacity(0.18),
                      borderRadius: BorderRadius.circular(10),
                      border: status == DayStatus.onCall
                          ? Border.all(color: AppColors.gold500)
                          : null,
                    ),
                    alignment: Alignment.center,
                    child: Text('${day.day}'),
                  );
                },
              ),
            ),
          ),
        ),
      ],
    );
  }
}
