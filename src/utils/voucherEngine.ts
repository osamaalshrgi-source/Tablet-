import {
  CURRENT_DEVICE_ID,
  CURRENT_DEVICE_LABEL,
  CURRENT_DEVICE_MAC,
  WIFI_PACKAGES,
  YEMEN_NETWORKS,
} from '../data/seedData';
import {
  ActivationResult,
  DeviceIdentity,
  PosOutlet,
  PosStats,
  Voucher,
  VoucherStatus,
  WalletProvider,
  WifiPackage,
  YemenCity,
} from '../types/voucher';

const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';

export function normalizeDigits(input: string): string {
  return input.replace(/[٠-٩]/g, (char) => {
    const index = ARABIC_DIGITS.indexOf(char);
    return index >= 0 ? String(index) : char;
  });
}

export function computeQrSignature(shortCode: string, pkgId: string): string {
  const raw = `${shortCode.toUpperCase()}:${pkgId}:MASHANET`;
  let hash = 0;
  for (let i = 0; i < raw.length; i++) {
    hash = (hash * 31 + raw.charCodeAt(i)) & 0xffff;
  }
  return hash.toString(16).toUpperCase().padStart(4, '0');
}

export function buildQrPayload(
  shortCode: string,
  pkgId: string,
  city: YemenCity
): string {
  const sig = computeQrSignature(shortCode, pkgId);
  return `MASHANET://V1?code=${shortCode}&pkg=${pkgId}&city=${city}&sig=${sig}`;
}

export function extractVoucherCode(rawInput: string): string {
  const cleaned = normalizeDigits(rawInput).trim();
  if (!cleaned) return '';

  if (cleaned.toUpperCase().startsWith('MASHANET://')) {
    const match = cleaned.match(/[?&]code=([A-Za-z0-9-]+)/i);
    if (match && match[1]) {
      return match[1].toUpperCase();
    }
  }

  return cleaned.toUpperCase().replace(/\s+/g, '');
}

export function validateYemeniMobile(phone: string): {
  valid: boolean;
  normalized: string;
  error?: string;
} {
  const normalized = normalizeDigits(phone).replace(/[\s\-+]/g, '');
  const stripped = normalized.startsWith('967')
    ? normalized.slice(3)
    : normalized;

  if (!/^7[01378]\d{7}$/.test(stripped)) {
    return {
      valid: false,
      normalized: stripped,
      error: 'يرجى إدخال رقم جوال يمني صحيح مكوّن من ٩ أرقام يبدأ بـ 77 أو 73 أو 71 أو 70 أو 78.',
    };
  }
  return { valid: true, normalized: stripped };
}

export interface RateLimitState {
  failedAttempts: number;
  lockedUntilMs: number;
}

export const MAX_MANUAL_ATTEMPTS = 5;
export const LOCKOUT_DURATION_MS = 30_000;

export function checkManualRateLimit(
  state: RateLimitState,
  nowMs: number = Date.now()
): { allowed: boolean; remainingSeconds: number } {
  if (state.lockedUntilMs > nowMs) {
    return {
      allowed: false,
      remainingSeconds: Math.ceil((state.lockedUntilMs - nowMs) / 1000),
    };
  }
  return { allowed: true, remainingSeconds: 0 };
}

export function recordManualFailure(
  state: RateLimitState,
  nowMs: number = Date.now()
): RateLimitState {
  const baseCount = state.lockedUntilMs > 0 && state.lockedUntilMs <= nowMs ? 0 : state.failedAttempts;
  const nextCount = baseCount + 1;
  if (nextCount >= MAX_MANUAL_ATTEMPTS) {
    return {
      failedAttempts: nextCount,
      lockedUntilMs: nowMs + LOCKOUT_DURATION_MS,
    };
  }
  return {
    failedAttempts: nextCount,
    lockedUntilMs: 0,
  };
}

export function activateVoucherInPool(
  vouchers: Voucher[],
  rawInput: string,
  device: string | DeviceIdentity = CURRENT_DEVICE_ID
): ActivationResult {
  const deviceId = typeof device === 'string' ? device : device.deviceId;
  const macLabel = typeof device === 'string' ? CURRENT_DEVICE_MAC : device.macLabel;
  const deviceLabel = typeof device === 'string' ? CURRENT_DEVICE_LABEL : device.displayLabel;

  const code = extractVoucherCode(rawInput);

  if (!code) {
    return {
      ok: false,
      errorCode: 'EMPTY_CODE',
      message: 'يرجى مسح رمز QR أو إدخال الرمز الاحتياطي القصير أولاً.',
      vouchers,
    };
  }

  const target = vouchers.find(
    (v) =>
      v.shortCode.toUpperCase() === code ||
      v.qrPayload.toUpperCase() === rawInput.trim().toUpperCase()
  );

  if (!target) {
    return {
      ok: false,
      errorCode: 'INVALID_CODE',
      message: 'رمز غير صالح — لم يتم العثور على هذا الكرت في الشبكة. يرجى التحقق والمحاولة مرة أخرى.',
      vouchers,
    };
  }

  if (target.status === 'used') {
    return {
      ok: false,
      errorCode: 'ALREADY_USED',
      message: 'كرت مستخدم مسبقاً — تم استهلاك هذا الكرت بالكامل ولا يمكن تفعيله مجدداً.',
      vouchers,
    };
  }

  if (target.status === 'expired' || target.remainingMinutes <= 0 || target.remainingGb <= 0) {
    return {
      ok: false,
      errorCode: 'EXPIRED',
      message: 'كرت منتهي الصلاحية — انتهت المدة أو الرصيد المتاح لهذا الكرت.',
      vouchers,
    };
  }

  if (target.status === 'active') {
    if (target.boundDeviceId === deviceId) {
      return {
        ok: true,
        voucher: target,
        message: 'هذا الكرت نشط ومرتبط بهذا الجهاز حالياً.',
        vouchers,
      };
    }
    return {
      ok: false,
      errorCode: 'BOUND_OTHER_DEVICE',
      message: 'كرت مستخدم مسبقاً ومرتبط حالياً بجهاز آخر.',
      vouchers,
    };
  }

  // Prevent activating a voucher already bound to a different device
  if (target.boundDeviceId && target.boundDeviceId !== deviceId) {
    return {
      ok: false,
      errorCode: 'BOUND_OTHER_DEVICE',
      message: 'هذا الكرت مرتبط مسبقاً بجهاز آخر ولا يمكن نقله.',
      vouchers,
    };
  }

  const nowIso = new Date().toISOString();

  const updatedPool: Voucher[] = vouchers.map((v) => {
    if (v.id === target.id) {
      return {
        ...v,
        status: 'active' as VoucherStatus,
        scope: 'wallet',
        boundDeviceId: deviceId,
        boundMacAddress: macLabel,
        boundDeviceLabel: deviceLabel,
        activatedAt: v.activatedAt ?? nowIso,
      };
    }

    if (v.status === 'active' && v.boundDeviceId === deviceId) {
      return {
        ...v,
        status: 'reserved' as VoucherStatus,
      };
    }

    return v;
  });

  const activatedVoucher = updatedPool.find((v) => v.id === target.id)!;

  return {
    ok: true,
    voucher: activatedVoucher,
    message: `تم التفعيل والاتصال بنجاح على ${activatedVoucher.networkName}`,
    vouchers: updatedPool,
  };
}

export function disconnectActiveVoucher(
  vouchers: Voucher[],
  deviceId: string = CURRENT_DEVICE_ID
): Voucher[] {
  return vouchers.map((v) => {
    if (v.status === 'active' && v.boundDeviceId === deviceId) {
      return {
        ...v,
        status: 'reserved',
      };
    }
    return v;
  });
}

export function tickActiveVoucherSession(
  vouchers: Voucher[],
  deviceId: string = CURRENT_DEVICE_ID,
  minutesElapsed: number = 1,
  gbConsumed: number = 0.01
): {
  vouchers: Voucher[];
  exhaustedVoucher: Voucher | null;
  highUsageAlert: HighUsageAlert | null;
} {
  let exhaustedVoucher: Voucher | null = null;
  let crossedVoucher: Voucher | null = null;

  const next = vouchers.map((v) => {
    if (v.status !== 'active' || v.boundDeviceId !== deviceId) {
      return v;
    }

    const hadHighUsageBefore =
      evaluateHighUsageAlert(v, { vouchers }) !== null;

    const nextMinutes = Math.max(0, v.remainingMinutes - minutesElapsed);
    const nextGb = Math.max(0, Number((v.remainingGb - gbConsumed).toFixed(2)));

    if (nextMinutes <= 0) {
      const updated: Voucher = {
        ...v,
        remainingMinutes: 0,
        remainingGb: nextGb,
        status: 'expired',
      };
      exhaustedVoucher = updated;
      return updated;
    }

    if (nextGb <= 0) {
      const updated: Voucher = {
        ...v,
        remainingMinutes: nextMinutes,
        remainingGb: 0,
        status: 'used',
      };
      exhaustedVoucher = updated;
      return updated;
    }

    const updated: Voucher = {
      ...v,
      remainingMinutes: nextMinutes,
      remainingGb: nextGb,
    };

    if (!hadHighUsageBefore) {
      crossedVoucher = updated;
    }

    return updated;
  });

  const highUsageAlert = crossedVoucher
    ? evaluateHighUsageAlert(crossedVoucher, { vouchers: next })
    : null;

  return { vouchers: next, exhaustedVoucher, highUsageAlert };
}

function generateShortCode(existingCodes: Set<string>, seedNum: number): string {
  let num = (1000 + ((seedNum * 7919) % 9000)) % 10000;
  if (num < 1000) num += 1000;
  let candidate = `MN-${num}`;
  while (existingCodes.has(candidate)) {
    num = ((num + 137) % 9000) + 1000;
    candidate = `MN-${num}`;
  }
  existingCodes.add(candidate);
  return candidate;
}

export interface PurchaseVoucherParams {
  vouchers: Voucher[];
  pkg: WifiPackage;
  city: YemenCity;
  wallet: WalletProvider;
  activateNow: boolean;
  recipientPhone?: string;
  device?: string | DeviceIdentity;
  seedOffset?: number;
}

export function purchaseDigitalVoucher({
  vouchers,
  pkg,
  city,
  wallet,
  activateNow,
  recipientPhone,
  device = CURRENT_DEVICE_ID,
  seedOffset = Date.now(),
}: PurchaseVoucherParams): {
  created: Voucher;
  vouchers: Voucher[];
} {
  const deviceId = typeof device === 'string' ? device : device.deviceId;
  const macLabel = typeof device === 'string' ? CURRENT_DEVICE_MAC : device.macLabel;
  const deviceLabel = typeof device === 'string' ? CURRENT_DEVICE_LABEL : device.displayLabel;

  const existingCodes = new Set(vouchers.map((v) => v.shortCode.toUpperCase()));
  const shortCode = generateShortCode(existingCodes, seedOffset + vouchers.length);
  const nowIso = new Date().toISOString();
  const isGift = Boolean(recipientPhone && recipientPhone.trim().length > 0);
  const shouldActivate = activateNow && !isGift;

  const created: Voucher = {
    id: `v-buy-${shortCode}-${seedOffset}`,
    shortCode,
    qrPayload: buildQrPayload(shortCode, pkg.id, city),
    packageId: pkg.id,
    packageName: pkg.name,
    city,
    networkName: YEMEN_NETWORKS[city],
    priceYer: pkg.priceYer,
    totalGb: pkg.dataLimitGb,
    remainingGb: pkg.dataLimitGb,
    totalMinutes: pkg.durationHours * 60,
    remainingMinutes: pkg.durationHours * 60,
    speedMbps: pkg.speedMbps,
    status: shouldActivate ? 'active' : isGift ? 'available' : 'reserved',
    scope: isGift ? 'gift' : 'wallet',
    boundDeviceId: shouldActivate ? deviceId : null,
    boundMacAddress: shouldActivate ? macLabel : null,
    boundDeviceLabel: shouldActivate ? deviceLabel : null,
    sourceLabel: `شراء إلكتروني · ${wallet.name}`,
    paymentMethod: wallet.name,
    recipientPhone: isGift ? normalizeDigits(recipientPhone!.trim()) : undefined,
    createdAt: nowIso,
    activatedAt: shouldActivate ? nowIso : undefined,
  };

  const baseList = shouldActivate
    ? vouchers.map((v) =>
        v.status === 'active' && v.boundDeviceId === deviceId
          ? { ...v, status: 'reserved' as VoucherStatus }
          : v
      )
    : vouchers;

  return {
    created,
    vouchers: [created, ...baseList],
  };
}

export interface GeneratePosBatchParams {
  vouchers: Voucher[];
  outlet: PosOutlet;
  pkg: WifiPackage;
  count: number;
  seedOffset?: number;
}

export function generatePosBatch({
  vouchers,
  outlet,
  pkg,
  count,
  seedOffset = Date.now(),
}: GeneratePosBatchParams): {
  batch: Voucher[];
  vouchers: Voucher[];
} {
  const safeCount = Math.max(1, Math.min(10, Math.floor(count)));
  const existingCodes = new Set(vouchers.map((v) => v.shortCode.toUpperCase()));
  const nowIso = new Date().toISOString();
  const batch: Voucher[] = [];

  for (let i = 0; i < safeCount; i++) {
    const shortCode = generateShortCode(existingCodes, seedOffset + i * 31 + vouchers.length);
    batch.push({
      id: `v-pos-${shortCode}-${seedOffset}-${i}`,
      shortCode,
      qrPayload: buildQrPayload(shortCode, pkg.id, outlet.city),
      packageId: pkg.id,
      packageName: pkg.name,
      city: outlet.city,
      networkName: outlet.networkName,
      priceYer: pkg.priceYer,
      totalGb: pkg.dataLimitGb,
      remainingGb: pkg.dataLimitGb,
      totalMinutes: pkg.durationHours * 60,
      remainingMinutes: pkg.durationHours * 60,
      speedMbps: pkg.speedMbps,
      status: 'available',
      scope: 'pos',
      boundDeviceId: null,
      boundMacAddress: null,
      boundDeviceLabel: null,
      sourceLabel: `${outlet.name} · ${outlet.city}`,
      createdAt: nowIso,
    });
  }

  return {
    batch,
    vouchers: [...batch, ...vouchers],
  };
}

export function computePosStats(vouchers: Voucher[]): PosStats {
  let activeCount = 0;
  let availableOrReservedCount = 0;
  let usedOrExpiredCount = 0;
  let totalSalesYer = 0;
  let totalRemainingGb = 0;

  for (const v of vouchers) {
    if (v.status === 'active') {
      activeCount++;
      totalSalesYer += v.priceYer;
      totalRemainingGb += v.remainingGb;
    } else if (v.status === 'available' || v.status === 'reserved') {
      availableOrReservedCount++;
      if (v.status === 'reserved') {
        totalSalesYer += v.priceYer;
      }
      totalRemainingGb += v.remainingGb;
    } else if (v.status === 'used' || v.status === 'expired') {
      usedOrExpiredCount++;
      totalSalesYer += v.priceYer;
    }
  }

  return {
    totalGenerated: vouchers.length,
    activeCount,
    availableOrReservedCount,
    usedOrExpiredCount,
    totalSalesYer,
    totalRemainingGb: Number(totalRemainingGb.toFixed(1)),
  };
}

export function paginateList<T>(
  items: T[],
  page: number,
  pageSize: number
): { items: T[]; totalPages: number; currentPage: number } {
  const safeSize = Math.max(1, pageSize);
  const totalPages = Math.max(1, Math.ceil(items.length / safeSize));
  const currentPage = Math.max(1, Math.min(page, totalPages));
  const start = (currentPage - 1) * safeSize;
  return {
    items: items.slice(start, start + safeSize),
    totalPages,
    currentPage,
  };
}

export function formatRemainingTimeAr(minutes: number): string {
  if (minutes <= 0) return '٠ دقيقة';
  if (minutes < 60) return `${minutes} دقيقة`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    const remMins = minutes % 60;
    return remMins > 0 ? `${hours} ساعة و ${remMins} د` : `${hours} ساعة`;
  }
  const days = Math.floor(hours / 24);
  const remHours = hours % 24;
  return remHours > 0 ? `${days} يوم و ${remHours} س` : `${days} يوم`;
}

export function formatYer(amount: number): string {
  return `${amount.toLocaleString('en-US')} ر.ي`;
}

export interface VoucherUsageBreakdown {
  remainingGb: number;
  consumedGb: number;
  remainingPercent: number;
  consumedPercent: number;
}

export function computeVoucherDataUsage(voucher: Voucher): VoucherUsageBreakdown {
  const total = Math.max(0, voucher.totalGb);
  const remaining = Math.max(0, Math.min(total, Number(voucher.remainingGb.toFixed(2))));
  const consumed = Math.max(0, Number((total - remaining).toFixed(2)));
  const remainingPercent = total > 0 ? Math.round((remaining / total) * 100) : 0;
  const consumedPercent = total > 0 ? 100 - remainingPercent : 0;

  return {
    remainingGb: remaining,
    consumedGb: consumed,
    remainingPercent,
    consumedPercent,
  };
}

export const HIGH_USAGE_ALERT_THRESHOLD = 90;

export interface HighUsageAlert {
  voucherId: string;
  shortCode: string;
  packageId: string;
  packageName: string;
  city: YemenCity;
  networkName: string;
  consumedPercent: number;
  remainingPercent: number;
  remainingGb: number;
  totalGb: number;
  remainingMinutes: number;
  metric: 'data' | 'time';
  samePackage: WifiPackage | null;
  upgradePackage: WifiPackage | null;
  standbyVoucher: Voucher | null;
  headline: string;
  suggestionText: string;
}

export function getSmartRenewalSuggestion(
  voucher: Voucher,
  packages: WifiPackage[] = WIFI_PACKAGES,
  vouchers: Voucher[] = []
): {
  samePackage: WifiPackage | null;
  upgradePackage: WifiPackage | null;
  standbyVoucher: Voucher | null;
} {
  const ordered = [...packages].sort((a, b) => a.dataLimitGb - b.dataLimitGb);
  const samePackage =
    ordered.find((p) => p.id === voucher.packageId) ??
    ordered.find((p) => p.dataLimitGb >= voucher.totalGb) ??
    ordered[0] ??
    null;

  const currentIdx = samePackage
    ? ordered.findIndex((p) => p.id === samePackage.id)
    : -1;
  const upgradePackage =
    currentIdx >= 0 && currentIdx + 1 < ordered.length
      ? ordered[currentIdx + 1]
      : null;

  const standbyVoucher =
    vouchers.find((v) => {
      if (v.id === voucher.id) return false;
      if (v.scope !== 'wallet') return false;
      if (v.status !== 'reserved' && v.status !== 'available') return false;
      if (v.remainingGb <= 0 || v.remainingMinutes <= 0) return false;
      if (v.boundDeviceId && voucher.boundDeviceId && v.boundDeviceId !== voucher.boundDeviceId) {
        return false;
      }
      return computeVoucherDataUsage(v).consumedPercent < HIGH_USAGE_ALERT_THRESHOLD;
    }) ?? null;

  return { samePackage, upgradePackage, standbyVoucher };
}

export function evaluateHighUsageAlert(
  voucher: Voucher | null,
  options: {
    dismissedVoucherIds?: readonly string[];
    packages?: WifiPackage[];
    vouchers?: Voucher[];
    thresholdPercent?: number;
  } = {}
): HighUsageAlert | null {
  if (!voucher || voucher.status !== 'active') return null;

  const threshold = options.thresholdPercent ?? HIGH_USAGE_ALERT_THRESHOLD;
  if (options.dismissedVoucherIds?.includes(voucher.id)) {
    return null;
  }

  const dataUsage = computeVoucherDataUsage(voucher);
  const totalMinutes = Math.max(0, voucher.totalMinutes);
  const remainingMinutes = Math.max(0, Math.min(totalMinutes, voucher.remainingMinutes));
  const timeRemainingPct =
    totalMinutes > 0 ? Math.round((remainingMinutes / totalMinutes) * 100) : 100;
  const timeConsumedPct = totalMinutes > 0 ? 100 - timeRemainingPct : 0;

  const dataReached = dataUsage.consumedPercent >= threshold;
  const timeReached = timeConsumedPct >= threshold;

  if (!dataReached && !timeReached) {
    return null;
  }

  const metric: 'data' | 'time' = dataReached ? 'data' : 'time';
  const consumedPercent =
    metric === 'data' ? dataUsage.consumedPercent : timeConsumedPct;
  const remainingPercent = Math.max(0, 100 - consumedPercent);

  const { samePackage, upgradePackage, standbyVoucher } =
    getSmartRenewalSuggestion(
      voucher,
      options.packages ?? WIFI_PACKAGES,
      options.vouchers ?? []
    );

  const headline =
    metric === 'data'
      ? `تنبيه ذكي: وصل استهلاك الكرت ${voucher.shortCode} إلى ${consumedPercent}%`
      : `تنبيه ذكي: استُهلك ${consumedPercent}% من مدة الكرت ${voucher.shortCode}`;

  const suggestionText = samePackage
    ? upgradePackage
      ? `المتبقي ${dataUsage.remainingGb} جيجا من أصل ${voucher.totalGb} جيجا. نقترح تجديد «${samePackage.name}» أو الترقية إلى «${upgradePackage.name}» لتجنّب انقطاع الاتصال.`
      : `المتبقي ${dataUsage.remainingGb} جيجا من أصل ${voucher.totalGb} جيجا. نقترح تجديد «${samePackage.name}» فوراً قبل انقطاع الإنترنت.`
    : `المتبقي ${dataUsage.remainingGb} جيجا من أصل ${voucher.totalGb} جيجا. يُنصح بشراء كرت جديد قبل نفاد الرصيد.`;

  return {
    voucherId: voucher.id,
    shortCode: voucher.shortCode,
    packageId: voucher.packageId,
    packageName: voucher.packageName,
    city: voucher.city,
    networkName: voucher.networkName,
    consumedPercent,
    remainingPercent,
    remainingGb: dataUsage.remainingGb,
    totalGb: voucher.totalGb,
    remainingMinutes: voucher.remainingMinutes,
    metric,
    samePackage,
    upgradePackage,
    standbyVoucher,
    headline,
    suggestionText,
  };
}


