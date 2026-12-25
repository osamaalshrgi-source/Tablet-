import 'package:flutter/material.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:intl/date_symbol_data_local.dart';
import 'core/services/notification_service.dart';
import 'core/theme/app_theme.dart';
import 'data/datasources/hive_local_datasource.dart';
import 'presentation/pages/main_shell_page.dart';
import 'presentation/providers/attendance_controller.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await initializeDateFormatting('ar');

  final dataSource = HiveLocalDataSource();
  await dataSource.init();

  await NotificationService.instance.init();
  final initialSettings = dataSource.loadSettings();
  await NotificationService.instance.scheduleDailyReminders(initialSettings);

  runApp(
    ProviderScope(
      overrides: [
        hiveDataSourceProvider.overrideWithValue(dataSource),
      ],
      child: const BasmatiApp(),
    ),
  );
}

class BasmatiApp extends ConsumerWidget {
  const BasmatiApp({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final settings = ref.watch(attendanceControllerProvider).settings;

    return MaterialApp(
      title: 'بصمتي',
      debugShowCheckedModeBanner: false,
      locale: const Locale('ar'),
      supportedLocales: const [Locale('ar')],
      localizationsDelegates: const [
        GlobalMaterialLocalizations.delegate,
        GlobalWidgetsLocalizations.delegate,
        GlobalCupertinoLocalizations.delegate,
      ],
      theme: AppTheme.light(),
      darkTheme: AppTheme.dark(),
      themeMode: settings.darkMode ? ThemeMode.dark : ThemeMode.light,
      home: const Directionality(
        textDirection: TextDirection.rtl,
        child: MainShellPage(),
      ),
    );
  }
}
