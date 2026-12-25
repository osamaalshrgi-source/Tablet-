enum ShiftMode { single, double }

enum CompensationType { cash, compDay }

enum DayStatus { single, double, onCall, missing, compOff, off, empty }

class OnCallDetails {
  final bool enabled;
  final String reason;
  final double hours;
  final CompensationType compensation;

  const OnCallDetails({
    required this.enabled,
    required this.reason,
    required this.hours,
    required this.compensation,
  });

  Map<String, dynamic> toJson() => {
        'enabled': enabled,
        'reason': reason,
        'hours': hours,
        'compensation': compensation == CompensationType.compDay ? 'comp_day' : 'cash',
      };

  factory OnCallDetails.fromJson(Map<String, dynamic> json) => OnCallDetails(
        enabled: json['enabled'] == true,
        reason: (json['reason'] ?? '').toString(),
        hours: (json['hours'] as num?)?.toDouble() ?? 0.0,
        compensation: json['compensation'] == 'comp_day'
            ? CompensationType.compDay
            : CompensationType.cash,
      );
}

class AttendanceRecord {
  final String date; // YYYY-MM-DD
  final ShiftMode shiftMode;
  final String? firstIn; // HH:mm
  final String? firstOut;
  final String? secondIn;
  final String? secondOut;
  final bool isOffDay;
  final bool isCompOffDay;
  final OnCallDetails? onCall;
  final String? note;
  final String updatedAt;

  const AttendanceRecord({
    required this.date,
    required this.shiftMode,
    this.firstIn,
    this.firstOut,
    this.secondIn,
    this.secondOut,
    this.isOffDay = false,
    this.isCompOffDay = false,
    this.onCall,
    this.note,
    required this.updatedAt,
  });

  AttendanceRecord copyWith({
    ShiftMode? shiftMode,
    String? firstIn,
    String? firstOut,
    String? secondIn,
    String? secondOut,
    bool? isOffDay,
    bool? isCompOffDay,
    OnCallDetails? onCall,
    String? note,
    String? updatedAt,
  }) {
    return AttendanceRecord(
      date: date,
      shiftMode: shiftMode ?? this.shiftMode,
      firstIn: firstIn ?? this.firstIn,
      firstOut: firstOut ?? this.firstOut,
      secondIn: secondIn ?? this.secondIn,
      secondOut: secondOut ?? this.secondOut,
      isOffDay: isOffDay ?? this.isOffDay,
      isCompOffDay: isCompOffDay ?? this.isCompOffDay,
      onCall: onCall ?? this.onCall,
      note: note ?? this.note,
      updatedAt: updatedAt ?? DateTime.now().toIso8601String(),
    );
  }

  Map<String, dynamic> toJson() => {
        'date': date,
        'shiftMode': shiftMode == ShiftMode.single ? 'single' : 'double',
        'firstIn': firstIn,
        'firstOut': firstOut,
        'secondIn': secondIn,
        'secondOut': secondOut,
        'isOffDay': isOffDay,
        'isCompOffDay': isCompOffDay,
        'onCall': onCall?.toJson(),
        'note': note,
        'updatedAt': updatedAt,
      };

  factory AttendanceRecord.fromJson(Map<String, dynamic> json) => AttendanceRecord(
        date: json['date'].toString(),
        shiftMode: json['shiftMode'] == 'single' ? ShiftMode.single : ShiftMode.double,
        firstIn: json['firstIn']?.toString(),
        firstOut: json['firstOut']?.toString(),
        secondIn: json['secondIn']?.toString(),
        secondOut: json['secondOut']?.toString(),
        isOffDay: json['isOffDay'] == true,
        isCompOffDay: json['isCompOffDay'] == true,
        onCall: json['onCall'] is Map
            ? OnCallDetails.fromJson(Map<String, dynamic>.from(json['onCall']))
            : null,
        note: json['note']?.toString(),
        updatedAt: (json['updatedAt'] ?? DateTime.now().toIso8601String()).toString(),
      );
}
