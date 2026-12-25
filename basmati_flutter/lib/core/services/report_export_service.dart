import 'dart:io';
import 'package:csv/csv.dart';
import 'package:flutter/services.dart';
import 'package:path_provider/path_provider.dart';
import 'package:pdf/pdf.dart';
import 'package:pdf/widgets.dart' as pw;
import 'package:share_plus/share_plus.dart';
import '../../domain/entities/app_settings.dart';
import '../../domain/entities/attendance_record.dart';
import '../../domain/usecases/attendance_calculator.dart';

class ReportExportService {
  static Future<void> exportMonthlyPdf({
    required int year,
    required int month,
    required AppSettings settings,
    required Map<String, AttendanceRecord> recordsMap,
  }) async {
    final cairoRegular = pw.Font.ttf(
      await rootBundle.load('assets/fonts/Cairo-Regular.ttf'),
    );
    final cairoBold = pw.Font.ttf(
      await rootBundle.load('assets/fonts/Cairo-Bold.ttf'),
    );

    final summary = AttendanceCalculator.summarizeMonth(
      year,
      month,
      recordsMap,
      settings.weeklyOffDays,
    );

    final doc = pw.Document();
    final daysInMonth = DateTime(year, month + 1, 0).day;

    doc.addPage(
      pw.MultiPage(
        pageFormat: PdfPageFormat.a4,
        textDirection: pw.TextDirection.rtl,
        theme: pw.ThemeData.withFont(base: cairoRegular, bold: cairoBold),
        build: (context) => [
          pw.Container(
            padding: const pw.EdgeInsets.only(bottom: 12),
            decoration: const pw.BoxDecoration(
              border: pw.Border(
                bottom: pw.BorderSide(color: PdfColor.fromInt(0xFF0D1B2A), width: 2),
              ),
            ),
            child: pw.Row(
              mainAxisAlignment: pw.MainAxisAlignment.spaceBetween,
              children: [
                pw.Column(
                  crossAxisAlignment: pw.CrossAxisAlignment.start,
                  children: [
                    pw.Text(
                      'تقرير الحضور الشهري — بصمتي',
                      style: pw.TextStyle(font: cairoBold, fontSize: 18),
                    ),
                    pw.Text('${settings.employeeName} · ${settings.jobTitle}'),
                  ],
                ),
                pw.Text(
                  '$year / ${month.toString().padLeft(2, '0')}',
                  style: pw.TextStyle(
                    font: cairoBold,
                    color: const PdfColor.fromInt(0xFF9E7E36),
                  ),
                ),
              ],
            ),
          ),
          pw.SizedBox(height: 14),
          pw.Text(
            'أيام الدوام الفعلية: ${summary.actualWorkDays} | فترة واحدة: ${summary.singleShiftDays} | فترتان: ${summary.doubleShiftDays} | الاستدعاءات: ${summary.onCallDays} (${summary.onCallHours} س) | البصمات الناقصة: ${summary.missingPunchDays}',
            style: const pw.TextStyle(fontSize: 10),
          ),
          pw.SizedBox(height: 12),
          pw.TableHelper.fromTextArray(
            headers: ['التاريخ', 'الصباحية', 'المسائية', 'استدعاء', 'ملاحظة'],
            headerStyle: pw.TextStyle(
              font: cairoBold,
              fontSize: 9,
              color: PdfColors.white,
            ),
            headerDecoration: const pw.BoxDecoration(
              color: PdfColor.fromInt(0xFF0D1B2A),
            ),
            cellStyle: const pw.TextStyle(fontSize: 8),
            data: List.generate(daysInMonth, (i) {
              final d = i + 1;
              final key =
                  '$year-${month.toString().padLeft(2, '0')}-${d.toString().padLeft(2, '0')}';
              final r = recordsMap[key];
              return [
                key,
                r == null ? '-' : '${r.firstIn ?? '؟'} - ${r.firstOut ?? '؟'}',
                r?.shiftMode == ShiftMode.double
                    ? '${r?.secondIn ?? '؟'} - ${r?.secondOut ?? '؟'}'
                    : '-',
                r?.onCall?.enabled == true ? '${r!.onCall!.hours} س' : '-',
                r?.onCall?.enabled == true ? r!.onCall!.reason : (r?.note ?? ''),
              ];
            }),
          ),
        ],
      ),
    );

    final dir = await getTemporaryDirectory();
    final file = File('${dir.path}/basmati-$year-${month.toString().padLeft(2, '0')}.pdf');
    await file.writeAsBytes(await doc.save());
    await Share.shareXFiles([XFile(file.path)], text: 'تقرير الحضور الشهري PDF');
  }

  static Future<void> exportMonthlyCsv({
    required int year,
    required int month,
    required Map<String, AttendanceRecord> recordsMap,
  }) async {
    final daysInMonth = DateTime(year, month + 1, 0).day;
    final rows = <List<dynamic>>[
      ['التاريخ', 'النظام', 'دخول صباحي', 'خروج صباحي', 'دخول مسائي', 'خروج مسائي', 'استدعاء', 'الساعات', 'التعويض', 'ملاحظة'],
    ];

    for (var d = 1; d <= daysInMonth; d++) {
      final key =
          '$year-${month.toString().padLeft(2, '0')}-${d.toString().padLeft(2, '0')}';
      final r = recordsMap[key];
      rows.add([
        key,
        r == null ? '-' : (r.shiftMode == ShiftMode.double ? 'فترتان' : 'فترة واحدة'),
        r?.firstIn ?? '',
        r?.firstOut ?? '',
        r?.secondIn ?? '',
        r?.secondOut ?? '',
        r?.onCall?.enabled == true ? 'نعم' : 'لا',
        r?.onCall?.enabled == true ? r!.onCall!.hours : '',
        r?.onCall?.enabled == true
            ? (r!.onCall!.compensation == CompensationType.cash ? 'بدل مالي' : 'راحة بديلة')
            : '',
        r?.note ?? '',
      ]);
    }

    final csvString = '\uFEFF${const ListToCsvConverter().convert(rows)}';
    final dir = await getTemporaryDirectory();
    final file = File('${dir.path}/basmati-$year-${month.toString().padLeft(2, '0')}.csv');
    await file.writeAsString(csvString);
    await Share.shareXFiles([XFile(file.path)], text: 'تقرير الحضور الشهري CSV');
  }
}
