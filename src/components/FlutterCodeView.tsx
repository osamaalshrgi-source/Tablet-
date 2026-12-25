import React, { useState } from 'react';
import { Copy, Check, Download, FolderTree, Terminal } from 'lucide-react';
import { BUILD_APK_COMMANDS, FLUTTER_FILES, FLUTTER_TREE_TEXT } from '../data/flutterBundle';
import { triggerFileDownload } from '../utils/storage';

export const FlutterCodeView: React.FC = () => {
  const [selectedPath, setSelectedPath] = useState<string>(FLUTTER_FILES[0].path);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const selectedFile =
    FLUTTER_FILES.find((f) => f.path === selectedPath) ?? FLUTTER_FILES[0];

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2200);
    } catch {
      // Clipboard blocked
    }
  };

  const handleDownloadCurrent = () => {
    const baseName = selectedFile.path.split('/').pop() || 'file.dart';
    triggerFileDownload(selectedFile.code, baseName, 'text/plain;charset=utf-8');
  };

  const handleDownloadAllMarkdown = () => {
    const chunks = [
      '# مشروع بصمتي (Basmati) — كود Flutter الكامل (Clean Architecture)\n',
      '## هيكلة المجلدات\n```text\n' + FLUTTER_TREE_TEXT + '\n```\n',
      '## أوامر البناء والتشغيل (APK)\n```bash\n' + BUILD_APK_COMMANDS + '\n```\n',
      ...FLUTTER_FILES.map(
        (file) => `## ${file.path}\n${file.title}\n\n\`\`\`${file.language}\n${file.code}\n\`\`\`\n`,
      ),
    ];
    triggerFileDownload(
      chunks.join('\n'),
      'basmati-flutter-project.md',
      'text/markdown;charset=utf-8',
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#0D1B2A] dark:text-white">
            حزمة كود Flutter (Clean Architecture)
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
            ملف <span className="font-mono">pubspec.yaml</span>، الصلاحيات، وكود Dart المنظم جاهز للبناء كـ APK.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          <a
            href="/basmati-flutter-project.zip"
            download="basmati-flutter-project.zip"
            className="min-h-[44px] px-5 rounded-xl bg-[#0D1B2A] hover:bg-[#152538] dark:bg-[#C6A75E] dark:hover:bg-[#D6BC7E] text-white dark:text-[#0D1B2A] text-sm font-display font-bold flex items-center gap-2 transition-colors whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            تحميل مشروع Flutter كامل (.zip)
          </a>

          <button
            type="button"
            onClick={handleDownloadAllMarkdown}
            className="min-h-[44px] px-4 rounded-xl border border-slate-300 dark:border-[#2A4361] bg-white dark:bg-[#0D1B2A] hover:bg-slate-50 dark:hover:bg-[#152538] text-[#0D1B2A] dark:text-white text-xs font-semibold flex items-center gap-2 transition-colors whitespace-nowrap"
          >
            تصدير كملف Markdown
          </button>
        </div>
      </div>

      {/* Ready-to-Build Notice */}
      <div className="rounded-2xl border border-[#C6A75E]/40 bg-[#FBF7EC] dark:bg-[#172638] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <h2 className="font-display text-sm font-bold text-[#0D1B2A] dark:text-[#E7CA82]">
            تم تجهيز الحزمة الكاملة (30 ملفاً) جاهزة لبناء APK
          </h2>
          <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
            يتضمّن ملف <span className="font-mono">basmati-flutter-project.zip</span> جميع طبقات Clean Architecture، أيقونة التطبيق، اختبارات Dart، وملف <span className="font-mono">.github/workflows/build_apk.yml</span> لبناء ملف APK تلقائياً عبر GitHub Actions بدون تثبيت Flutter محلياً.
          </p>
        </div>
        <span className="font-mono text-xs font-semibold tabular-nums text-[#7A5E1E] dark:text-[#D6BC7E] whitespace-nowrap shrink-0">
          30 ملف · 280 KB
        </span>
      </div>

      {/* Folder Tree + APK Build Commands */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-2xl bg-white dark:bg-[#0D1B2A] border border-slate-200 dark:border-[#1E324B] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-100 dark:border-[#1E324B] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FolderTree className="w-4 h-4 text-[#C6A75E]" />
              <h2 className="font-display text-sm font-bold text-[#0D1B2A] dark:text-white">
                هيكلة المجلدات (Clean Architecture)
              </h2>
            </div>
            <button
              type="button"
              onClick={() => handleCopy('tree', FLUTTER_TREE_TEXT)}
              className="text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-[#9E7E36] dark:hover:text-[#D6BC7E] flex items-center gap-1"
            >
              {copiedId === 'tree' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedId === 'tree' ? 'تم النسخ' : 'نسخ'}
            </button>
          </div>
          <pre
            dir="ltr"
            className="p-4 text-[11px] sm:text-xs leading-relaxed font-mono text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-[#09131F] overflow-x-auto max-h-[290px]"
          >
            {FLUTTER_TREE_TEXT}
          </pre>
        </section>

        <section className="rounded-2xl bg-white dark:bg-[#0D1B2A] border border-slate-200 dark:border-[#1E324B] overflow-hidden flex flex-col">
          <div className="px-5 py-3.5 border-b border-slate-100 dark:border-[#1E324B] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Terminal className="w-4 h-4 text-[#C6A75E]" />
              <h2 className="font-display text-sm font-bold text-[#0D1B2A] dark:text-white">
                أوامر بناء APK مباشرة
              </h2>
            </div>
            <button
              type="button"
              onClick={() => handleCopy('apk', BUILD_APK_COMMANDS)}
              className="text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-[#9E7E36] dark:hover:text-[#D6BC7E] flex items-center gap-1"
            >
              {copiedId === 'apk' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedId === 'apk' ? 'تم النسخ' : 'نسخ'}
            </button>
          </div>
          <pre
            dir="ltr"
            className="flex-1 p-4 text-[11px] sm:text-xs leading-relaxed font-mono text-slate-100 bg-[#09131F] overflow-x-auto"
          >
            {BUILD_APK_COMMANDS}
          </pre>
        </section>
      </div>

      {/* Interactive File Browser + Code Viewer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-4 rounded-2xl bg-white dark:bg-[#0D1B2A] border border-slate-200 dark:border-[#1E324B] overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 dark:border-[#1E324B] text-xs font-bold text-slate-500 dark:text-slate-400">
            ملفات المشروع ({FLUTTER_FILES.length})
          </div>
          <div className="divide-y divide-slate-100 dark:divide-[#1E324B] max-h-[520px] overflow-y-auto">
            {FLUTTER_FILES.map((file) => {
              const active = file.path === selectedPath;
              return (
                <button
                  key={file.path}
                  type="button"
                  onClick={() => setSelectedPath(file.path)}
                  className={`w-full px-4 py-3 text-right transition-colors ${
                    active
                      ? 'bg-[#FBF5E6] dark:bg-[#1A2B3F] text-[#0D1B2A] dark:text-white'
                      : 'hover:bg-slate-50 dark:hover:bg-[#152538]/60 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <div className="font-mono text-[11px] font-semibold truncate" dir="ltr">
                    {file.path}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                    {file.title}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-8 rounded-2xl bg-[#09131F] border border-[#1E324B] overflow-hidden">
          <div className="px-4 py-3 border-b border-[#1E324B] flex flex-wrap items-center justify-between gap-2 bg-[#0D1B2A]">
            <div className="min-w-0">
              <div className="font-mono text-xs font-semibold text-[#D6BC7E] truncate" dir="ltr">
                {selectedFile.path}
              </div>
              <div className="text-[11px] text-slate-400 truncate">{selectedFile.title}</div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleDownloadCurrent}
                className="min-h-[34px] px-3 rounded-lg border border-[#2A4361] hover:bg-[#152538] text-xs font-medium text-slate-200 flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                تنزيل
              </button>
              <button
                type="button"
                onClick={() => handleCopy(selectedFile.path, selectedFile.code)}
                className="min-h-[34px] px-3 rounded-lg bg-[#C6A75E] hover:bg-[#D6BC7E] text-[#0D1B2A] text-xs font-bold flex items-center gap-1.5"
              >
                {copiedId === selectedFile.path ? (
                  <Check className="w-3.5 h-3.5" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                {copiedId === selectedFile.path ? 'تم النسخ' : 'نسخ الكود'}
              </button>
            </div>
          </div>
          <pre
            dir="ltr"
            className="p-4 text-[11px] sm:text-xs leading-relaxed font-mono text-slate-100 overflow-x-auto max-h-[500px]"
          >
            <code>{selectedFile.code}</code>
          </pre>
        </div>
      </div>
    </div>
  );
};
