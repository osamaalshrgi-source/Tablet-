import React, { useEffect, useMemo, useState } from 'react';
import {
  Fingerprint,
  CalendarDays,
  BarChart3,
  Settings,
  Code2,
  Sun,
  Moon,
} from 'lucide-react';
import {
  AppSettings,
  AttendanceRecord,
  CompensationType,
  PunchField,
  ShiftMode,
} from './types/attendance';
import {
  applyPunchToRecord,
  formatDateKey,
  parseDateKey,
} from './utils/attendanceEngine';
import {
  loadStoredRecords,
  loadStoredSettings,
  saveStoredRecords,
  saveStoredSettings,
} from './utils/storage';
import { generateSeedRecords } from './data/seedAttendance';
import { TodayView } from './components/TodayView';
import { CalendarView } from './components/CalendarView';
import { ReportsView } from './components/ReportsView';
import { SettingsView } from './components/SettingsView';
import { FlutterCodeView } from './components/FlutterCodeView';
import { DayEditorModal } from './components/DayEditorModal';
import { PrintableReport } from './components/PrintableReport';

type TabId = 'today' | 'calendar' | 'reports' | 'settings' | 'flutter';

const NAV_ITEMS: Array<{
  id: TabId;
  label: string;
  mobileLabel: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'today', label: 'اليوم', mobileLabel: 'اليوم', icon: Fingerprint },
  { id: 'calendar', label: 'التقويم الشهري', mobileLabel: 'التقويم', icon: CalendarDays },
  { id: 'reports', label: 'الإحصائيات والتقارير', mobileLabel: 'الإحصائيات', icon: BarChart3 },
  { id: 'settings', label: 'الإعدادات', mobileLabel: 'الإعدادات', icon: Settings },
  { id: 'flutter', label: 'كود Flutter', mobileLabel: 'الكود', icon: Code2 },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('today');
  const [records, setRecords] = useState<AttendanceRecord[]>(() => loadStoredRecords());
  const [settings, setSettings] = useState<AppSettings>(() => loadStoredSettings());
  const [editingDateKey, setEditingDateKey] = useState<string | null>(null);

  const todayDate = useMemo(() => new Date(), []);
  const todayKey = formatDateKey(todayDate);

  const [viewPeriod, setViewPeriod] = useState<{ year: number; month: number }>({
    year: todayDate.getFullYear(),
    month: todayDate.getMonth() + 1,
  });

  // Sync Tailwind v4 `.dark` class on <html> and persist settings
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', settings.theme === 'dark' ? '#0D1B2A' : '#FFFFFF');
    }
    saveStoredSettings(settings);
  }, [settings]);

  // Persist records offline
  useEffect(() => {
    saveStoredRecords(records);
  }, [records]);

  const recordMap = useMemo(() => {
    const map = new Map<string, AttendanceRecord>();
    for (const r of records) map.set(r.date, r);
    return map;
  }, [records]);

  const todayRecord = recordMap.get(todayKey);

  const sortedRecentRecords = useMemo(
    () => [...records].sort((a, b) => b.date.localeCompare(a.date)),
    [records],
  );

  const upsertRecord = (updated: AttendanceRecord) => {
    setRecords((prev) => {
      const idx = prev.findIndex((r) => r.date === updated.date);
      if (idx === -1) return [...prev, updated];
      const next = [...prev];
      next[idx] = updated;
      return next;
    });
  };

  const deleteRecord = (dateKey: string) => {
    setRecords((prev) => prev.filter((r) => r.date !== dateKey));
  };

  const handleQuickPunch = (field: PunchField, timeValue: string) => {
    const next = applyPunchToRecord(
      todayRecord,
      todayKey,
      field,
      timeValue,
      settings.defaultShiftMode,
    );
    upsertRecord(next);
  };

  const handleChangeShiftMode = (mode: ShiftMode) => {
    const base: AttendanceRecord = todayRecord
      ? { ...todayRecord, shiftMode: mode, updatedAt: new Date().toISOString() }
      : {
          date: todayKey,
          shiftMode: mode,
          updatedAt: new Date().toISOString(),
        };
    upsertRecord(base);
  };

  const handleSaveOnCall = (
    enabled: boolean,
    reason: string,
    hours: number,
    compensation: CompensationType,
  ) => {
    const base: AttendanceRecord = todayRecord
      ? { ...todayRecord }
      : {
          date: todayKey,
          shiftMode: settings.defaultShiftMode,
          updatedAt: new Date().toISOString(),
        };

    base.onCall = enabled
      ? { enabled: true, reason, hours, compensation }
      : undefined;
    base.updatedAt = new Date().toISOString();
    upsertRecord(base);
  };

  const handleSaveTodayNote = (note: string) => {
    if (!todayRecord && !note) return;
    const base: AttendanceRecord = todayRecord
      ? { ...todayRecord }
      : {
          date: todayKey,
          shiftMode: settings.defaultShiftMode,
          updatedAt: new Date().toISOString(),
        };
    base.note = note || undefined;
    base.updatedAt = new Date().toISOString();
    upsertRecord(base);
  };

  const handleRestoreBackup = (
    nextRecords: AttendanceRecord[],
    nextSettings: AppSettings,
  ) => {
    setRecords(nextRecords);
    setSettings(nextSettings);
  };

  const handleResetDemoData = () => {
    const fresh = generateSeedRecords(new Date());
    setRecords(fresh);
  };

  const toggleTheme = () => {
    setSettings((prev) => ({
      ...prev,
      theme: prev.theme === 'dark' ? 'light' : 'dark',
    }));
  };

  const editingRecord = editingDateKey ? recordMap.get(editingDateKey) : undefined;

  return (
    <div className="min-h-screen bg-[#F4F5F7] text-[#0D1B2A] dark:bg-[#09131F] dark:text-[#F1F5F9] transition-colors">
      {/* Main App Shell (Hidden when printing PDF) */}
      <div className="no-print flex min-h-screen">
        {/* Desktop Right-Side Rail Navigation (RTL Start Side) */}
        <aside
          aria-label="التنقل الرئيسي"
          className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen bg-white dark:bg-[#0D1B2A] border-l border-slate-200 dark:border-[#1E324B] p-5 justify-between"
        >
          <div className="space-y-8">
            {/* Brand Lockup */}
            <div className="flex items-center gap-3 px-1">
              <img
                src="/pwa-192x192.png"
                alt="شعار تطبيق بصمتي"
                className="w-10 h-10 rounded-xl border border-[#C6A75E]/30 object-cover shrink-0"
              />
              <span className="font-display text-xl font-extrabold tracking-tight text-[#0D1B2A] dark:text-white whitespace-nowrap">
                بصمتي
              </span>
            </div>

            {/* Navigation Items */}
            <nav className="space-y-1.5">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-current={active ? 'page' : undefined}
                    onClick={() => setActiveTab(item.id)}
                    className={`w-full min-h-[46px] px-3.5 rounded-xl flex items-center gap-3 text-sm font-semibold transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#0D1B2A] text-white dark:bg-[#C6A75E] dark:text-[#0D1B2A]'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#152538] hover:text-[#0D1B2A] dark:hover:text-white'
                    }`}
                  >
                    <Icon className="w-[18px] h-[18px] shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Bottom Theme Toggle & Local Summary */}
          <div className="pt-4 border-t border-slate-100 dark:border-[#1E324B] space-y-3">
            <button
              type="button"
              onClick={toggleTheme}
              className="w-full min-h-[42px] px-3.5 rounded-xl border border-slate-200 dark:border-[#1E324B] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#152538] flex items-center justify-between transition-colors"
            >
              <span>{settings.theme === 'dark' ? 'الوضع النهاري' : 'الوضع الداكن'}</span>
              {settings.theme === 'dark' ? (
                <Sun className="w-4 h-4 text-[#C6A75E]" />
              ) : (
                <Moon className="w-4 h-4 text-[#0D1B2A]" />
              )}
            </button>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 px-1 tabular-nums">
              {records.length} سجل محفوظ محلياً بدون إنترنت
            </p>
          </div>
        </aside>

        {/* Content Column */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Mobile Compact Top Bar (<= 56px) */}
          <header className="lg:hidden sticky top-0 z-30 h-14 px-4 bg-white/95 dark:bg-[#0D1B2A]/95 backdrop-blur-md border-b border-slate-200 dark:border-[#1E324B] flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5 min-w-0">
              <img
                src="/pwa-192x192.png"
                alt="شعار بصمتي"
                className="w-8 h-8 rounded-lg object-cover shrink-0"
              />
              <span className="font-display text-lg font-extrabold text-[#0D1B2A] dark:text-white whitespace-nowrap truncate">
                بصمتي
              </span>
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={settings.theme === 'dark' ? 'التبديل للوضع النهاري' : 'التبديل للوضع الداكن'}
              className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-[#0D1B2A] dark:text-[#D6BC7E] hover:bg-slate-100 dark:hover:bg-[#152538] transition-colors shrink-0"
            >
              {settings.theme === 'dark' ? (
                <Sun className="w-5 h-5" />
              ) : (
                <Moon className="w-5 h-5" />
              )}
            </button>
          </header>

          {/* Scrollable Main View */}
          <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-24 lg:pb-10">
            {activeTab === 'today' && (
              <TodayView
                todayKey={todayKey}
                record={todayRecord}
                recentRecords={sortedRecentRecords}
                settings={settings}
                onQuickPunch={handleQuickPunch}
                onChangeShiftMode={handleChangeShiftMode}
                onSaveOnCall={handleSaveOnCall}
                onSaveNote={handleSaveTodayNote}
                onEditDate={(key) => setEditingDateKey(key)}
                onNavigateCalendar={() => {
                  const dt = parseDateKey(todayKey);
                  setViewPeriod({ year: dt.getFullYear(), month: dt.getMonth() + 1 });
                  setActiveTab('calendar');
                }}
              />
            )}

            {activeTab === 'calendar' && (
              <CalendarView
                year={viewPeriod.year}
                month={viewPeriod.month}
                todayKey={todayKey}
                records={records}
                settings={settings}
                onChangeMonth={(year, month) => setViewPeriod({ year, month })}
                onSelectDate={(key) => setEditingDateKey(key)}
              />
            )}

            {activeTab === 'reports' && (
              <ReportsView
                year={viewPeriod.year}
                month={viewPeriod.month}
                records={records}
                settings={settings}
                onChangeMonth={(year, month) => setViewPeriod({ year, month })}
                onEditDate={(key) => setEditingDateKey(key)}
              />
            )}

            {activeTab === 'settings' && (
              <SettingsView
                settings={settings}
                records={records}
                onUpdateSettings={setSettings}
                onRestoreBackup={handleRestoreBackup}
                onResetDemoData={handleResetDemoData}
              />
            )}

            {activeTab === 'flutter' && <FlutterCodeView />}
          </main>

          {/* Mobile Fixed Bottom Navigation Bar (64px) */}
          <nav
            aria-label="التنقل السفلي"
            className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-[#0D1B2A]/95 backdrop-blur-md border-t border-slate-200 dark:border-[#1E324B] pb-safe"
          >
            <div className="grid grid-cols-5 h-16 items-center">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-current={active ? 'page' : undefined}
                    onClick={() => setActiveTab(item.id)}
                    className={`h-full flex flex-col items-center justify-center gap-1 transition-colors ${
                      active
                        ? 'text-[#9E7E36] dark:text-[#D6BC7E]'
                        : 'text-slate-500 dark:text-slate-400 hover:text-[#0D1B2A] dark:hover:text-white'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    <span className="text-[10px] font-semibold whitespace-nowrap">
                      {item.mobileLabel}
                    </span>
                  </button>
                );
              })}
            </div>
          </nav>
        </div>
      </div>

      {/* Global Day Editor Sheet / Modal */}
      <DayEditorModal
        dateKey={editingDateKey}
        record={editingRecord}
        defaultShiftMode={settings.defaultShiftMode}
        weeklyOffDays={settings.weeklyOffDays}
        onClose={() => setEditingDateKey(null)}
        onSave={upsertRecord}
        onDelete={deleteRecord}
      />

      {/* Native Arabic RTL A4 Print-to-PDF Report */}
      <PrintableReport
        year={viewPeriod.year}
        month={viewPeriod.month}
        records={records}
        settings={settings}
      />
    </div>
  );
}
