import 'package:flutter/material.dart';
import '../constants/app_colors.dart';

class AppTheme {
  AppTheme._();

  static ThemeData light() {
    final base = ThemeData(
      useMaterial3: true,
      brightness: Brightness.light,
      fontFamily: 'Tajawal',
      scaffoldBackgroundColor: AppColors.lightBg,
      colorScheme: const ColorScheme.light(
        primary: AppColors.navy900,
        secondary: AppColors.gold500,
        surface: AppColors.lightCard,
        onPrimary: Colors.white,
        onSecondary: AppColors.navy900,
        onSurface: AppColors.navy900,
      ),
    );

    return base.copyWith(
      appBarTheme: const AppBarTheme(
        backgroundColor: AppColors.lightCard,
        foregroundColor: AppColors.navy900,
        elevation: 0,
        centerTitle: false,
      ),
      cardTheme: CardTheme(
        color: AppColors.lightCard,
        elevation: 0,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(18),
          side: const BorderSide(color: AppColors.lightBorder),
        ),
      ),
      textTheme: base.textTheme.copyWith(
        headlineMedium: base.textTheme.headlineMedium?.copyWith(
          fontFamily: 'Cairo',
          fontWeight: FontWeight.w800,
          color: AppColors.navy900,
        ),
        titleLarge: base.textTheme.titleLarge?.copyWith(
          fontFamily: 'Cairo',
          fontWeight: FontWeight.w700,
          color: AppColors.navy900,
        ),
      ),
    );
  }

  static ThemeData dark() {
    final base = ThemeData(
      useMaterial3: true,
      brightness: Brightness.dark,
      fontFamily: 'Tajawal',
      scaffoldBackgroundColor: AppColors.navy950,
      colorScheme: const ColorScheme.dark(
        primary: AppColors.gold500,
        secondary: AppColors.gold400,
        surface: AppColors.navy900,
        onPrimary: AppColors.navy900,
        onSecondary: AppColors.navy900,
        onSurface: Colors.white,
      ),
    );

    return base.copyWith(
      appBarTheme: const AppBarTheme(
        backgroundColor: AppColors.navy900,
        foregroundColor: Colors.white,
        elevation: 0,
        centerTitle: false,
      ),
      cardTheme: CardTheme(
        color: AppColors.navy900,
        elevation: 0,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(18),
          side: const BorderSide(color: AppColors.navy700),
        ),
      ),
      textTheme: base.textTheme.copyWith(
        headlineMedium: base.textTheme.headlineMedium?.copyWith(
          fontFamily: 'Cairo',
          fontWeight: FontWeight.w800,
          color: Colors.white,
        ),
        titleLarge: base.textTheme.titleLarge?.copyWith(
          fontFamily: 'Cairo',
          fontWeight: FontWeight.w700,
          color: Colors.white,
        ),
      ),
    );
  }
}
