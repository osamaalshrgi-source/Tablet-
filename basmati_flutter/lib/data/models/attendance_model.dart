import '../../domain/entities/attendance_record.dart';

class AttendanceModel extends AttendanceRecord {
  const AttendanceModel({
    required super.date,
    required super.shiftMode,
    super.firstIn,
    super.firstOut,
    super.secondIn,
    super.secondOut,
    super.isOffDay,
    super.isCompOffDay,
    super.onCall,
    super.note,
    required super.updatedAt,
  });

  factory AttendanceModel.fromEntity(AttendanceRecord entity) => AttendanceModel(
        date: entity.date,
        shiftMode: entity.shiftMode,
        firstIn: entity.firstIn,
        firstOut: entity.firstOut,
        secondIn: entity.secondIn,
        secondOut: entity.secondOut,
        isOffDay: entity.isOffDay,
        isCompOffDay: entity.isCompOffDay,
        onCall: entity.onCall,
        note: entity.note,
        updatedAt: entity.updatedAt,
      );

  factory AttendanceModel.fromJson(Map<String, dynamic> json) =>
      AttendanceModel.fromEntity(AttendanceRecord.fromJson(json));
}
