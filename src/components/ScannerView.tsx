import jsQR from 'jsqr';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ImageUp,
  KeyRound,
  QrCode,
  RefreshCw,
  ScanLine,
  ShieldCheck,
  Smartphone,
  Wifi,
  WifiOff,
  Zap,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppView, DeviceIdentity, Voucher } from '../types/voucher';
import {
  checkManualRateLimit,
  formatRemainingTimeAr,
  RateLimitState,
  recordManualFailure,
} from '../utils/voucherEngine';
import { QrCodeSvg } from './QrCodeSvg';

type ConnectionPhase = 'disconnected' | 'verifying' | 'connected' | 'error';

interface ScannerViewProps {
  vouchers: Voucher[];
  activeVoucher: Voucher | null;
  deviceIdentity: DeviceIdentity;
  onAttemptActivate: (codeOrPayload: string) => Promise<{
    ok: boolean;
    message: string;
    voucher?: Voucher;
  }>;
  onDisconnect: () => void | Promise<void>;
  onNavigate: (view: AppView) => void;
}

const DEMO_SCENARIOS = [
  {
    id: 'valid',
    label: 'كرت صالح (MN-4921)',
    payload: 'MASHANET://V1?code=MN-4921&pkg=pkg-evening&city=صنعاء&sig=49E1',
  },
  {
    id: 'used',
    label: 'كرت مستخدم (MN-1088)',
    payload: 'MASHANET://V1?code=MN-1088&pkg=pkg-daily&city=صنعاء&sig=10D8',
  },
  {
    id: 'expired',
    label: 'كرت منتهي (MN-2044)',
    payload: 'MASHANET://V1?code=MN-2044&pkg=pkg-evening&city=تعز&sig=20E4',
  },
];

export function ScannerView({
  vouchers,
  activeVoucher,
  deviceIdentity,
  onAttemptActivate,
  onDisconnect,
  onNavigate,
}: ScannerViewProps) {
  const [phase, setPhase] = useState<ConnectionPhase>(
    activeVoucher ? 'connected' : 'disconnected'
  );
  const [feedbackMessage, setFeedbackMessage] = useState<string>('');
  const [selectedDemoId, setSelectedDemoId] = useState<string>('valid');
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraNote, setCameraNote] = useState<string>('');
  const [fallbackOpen, setFallbackOpen] = useState(false);
  const [backupCode, setBackupCode] = useState('');
  const [rateLimit, setRateLimit] = useState<RateLimitState>({
    failedAttempts: 0,
    lockedUntilMs: 0,
  });

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanIntervalRef = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const stopCamera = useCallback(() => {
    if (scanIntervalRef.current !== null) {
      window.clearInterval(scanIntervalRef.current);
      scanIntervalRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  }, []);

  useEffect(() => {
    if (activeVoucher && phase !== 'verifying') {
      setPhase('connected');
    } else if (!activeVoucher && phase === 'connected') {
      setPhase('disconnected');
    }
  }, [activeVoucher, phase]);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  const runVerification = useCallback(
    (payload: string, isManual: boolean = false) => {
      if (isManual) {
        const check = checkManualRateLimit(rateLimit);
        if (!check.allowed) {
          setPhase('error');
          setFeedbackMessage(
            `تم تجاوز عدد المحاولات اليدوية المسموح به. يرجى الانتظار ${check.remainingSeconds} ثانية أو استخدام المسح الضوئي.`
          );
          return;
        }
      }

      setPhase('verifying');
      setFeedbackMessage('جاري التحقق من الكرت وربطه بعنوان هذا الجهاز...');
      setCameraNote('');

      window.setTimeout(async () => {
        const res = await onAttemptActivate(payload);
        if (res.ok) {
          stopCamera();
          setPhase('connected');
          setFeedbackMessage(res.message);
          setBackupCode('');
          setRateLimit({ failedAttempts: 0, lockedUntilMs: 0 });
        } else {
          setPhase('error');
          setFeedbackMessage(res.message);
          if (isManual) {
            setRateLimit((prev) => recordManualFailure(prev));
          }
        }
      }, 260);
    },
    [onAttemptActivate, rateLimit, stopCamera]
  );

  const decodeFrame = useCallback(async () => {
    const video = videoRef.current;
    if (!video || video.readyState < 2 || !streamRef.current) return;

    // 1. Try native BarcodeDetector if supported
    const WindowWithBarcode = window as unknown as {
      BarcodeDetector?: new (opts: { formats: string[] }) => {
        detect: (src: HTMLVideoElement) => Promise<Array<{ rawValue: string }>>;
      };
    };

    if (WindowWithBarcode.BarcodeDetector) {
      try {
        const detector = new WindowWithBarcode.BarcodeDetector({ formats: ['qr_code'] });
        const barcodes = await detector.detect(video);
        if (barcodes.length > 0 && barcodes[0].rawValue) {
          stopCamera();
          runVerification(barcodes[0].rawValue, false);
          return;
        }
      } catch {
        // Fall through to jsQR
      }
    }

    // 2. Universal jsQR fallback on canvas (works in Chromium, Firefox, Safari)
    const width = video.videoWidth;
    const height = video.videoHeight;
    if (!width || !height) return;

    if (!canvasRef.current) {
      canvasRef.current = document.createElement('canvas');
    }
    const canvas = canvasRef.current;
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, width, height);
    const imageData = ctx.getImageData(0, 0, width, height);
    const code = jsQR(imageData.data, width, height, { inversionAttempts: 'dontInvert' });
    if (code && code.data) {
      stopCamera();
      runVerification(code.data, false);
    }
  }, [runVerification, stopCamera]);

  const handleStartLiveCamera = async () => {
    setCameraNote('');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraNote(
        'الكاميرا الحية غير مدعومة في هذا المتصفح. يمكنك رفع صورة كود QR من جهازك أو استخدام "محاكاة مسح كرت تجريبي".'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      setCameraActive(true);

      window.setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      }, 40);

      if (scanIntervalRef.current !== null) {
        window.clearInterval(scanIntervalRef.current);
      }
      scanIntervalRef.current = window.setInterval(() => {
        void decodeFrame();
      }, 280);
    } catch {
      setCameraNote(
        'تعذّر الوصول إلى الكاميرا (صلاحية مرفوضة أو لا توجد كاميرا متصلة). يمكنك مسح صورة كرت محفوظة أو تجربة المحاكاة الفورية.'
      );
      stopCamera();
    }
  };

  const handleQrImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, img.width, img.height);
        const decoded = jsQR(imageData.data, img.width, img.height);
        if (decoded && decoded.data) {
          runVerification(decoded.data, false);
        } else {
          setPhase('error');
          setFeedbackMessage('لم يتم العثور على رمز QR واضح داخل الصورة المختارة. يرجى اختيار صورة أوضح.');
        }
      };
      if (typeof reader.result === 'string') {
        img.src = reader.result;
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSimulateScan = () => {
    const scenario =
      DEMO_SCENARIOS.find((s) => s.id === selectedDemoId) ?? DEMO_SCENARIOS[0];

    if (scenario.id === 'valid') {
      const target4921 = vouchers.find((v) => v.shortCode === 'MN-4921');
      if (target4921 && target4921.status === 'active') {
        const anotherAvailable = vouchers.find(
          (v) => v.status === 'available' || v.status === 'reserved'
        );
        if (anotherAvailable) {
          runVerification(anotherAvailable.qrPayload, false);
          return;
        }
      }
    }

    runVerification(scenario.payload, false);
  };

  const handleFallbackSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runVerification(backupCode, true);
  };

  const dataPercent = activeVoucher
    ? Math.max(4, Math.min(100, Math.round((activeVoucher.remainingGb / activeVoucher.totalGb) * 100)))
    : 0;

  return (
    <div className="space-y-5">
      {/* Captive Portal Offline-First Status Bar */}
      <section
        aria-label="حالة الاتصال بالشبكة"
        className={`rounded-2xl border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${
          phase === 'connected' && activeVoucher
            ? 'bg-[#0D9488]/10 border-[#0D9488]/30 text-[#0B1D35]'
            : phase === 'verifying'
            ? 'bg-sky-50 border-sky-200 text-[#0B1D35]'
            : phase === 'error'
            ? 'bg-rose-50 border-rose-200 text-rose-950'
            : 'bg-white border-slate-200 text-[#0B1D35]'
        }`}
      >
        <div className="flex items-start sm:items-center gap-3.5">
          <div
            className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
              phase === 'connected' && activeVoucher
                ? 'bg-[#0D9488] text-white'
                : phase === 'verifying'
                ? 'bg-sky-600 text-white'
                : phase === 'error'
                ? 'bg-rose-600 text-white'
                : 'bg-[#0B1D35] text-white'
            }`}
          >
            {phase === 'connected' && activeVoucher ? (
              <Wifi className="w-5 h-5" aria-hidden="true" />
            ) : phase === 'verifying' ? (
              <RefreshCw className="w-5 h-5 animate-spin" aria-hidden="true" />
            ) : phase === 'error' ? (
              <AlertTriangle className="w-5 h-5" aria-hidden="true" />
            ) : (
              <WifiOff className="w-5 h-5" aria-hidden="true" />
            )}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2 text-sm font-bold">
              <span>
                {phase === 'connected' && activeVoucher
                  ? 'تم التفعيل والاتصال بنجاح'
                  : phase === 'verifying'
                  ? 'جاري التحقق من الكرت...'
                  : phase === 'error'
                  ? 'تعذّر التفعيل'
                  : 'غير متصل — بوابة الدخول المحلية (بدون إنترنت)'}
              </span>
              {activeVoucher && phase === 'connected' && (
                <>
                  <span aria-hidden="true" className="text-slate-400">
                    ·
                  </span>
                  <span className="text-[#0F766E]">{activeVoucher.networkName}</span>
                </>
              )}
            </div>
            <p className="mt-0.5 text-xs sm:text-sm text-slate-600">
              {phase === 'connected' && activeVoucher
                ? `الكرت ${activeVoucher.shortCode} نشط ومربوط بهذا الجهاز · المتبقي ${activeVoucher.remainingGb} جيجا (${formatRemainingTimeAr(activeVoucher.remainingMinutes)})`
                : feedbackMessage ||
                  'وجّه الكاميرا نحو كرت الواي فاي للاتصال الفوري بدون كتابة أي أرقام.'}
            </p>
          </div>
        </div>

        {phase === 'connected' && activeVoucher ? (
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('wallet')}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-[#0B1D35] text-xs sm:text-sm font-bold transition-colors whitespace-nowrap"
            >
              تفاصيل المحفظة
            </button>
            <button
              type="button"
              onClick={() => {
                onDisconnect();
                setPhase('disconnected');
                setFeedbackMessage('تم قطع الاتصال مؤقتاً وحفظ رصيدك المتبقي في محفظة كروتي.');
              }}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0B1D35] hover:bg-[#163156] text-white text-xs sm:text-sm font-bold transition-colors whitespace-nowrap"
            >
              فصل مؤقت
            </button>
          </div>
        ) : phase === 'error' ? (
          <button
            type="button"
            onClick={() => {
              setPhase('disconnected');
              setFeedbackMessage('');
            }}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-rose-700 hover:bg-rose-800 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
          >
            <RefreshCw className="w-4 h-4" aria-hidden="true" />
            <span>إعادة المحاولة</span>
          </button>
        ) : null}
      </section>

      {/* Main Split Grid: Dominant Scanner Chamber (7 cols) + Captive Portal Details (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Primary Anchor: QR Scanner Chamber */}
        <section
          aria-labelledby="scanner-heading"
          className="lg:col-span-7 rounded-3xl bg-[#0B1D35] text-white p-5 sm:p-7 flex flex-col justify-between shadow-sm"
        >
          <div>
            <div className="flex flex-wrap sm:flex-nowrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-[#F59E0B] tracking-wide">
                  بوابة مسحة نت الفورية · مسح ضوئي تلقائي
                </p>
                <h1
                  id="scanner-heading"
                  className="mt-1 font-display text-2xl sm:text-[26px] font-extrabold text-white text-balance"
                >
                  امسح الكرت واتصل في ثانية
                </h1>
              </div>

              <div className="flex items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleQrImageUpload}
                  className="sr-only"
                  aria-label="اختيار صورة رمز QR من الجهاز"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="min-h-[40px] px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <ImageUp className="w-4 h-4 text-[#F59E0B]" aria-hidden="true" />
                  <span>قراءة من صورة</span>
                </button>
              </div>
            </div>

            {/* Interactive QR Scanner Frame */}
            <div className="mt-5 relative rounded-2xl bg-[#071324] border border-white/15 overflow-hidden h-[220px] sm:h-[250px] flex items-center justify-center">
              {cameraActive ? (
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="absolute inset-0 w-full h-full object-cover"
                />
              ) : (
                <div
                  aria-hidden="true"
                  className="absolute inset-0 opacity-20"
                  style={{
                    backgroundImage:
                      'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.22) 1px, transparent 0)',
                    backgroundSize: '22px 22px',
                  }}
                />
              )}

              {/* Viewfinder Reticle Box */}
              <div className="relative z-10 w-48 h-48 sm:w-52 sm:h-52 flex items-center justify-center">
                <span className="absolute top-0 right-0 w-7 h-7 border-t-4 border-r-4 border-[#2DD4BF] rounded-tr-xl" />
                <span className="absolute top-0 left-0 w-7 h-7 border-t-4 border-l-4 border-[#2DD4BF] rounded-tl-xl" />
                <span className="absolute bottom-0 right-0 w-7 h-7 border-b-4 border-r-4 border-[#2DD4BF] rounded-br-xl" />
                <span className="absolute bottom-0 left-0 w-7 h-7 border-b-4 border-l-4 border-[#2DD4BF] rounded-bl-xl" />

                {phase !== 'connected' && (
                  <div className="absolute inset-x-3 top-3 bottom-3 overflow-hidden pointer-events-none">
                    <div className="w-full h-0.5 bg-gradient-to-l from-transparent via-[#2DD4BF] to-transparent animate-scan-beam" />
                  </div>
                )}

                {phase === 'connected' && activeVoucher ? (
                  <div className="flex flex-col items-center text-center bg-[#0B1D35]/90 backdrop-blur-sm rounded-2xl p-4 border border-[#2DD4BF]/40">
                    <CheckCircle2 className="w-10 h-10 text-[#2DD4BF]" aria-hidden="true" />
                    <span className="mt-2 font-display text-sm font-bold text-white">
                      تم التفعيل والاتصال
                    </span>
                    <span className="mt-0.5 font-mono text-xs text-[#2DD4BF] tabular-nums">
                      {activeVoucher.shortCode}
                    </span>
                  </div>
                ) : !cameraActive ? (
                  <div className="flex flex-col items-center text-center px-4">
                    <div className="p-2 bg-white rounded-xl shadow-md">
                      <QrCodeSvg
                        value={
                          DEMO_SCENARIOS.find((s) => s.id === selectedDemoId)?.payload ??
                          DEMO_SCENARIOS[0].payload
                        }
                        size={86}
                        label="نموذج كرت QR للمعاينة"
                      />
                    </div>
                    <span className="mt-2.5 text-xs font-medium text-slate-300">
                      ضع رمز الكرت داخل الإطار للمسح الفوري
                    </span>
                  </div>
                ) : (
                  <span className="sr-only">الكاميرا نشطة وتبحث عن رمز QR</span>
                )}
              </div>
            </div>

            {cameraNote && (
              <p className="mt-3 text-xs text-amber-300 bg-amber-500/10 border border-amber-400/25 rounded-xl px-3.5 py-2.5">
                {cameraNote}
              </p>
            )}
          </div>

          {/* Primary Actions & Preview Simulation Controls */}
          <div className="mt-5 space-y-3.5">
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={cameraActive ? stopCamera : handleStartLiveCamera}
                className="flex-1 min-h-[48px] px-5 py-3 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white font-display font-bold text-base inline-flex items-center justify-center gap-2.5 transition-colors whitespace-nowrap"
              >
                {cameraActive ? (
                  <Camera className="w-5 h-5 shrink-0" aria-hidden="true" />
                ) : (
                  <QrCode className="w-5 h-5 shrink-0" aria-hidden="true" />
                )}
                <span>{cameraActive ? 'إيقاف الكاميرا الحية' : 'مسح الكرت الآن'}</span>
              </button>

              <button
                type="button"
                onClick={handleSimulateScan}
                disabled={phase === 'verifying'}
                className="flex-1 min-h-[48px] px-5 py-3 rounded-xl bg-[#F59E0B] hover:bg-[#D97706] disabled:opacity-60 text-[#0B1D35] font-display font-bold text-sm sm:text-base inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
              >
                <ScanLine className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>محاكاة مسح كرت تجريبي</span>
              </button>
            </div>

            {/* Demo Scenario Picker */}
            <div className="pt-2 border-t border-white/10">
              <span className="block text-xs text-slate-300 mb-2">
                سيناريو المحاكاة السريعة في المعاينة:
              </span>
              <div className="flex flex-wrap gap-2" role="group" aria-label="اختيار سيناريو المحاكاة">
                {DEMO_SCENARIOS.map((sc) => {
                  const active = selectedDemoId === sc.id;
                  return (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() => setSelectedDemoId(sc.id)}
                      className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-white text-[#0B1D35]'
                          : 'bg-white/10 text-slate-200 hover:bg-white/20'
                      }`}
                    >
                      {sc.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Collapsible Secondary Fallback Code Input */}
            <div className="pt-2 border-t border-white/10">
              <button
                type="button"
                aria-expanded={fallbackOpen}
                onClick={() => setFallbackOpen((prev) => !prev)}
                className="w-full min-h-[44px] flex items-center justify-between text-xs sm:text-sm font-medium text-slate-300 hover:text-white transition-colors"
              >
                <span className="inline-flex items-center gap-2">
                  <KeyRound className="w-4 h-4 text-slate-400" aria-hidden="true" />
                  <span>أو أدخل الرمز الاحتياطي يدوياً (في حال تعذر الكاميرا أو وصول رسالة SMS)</span>
                </span>
                {fallbackOpen ? (
                  <ChevronUp className="w-4 h-4 shrink-0" aria-hidden="true" />
                ) : (
                  <ChevronDown className="w-4 h-4 shrink-0" aria-hidden="true" />
                )}
              </button>

              {fallbackOpen && (
                <form onSubmit={handleFallbackSubmit} className="mt-3 flex flex-col sm:flex-row gap-2.5">
                  <label htmlFor="backup-code-input" className="sr-only">
                    الرمز الاحتياطي للكرت
                  </label>
                  <input
                    id="backup-code-input"
                    type="text"
                    value={backupCode}
                    onChange={(e) => setBackupCode(e.target.value)}
                    placeholder="مثال: MN-4921 أو MN-3092"
                    className="flex-1 min-h-[44px] px-4 py-2 rounded-xl bg-white/10 border border-white/20 text-white placeholder:text-slate-400 font-mono text-sm focus:outline-none focus:border-[#2DD4BF]"
                  />
                  <button
                    type="submit"
                    className="min-h-[44px] px-5 py-2 rounded-xl bg-white text-[#0B1D35] hover:bg-slate-100 font-bold text-sm transition-colors whitespace-nowrap"
                  >
                    تفعيل بالرمز
                  </button>
                </form>
              )}
            </div>
          </div>
        </section>

        {/* Secondary Column: Active Voucher Card OR How It Works */}
        <aside className="lg:col-span-5 flex flex-col gap-5">
          {activeVoucher ? (
            <div className="rounded-3xl bg-white border border-slate-200 p-6 flex-1 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-lg font-extrabold text-[#0B1D35]">
                    جلسة الاتصال النشطة
                  </h2>
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F766E]">
                    <Smartphone className="w-4 h-4" aria-hidden="true" />
                    <span>مرتبط بهذا الجهاز</span>
                  </span>
                </div>

                <div className="mt-4 pb-4 border-b border-slate-100">
                  <p className="text-xl font-display font-bold text-[#0B1D35]">
                    {activeVoucher.packageName}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {activeVoucher.city} · {activeVoucher.networkName} · سرعة {activeVoucher.speedMbps} ميجابت
                  </p>
                </div>

                <div className="mt-5 space-y-4">
                  <div>
                    <div className="flex items-center justify-between text-sm mb-1.5">
                      <span className="text-slate-600 font-medium">الرصيد المتبقي</span>
                      <span className="font-mono font-bold text-[#0B1D35] tabular-nums">
                        {activeVoucher.remainingGb} / {activeVoucher.totalGb} جيجا
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#0D9488] transition-all"
                        style={{ width: `${dataPercent}%` }}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 pt-2">
                    <div className="rounded-xl bg-[#F5F7FA] p-3.5">
                      <span className="block text-xs text-slate-500">الوقت المتبقي</span>
                      <span className="mt-1 block font-display text-base font-bold text-[#0B1D35] tabular-nums">
                        {formatRemainingTimeAr(activeVoucher.remainingMinutes)}
                      </span>
                    </div>
                    <div className="rounded-xl bg-[#F5F7FA] p-3.5">
                      <span className="block text-xs text-slate-500">عنوان الجهاز (MAC)</span>
                      <span
                        dir="ltr"
                        className="mt-1 block font-mono text-xs font-bold text-[#0B1D35] tabular-nums truncate"
                      >
                        {activeVoucher.boundMacAddress ?? deviceIdentity.macLabel}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('wallet')}
                  className="min-h-[44px] text-sm font-bold text-[#0D9488] hover:text-[#0F766E] transition-colors"
                >
                  تبديل إلى كرت آخر من المحفظة ←
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-3xl bg-white border border-slate-200 p-6 flex-1 flex flex-col justify-between">
              <div>
                <h2 className="font-display text-lg font-extrabold text-[#0B1D35]">
                  لماذا مسحة نت؟
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  مصممة خصيصاً لشبكات الواي فاي المحلية في اليمن لتجاوز عناء إدخال الأرقام الطويلة.
                </p>

                <ol className="mt-5 space-y-4">
                  <li className="flex items-start gap-3.5">
                    <span className="w-7 h-7 rounded-lg bg-[#0B1D35] text-white font-mono text-xs font-bold flex items-center justify-center shrink-0">
                      ١
                    </span>
                    <div>
                      <p className="text-sm font-bold text-[#0B1D35]">بدون كتابة أرقام أو كلمات مرور</p>
                      <p className="text-xs text-slate-600 mt-0.5">
                        مسح واحد لكود QR بالكاميرا أو من صورة محفوظة يفعّل الإنترنت فوراً.
                      </p>
                    </div>
                  </li>
                  <li className="flex items-start gap-3.5">
                    <span className="w-7 h-7 rounded-lg bg-[#0D9488] text-white font-mono text-xs font-bold flex items-center justify-center shrink-0">
                      ٢
                    </span>
                    <div>
                      <p className="text-sm font-bold text-[#0B1D35]">حفظ وتنقل ذكي بين الكروت</p>
                      <p className="text-xs text-slate-600 mt-0.5">
                        كروتك النشطة والمحجوزة محفوظة في محفظتك ومربوطة بجهازك دون ضياع الرصيد.
                      </p>
                    </div>
                  </li>
                  <li className="flex items-start gap-3.5">
                    <span className="w-7 h-7 rounded-lg bg-[#D97706] text-white font-mono text-xs font-bold flex items-center justify-center shrink-0">
                      ٣
                    </span>
                    <div>
                      <p className="text-sm font-bold text-[#0B1D35]">حماية ضد التكرار والاستخدام المسبق</p>
                      <p className="text-xs text-slate-600 mt-0.5">
                        تحقق فوري مع ربط عنوان الجهاز (MAC) لمنع تفعيل الكروت المستخدمة أو المنتهية.
                      </p>
                    </div>
                  </li>
                </ol>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <ShieldCheck className="w-4 h-4 text-[#0D9488]" aria-hidden="true" />
                  <span>يعمل محلياً قبل توفر الإنترنت</span>
                </div>
                <span dir="ltr" className="font-mono text-[11px] text-slate-400 tabular-nums">
                  {deviceIdentity.macLabel}
                </span>
              </div>
            </div>
          )}

          {/* Quick Buy Card */}
          <div className="rounded-2xl bg-white border border-slate-200 p-5 flex items-center justify-between gap-4">
            <div>
              <p className="font-display text-base font-bold text-[#0B1D35]">
                لا تملك كرتاً ورقياً الآن؟
              </p>
              <p className="mt-0.5 text-xs text-slate-600">
                اشترِ باقتك عبر جوالي أو ون كاش أو كاش واحصل على QR فوري.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('buy')}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0B1D35] hover:bg-[#163156] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
            >
              <Zap className="w-4 h-4 text-[#F59E0B]" aria-hidden="true" />
              <span>شراء كرت</span>
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
