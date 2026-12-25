import React, { useRef, useState } from 'react';
import {
  Sun,
  Moon,
  Bell,
  Download,
  Upload,
  RotateCcw,
  Smartphone,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { AppSettings, AttendanceRecord } from '../types/attendance';
import {
  ARABIC_WEEKDAYS_FULL,
  createBackupPayload,
  validateBackupPayload,
} from '../utils/attendanceEngine';
import {
  requestLocalNotificationPermission,
  showLocalNotification,
  triggerFileDownload,
} from '../utils/storage';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface SettingsViewProps {
  settings: AppSettings;
  records: AttendanceRecord[];
  onUpdateSettings: (next: AppSettings) => void;
  onRestoreBackup: (records: AttendanceRecord[], settings: AppSettings) => void;
  onResetDemoData: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  records,
  onUpdateSettings,
  onRestoreBackup,
  onResetDemoData,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  const flash = (type: 'ok' | 'err', text: string) => {
    setStatusMsg({ type, text });
    setTimeout(() => setStatusMsg((prev) => (prev?.text === text ? null : prev)), 4000);
  };

  const toggleOffDay = (dayIndex: number) => {
    const exists = settings.weeklyOffDays.includes(dayIndex);
    const nextDays = exists
      ? settings.weeklyOffDays.filter((d) => d !== dayIndex)
      : [...settings.weeklyOffDays, dayIndex];
    onUpdateSettings({ ...settings, weeklyOffDays: nextDays });
  };

  const handleToggleReminders = async () => {
    const nextEnabled = !settings.reminders.enabled;
    if (nextEnabled) {
      const permission = await requestLocalNotificationPermission();
      if (permission === 'denied') {
        flash('err', 'تم رفض إذن الإشعارات في المتصفح. يرجى تفعيله من إعدادات الموقع.');
      } else if (permission === 'granted') {
        flash('ok', 'تم تفعيل التنبيهات المحلية بنجاح.');
      }
    }
    onUpdateSettings({
      ...settings,
      reminders: { ...settings.reminders, enabled: nextEnabled },
    });
  };

  const handleTestNotification = async () => {
    const perm = await requestLocalNotificationPermission();
    if (perm === 'granted') {
      showLocalNotification('تذكير بصمتي', 'حان موعد تسجيل بصمة الدوام — لا تنسَ التوثيق!');
      flash('ok', 'تم إرسال إشعار تجريبي محلي.');
    } else if (perm === 'unsupported') {
      flash('err', 'المتصفح الحالي لا يدعم واجهة الإشعارات المحلية.');
    } else {
      flash('err', 'يرجى السماح بالإشعارات أولاً لتجربة التنبيه.');
    }
  };

  const handleExportBackup = () => {
    const payload = createBackupPayload(records, settings);
    const json = JSON.stringify(payload, null, 2);
    const dateStamp = new Date().toISOString().slice(0, 10);
    triggerFileDownload(json, `basmati-backup-${dateStamp}.json`, 'application/json');
    flash('ok', `تم تصدير النسخة الاحتياطية (${records.length} سجل).`);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const res = validateBackupPayload(parsed);
        if (!res.valid || !res.payload) {
          flash('err', res.error || 'ملف النسخة الاحتياطية غير صالح.');
          return;
        }
        onRestoreBackup(res.payload.records, res.payload.settings);
        flash('ok', `تمت استعادة ${res.payload.records.length} سجل بنجاح.`);
      } catch {
        flash('err', 'تعذرت قراءة ملف JSON. تأكد من سلامة الملف.');
      } finally {
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-[#0D1B2A] dark:text-white">
          الإعدادات والنسخ الاحتياطي
        </h1>
        <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
          جميع البيانات محفوظة محلياً على جهازك وتعمل بدون إنترنت بالكامل.
        </p>
      </div>

      {statusMsg && (
        <div
          role="status"
          className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium ${
            statusMsg.type === 'ok'
              ? 'border-[#C6A75E]/50 bg-[#FBF7EC] dark:bg-[#172638] text-[#6B5117] dark:text-[#E7CA82]'
              : 'border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 text-red-800 dark:text-red-200'
          }`}
        >
          {statusMsg.type === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 shrink-0" />
          )}
          <span>{statusMsg.text}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Appearance & Employee Profile */}
        <section className="rounded-2xl bg-white dark:bg-[#0D1B2A] border border-slate-200 dark:border-[#1E324B] p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-[#1E324B]">
            <div>
              <h2 className="font-display text-base font-bold text-[#0D1B2A] dark:text-white">
                المظهر العام
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                كحلي داكن #0D1B2A مع لمسات ذهبية #C6A75E
              </p>
            </div>
            <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-[#09131F] border border-slate-200 dark:border-[#1E324B]">
              <button
                type="button"
                onClick={() => onUpdateSettings({ ...settings, theme: 'light' })}
                className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                  settings.theme === 'light'
                    ? 'bg-white text-[#0D1B2A] shadow-xs'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Sun className="w-3.5 h-3.5" />
                نهاري
              </button>
              <button
                type="button"
                onClick={() => onUpdateSettings({ ...settings, theme: 'dark' })}
                className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                  settings.theme === 'dark'
                    ? 'bg-[#C6A75E] text-[#0D1B2A] shadow-xs'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Moon className="w-3.5 h-3.5" />
                داكن
              </button>
            </div>
          </div>

          <div className="space-y-3.5">
            <h3 className="font-display text-sm font-bold text-[#0D1B2A] dark:text-white">
              بيانات التقرير الشخصي
            </h3>
            <div>
              <label htmlFor="set-name" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                الاسم الكامل
              </label>
              <input
                id="set-name"
                type="text"
                value={settings.employeeName}
                onChange={(e) => onUpdateSettings({ ...settings, employeeName: e.target.value })}
                className="w-full min-h-[42px] rounded-xl border border-slate-300 dark:border-[#2A4361] bg-slate-50 dark:bg-[#152538] px-3 text-sm text-[#0D1B2A] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#C6A75E]"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="set-job" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  المسمى الوظيفي
                </label>
                <input
                  id="set-job"
                  type="text"
                  value={settings.jobTitle}
                  onChange={(e) => onUpdateSettings({ ...settings, jobTitle: e.target.value })}
                  className="w-full min-h-[42px] rounded-xl border border-slate-300 dark:border-[#2A4361] bg-slate-50 dark:bg-[#152538] px-3 text-sm text-[#0D1B2A] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#C6A75E]"
                />
              </div>
              <div>
                <label htmlFor="set-dept" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  القسم / الإدارة
                </label>
                <input
                  id="set-dept"
                  type="text"
                  value={settings.department}
                  onChange={(e) => onUpdateSettings({ ...settings, department: e.target.value })}
                  className="w-full min-h-[42px] rounded-xl border border-slate-300 dark:border-[#2A4361] bg-slate-50 dark:bg-[#152538] px-3 text-sm text-[#0D1B2A] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#C6A75E]"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Weekly Off Days & Default Shift Hours */}
        <section className="rounded-2xl bg-white dark:bg-[#0D1B2A] border border-slate-200 dark:border-[#1E324B] p-5 sm:p-6 space-y-5">
          <div>
            <h2 className="font-display text-base font-bold text-[#0D1B2A] dark:text-white">
              أيام الإجازة الأسبوعية
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              تُميَّز تلقائياً في التقويم وتُحتسب كأيام راحة أسبوعية.
            </p>
            <div className="flex flex-wrap gap-2 mt-3">
              {ARABIC_WEEKDAYS_FULL.map((label, idx) => {
                const active = settings.weeklyOffDays.includes(idx);
                return (
                  <button
                    key={label}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleOffDay(idx)}
                    className={`min-h-[38px] px-3 rounded-xl border text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-[#0D1B2A] border-[#0D1B2A] text-white dark:bg-[#C6A75E] dark:border-[#C6A75E] dark:text-[#0D1B2A]'
                        : 'border-slate-200 dark:border-[#1E324B] text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#152538]'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-[#1E324B] space-y-3">
            <h2 className="font-display text-base font-bold text-[#0D1B2A] dark:text-white">
              أوقات الدوام الافتراضية
            </h2>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="def-m-in" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  دخول صباحي
                </label>
                <input
                  id="def-m-in"
                  type="time"
                  value={settings.defaultMorningIn}
                  onChange={(e) =>
                    onUpdateSettings({ ...settings, defaultMorningIn: e.target.value })
                  }
                  className="w-full min-h-[42px] rounded-xl border border-slate-300 dark:border-[#2A4361] bg-slate-50 dark:bg-[#152538] px-3 text-sm font-mono tabular-nums text-[#0D1B2A] dark:text-white"
                />
              </div>
              <div>
                <label htmlFor="def-m-out" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  خروج صباحي
                </label>
                <input
                  id="def-m-out"
                  type="time"
                  value={settings.defaultMorningOut}
                  onChange={(e) =>
                    onUpdateSettings({ ...settings, defaultMorningOut: e.target.value })
                  }
                  className="w-full min-h-[42px] rounded-xl border border-slate-300 dark:border-[#2A4361] bg-slate-50 dark:bg-[#152538] px-3 text-sm font-mono tabular-nums text-[#0D1B2A] dark:text-white"
                />
              </div>
              <div>
                <label htmlFor="def-e-in" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  دخول مسائي
                </label>
                <input
                  id="def-e-in"
                  type="time"
                  value={settings.defaultEveningIn}
                  onChange={(e) =>
                    onUpdateSettings({ ...settings, defaultEveningIn: e.target.value })
                  }
                  className="w-full min-h-[42px] rounded-xl border border-slate-300 dark:border-[#2A4361] bg-slate-50 dark:bg-[#152538] px-3 text-sm font-mono tabular-nums text-[#0D1B2A] dark:text-white"
                />
              </div>
              <div>
                <label htmlFor="def-e-out" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  خروج مسائي
                </label>
                <input
                  id="def-e-out"
                  type="time"
                  value={settings.defaultEveningOut}
                  onChange={(e) =>
                    onUpdateSettings({ ...settings, defaultEveningOut: e.target.value })
                  }
                  className="w-full min-h-[42px] rounded-xl border border-slate-300 dark:border-[#2A4361] bg-slate-50 dark:bg-[#152538] px-3 text-sm font-mono tabular-nums text-[#0D1B2A] dark:text-white"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Local Notifications */}
        <section className="rounded-2xl bg-white dark:bg-[#0D1B2A] border border-slate-200 dark:border-[#1E324B] p-5 sm:p-6 space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-[#C6A75E]" />
                <h2 className="font-display text-base font-bold text-[#0D1B2A] dark:text-white">
                  التنبيهات المحلية لمنع نسيان البصمة
                </h2>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                إشعارات محلية على جهازك — في نسخة Flutter تعمل عبر <span className="font-mono">flutter_local_notifications</span> حتى عند إغلاق التطبيق.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.reminders.enabled}
              aria-label="تفعيل التنبيهات المحلية"
              onClick={handleToggleReminders}
              className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                settings.reminders.enabled ? 'bg-[#C6A75E]' : 'bg-slate-300 dark:bg-[#1E324B]'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                  settings.reminders.enabled ? '-translate-x-6' : '-translate-x-1'
                }`}
              />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2">
            <div>
              <label htmlFor="rem-m-in" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                تذكير الدخول الصباحي
              </label>
              <input
                id="rem-m-in"
                type="time"
                disabled={!settings.reminders.enabled}
                value={settings.reminders.morningIn}
                onChange={(e) =>
                  onUpdateSettings({
                    ...settings,
                    reminders: { ...settings.reminders, morningIn: e.target.value },
                  })
                }
                className="w-full min-h-[42px] rounded-xl border border-slate-300 dark:border-[#2A4361] bg-slate-50 dark:bg-[#152538] px-3 text-sm font-mono tabular-nums text-[#0D1B2A] dark:text-white disabled:opacity-50"
              />
            </div>
            <div>
              <label htmlFor="rem-e-out" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                تذكير الانصراف المسائي
              </label>
              <input
                id="rem-e-out"
                type="time"
                disabled={!settings.reminders.enabled}
                value={settings.reminders.eveningOut}
                onChange={(e) =>
                  onUpdateSettings({
                    ...settings,
                    reminders: { ...settings.reminders, eveningOut: e.target.value },
                  })
                }
                className="w-full min-h-[42px] rounded-xl border border-slate-300 dark:border-[#2A4361] bg-slate-50 dark:bg-[#152538] px-3 text-sm font-mono tabular-nums text-[#0D1B2A] dark:text-white disabled:opacity-50"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={handleTestNotification}
            className="min-h-[42px] px-4 rounded-xl border border-slate-300 dark:border-[#2A4361] hover:bg-slate-50 dark:hover:bg-[#152538] text-xs font-semibold text-[#0D1B2A] dark:text-white transition-colors"
          >
            إرسال إشعار تجريبي الآن
          </button>
        </section>

        {/* Backup & Restore + PWA Install */}
        <section className="rounded-2xl bg-white dark:bg-[#0D1B2A] border border-slate-200 dark:border-[#1E324B] p-5 sm:p-6 space-y-5">
          <div>
            <h2 className="font-display text-base font-bold text-[#0D1B2A] dark:text-white">
              النسخ الاحتياطي والاستعادة (JSON)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
              عدد السجلات المحفوظة محلياً الآن: {records.length} يوم
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4">
              <button
                type="button"
                onClick={handleExportBackup}
                className="min-h-[46px] px-4 rounded-xl bg-[#0D1B2A] hover:bg-[#152538] dark:bg-[#C6A75E] dark:hover:bg-[#D6BC7E] text-white dark:text-[#0D1B2A] text-sm font-display font-bold flex items-center justify-center gap-2 transition-colors"
              >
                <Download className="w-4 h-4" />
                تصدير نسخة احتياطية
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="min-h-[46px] px-4 rounded-xl border border-slate-300 dark:border-[#2A4361] hover:bg-slate-50 dark:hover:bg-[#152538] text-[#0D1B2A] dark:text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                <Upload className="w-4 h-4 text-[#C6A75E]" />
                استعادة من ملف JSON
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                className="hidden"
                onChange={handleImportFile}
              />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-[#1E324B] flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={onResetDemoData}
              className="min-h-[40px] px-3 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-red-700 dark:hover:text-red-400 flex items-center gap-1.5 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              إعادة تحميل البيانات التجريبية
            </button>

            {!isInstalled && (isInstallable || isIOS) && (
              <button
                type="button"
                onClick={() => {
                  if (isInstallable) void install();
                  else setShowIOSGuide(true);
                }}
                className="min-h-[40px] px-3.5 rounded-xl border border-[#C6A75E]/50 text-[#8B6D26] dark:text-[#D6BC7E] text-xs font-semibold flex items-center gap-1.5 hover:bg-[#C6A75E]/10 transition-colors"
              >
                <Smartphone className="w-3.5 h-3.5" />
                تثبيت كتطبيق على الهاتف
              </button>
            )}
          </div>
        </section>
      </div>

      {/* iOS Install Guide Modal */}
      {showIOSGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#09131F]/65 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#0D1B2A] border border-slate-200 dark:border-[#1E324B] p-6 space-y-4">
            <h3 className="font-display text-lg font-bold text-[#0D1B2A] dark:text-white">
              تثبيت «بصمتي» على iPhone
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              1. اضغط على زر <strong>المشاركة</strong> في شريط Safari بالأسفل.
              <br />
              2. اختر <strong>إضافة إلى الشاشة الرئيسية</strong>.
            </p>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="w-full min-h-[44px] rounded-xl bg-[#0D1B2A] dark:bg-[#C6A75E] text-white dark:text-[#0D1B2A] text-sm font-bold"
            >
              حسناً
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
