import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../domain/entities/attendance_record.dart';
import '../providers/attendance_controller.dart';

class DayEditorSheet extends ConsumerStatefulWidget {
  final DateTime date;
  const DayEditorSheet({super.key, required this.date});

  @override
  ConsumerState<DayEditorSheet> createState() => _DayEditorSheetState();
}

class _DayEditorSheetState extends ConsumerState<DayEditorSheet> {
  late ShiftMode _mode;
  late TextEditingController _noteCtrl;
  late TextEditingController _reasonCtrl;
  late TextEditingController _hoursCtrl;
  String? _fIn, _fOut, _sIn, _sOut;
  bool _onCall = false;
  CompensationType _comp = CompensationType.cash;

  @override
  void initState() {
    super.initState();
    final controller = ref.read(attendanceControllerProvider.notifier);
    final state = ref.read(attendanceControllerProvider);
    final rec = state.records[controller.keyFor(widget.date)];
    _mode = rec?.shiftMode ?? state.settings.defaultShiftMode;
    _fIn = rec?.firstIn;
    _fOut = rec?.firstOut;
    _sIn = rec?.secondIn;
    _sOut = rec?.secondOut;
    _onCall = rec?.onCall?.enabled == true;
    _comp = rec?.onCall?.compensation ?? CompensationType.cash;
    _noteCtrl = TextEditingController(text: rec?.note ?? '');
    _reasonCtrl = TextEditingController(text: rec?.onCall?.reason ?? '');
    _hoursCtrl = TextEditingController(
      text: rec?.onCall?.hours.toString() ?? '4',
    );
  }

  @override
  void dispose() {
    _noteCtrl.dispose();
    _reasonCtrl.dispose();
    _hoursCtrl.dispose();
    super.dispose();
  }

  Future<void> _pickTime(ValueChanged<String> onSelected) async {
    final t = await showTimePicker(context: context, initialTime: TimeOfDay.now());
    if (t != null) {
      onSelected(
        '${t.hour.toString().padLeft(2, '0')}:${t.minute.toString().padLeft(2, '0')}',
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final controller = ref.read(attendanceControllerProvider.notifier);
    final key = controller.keyFor(widget.date);

    return Padding(
      padding: EdgeInsets.fromLTRB(
        16,
        20,
        16,
        MediaQuery.of(context).viewInsets.bottom + 24,
      ),
      child: SingleChildScrollView(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text('تعديل يوم $key', style: Theme.of(context).textTheme.titleLarge),
            const SizedBox(height: 12),
            SegmentedButton<ShiftMode>(
              segments: const [
                ButtonSegment(value: ShiftMode.single, label: Text('فترة واحدة')),
                ButtonSegment(value: ShiftMode.double, label: Text('فترتان')),
              ],
              selected: {_mode},
              onSelectionChanged: (s) => setState(() => _mode = s.first),
            ),
            const SizedBox(height: 12),
            SwitchListTile(
              title: const Text('استدعاء في يوم إجازة'),
              value: _onCall,
              onChanged: (v) => setState(() => _onCall = v),
            ),
            if (_onCall) ...[
              TextField(
                controller: _reasonCtrl,
                decoration: const InputDecoration(labelText: 'سبب الاستدعاء'),
              ),
              TextField(
                controller: _hoursCtrl,
                keyboardType: TextInputType.number,
                decoration: const InputDecoration(labelText: 'عدد الساعات'),
              ),
              SegmentedButton<CompensationType>(
                segments: const [
                  ButtonSegment(value: CompensationType.cash, label: Text('بدل مالي')),
                  ButtonSegment(value: CompensationType.compDay, label: Text('راحة بديلة')),
                ],
                selected: {_comp},
                onSelectionChanged: (s) => setState(() => _comp = s.first),
              ),
            ],
            const SizedBox(height: 12),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: [
                OutlinedButton(
                  onPressed: () => _pickTime((v) => setState(() => _fIn = v)),
                  child: Text('دخول 1: ${_fIn ?? "--:--"}'),
                ),
                OutlinedButton(
                  onPressed: () => _pickTime((v) => setState(() => _fOut = v)),
                  child: Text('خروج 1: ${_fOut ?? "--:--"}'),
                ),
                if (_mode == ShiftMode.double) ...[
                  OutlinedButton(
                    onPressed: () => _pickTime((v) => setState(() => _sIn = v)),
                    child: Text('دخول 2: ${_sIn ?? "--:--"}'),
                  ),
                  OutlinedButton(
                    onPressed: () => _pickTime((v) => setState(() => _sOut = v)),
                    child: Text('خروج 2: ${_sOut ?? "--:--"}'),
                  ),
                ],
              ],
            ),
            const SizedBox(height: 12),
            TextField(
              controller: _noteCtrl,
              decoration: const InputDecoration(labelText: 'ملاحظة'),
            ),
            const SizedBox(height: 16),
            FilledButton(
              onPressed: () async {
                final rec = AttendanceRecord(
                  date: key,
                  shiftMode: _mode,
                  firstIn: _fIn,
                  firstOut: _fOut,
                  secondIn: _mode == ShiftMode.double ? _sIn : null,
                  secondOut: _mode == ShiftMode.double ? _sOut : null,
                  onCall: _onCall
                      ? OnCallDetails(
                          enabled: true,
                          reason: _reasonCtrl.text.trim(),
                          hours: double.tryParse(_hoursCtrl.text) ?? 0,
                          compensation: _comp,
                        )
                      : null,
                  note: _noteCtrl.text.trim().isEmpty ? null : _noteCtrl.text.trim(),
                  updatedAt: DateTime.now().toIso8601String(),
                );
                await controller.saveRecord(rec);
                if (context.mounted) Navigator.pop(context);
              },
              child: const Text('حفظ السجل'),
            ),
          ],
        ),
      ),
    );
  }
}
