import fs from 'node:fs';
import path from 'node:path';
import type {
  ActivationResult,
  DeviceIdentity,
  PosOutlet,
  Voucher,
  VoucherStatus,
  WalletProvider,
  WifiPackage,
  YemenCity,
} from '../src/types/voucher.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'mashanet-vouchers.json');

const YEMEN_NETWORKS: Record<YemenCity, string> = {
  صنعاء: 'شبكة المدار السريعة · حدة',
  عدن: 'شبكة خليج عدن · المنصورة',
  تعز: 'شبكة قمة صبر · شارع جمال',
  إب: 'شبكة اللواء الأخضر · شارع تعز',
  حضرموت: 'شبكة المكلا فايبر · فوة',
};

const SEED_VOUCHERS: Voucher[] = [
  {
    id: 'v-demo-valid',
    shortCode: 'MN-4921',
    qrPayload: 'MASHANET://V1?code=MN-4921&pkg=pkg-evening&city=صنعاء&sig=49E1',
    packageId: 'pkg-evening',
    packageName: 'باقة السهرة المفتوحة',
    city: 'صنعاء',
    networkName: YEMEN_NETWORKS['صنعاء'],
    priceYer: 500,
    totalGb: 6,
    remainingGb: 6,
    totalMinutes: 1440,
    remainingMinutes: 1440,
    speedMbps: 15,
    status: 'available',
    scope: 'pos',
    boundDeviceId: null,
    boundMacAddress: null,
    boundDeviceLabel: null,
    sourceLabel: 'بقالة الأمل · شارع حدة',
    createdAt: '2026-11-28T08:15:00',
  },
  {
    id: 'v-wallet-reserved-1',
    shortCode: 'MN-7310',
    qrPayload: 'MASHANET://V1?code=MN-7310&pkg=pkg-weekly&city=صنعاء&sig=73A0',
    packageId: 'pkg-weekly',
    packageName: 'باقة أسبوعية متكاملة',
    city: 'صنعاء',
    networkName: YEMEN_NETWORKS['صنعاء'],
    priceYer: 1400,
    totalGb: 20,
    remainingGb: 16.4,
    totalMinutes: 10080,
    remainingMinutes: 7920,
    speedMbps: 20,
    status: 'reserved',
    scope: 'wallet',
    boundDeviceId: null,
    boundMacAddress: null,
    boundDeviceLabel: 'جاهز للربط التلقائي',
    sourceLabel: 'شراء إلكتروني · جوالي',
    paymentMethod: 'جوالي',
    createdAt: '2026-11-26T17:30:00',
  },
  {
    id: 'v-wallet-reserved-2',
    shortCode: 'MN-5584',
    qrPayload: 'MASHANET://V1?code=MN-5584&pkg=pkg-monthly&city=عدن&sig=55B4',
    packageId: 'pkg-monthly',
    packageName: 'باقة شهرية عالية السعة',
    city: 'عدن',
    networkName: YEMEN_NETWORKS['عدن'],
    priceYer: 3800,
    totalGb: 65,
    remainingGb: 65,
    totalMinutes: 43200,
    remainingMinutes: 43200,
    speedMbps: 30,
    status: 'reserved',
    scope: 'wallet',
    boundDeviceId: null,
    boundMacAddress: null,
    boundDeviceLabel: null,
    sourceLabel: 'شراء إلكتروني · ون كاش',
    paymentMethod: 'ون كاش',
    createdAt: '2026-11-27T11:05:00',
  },
  {
    id: 'v-wallet-low-1',
    shortCode: 'MN-8840',
    qrPayload: 'MASHANET://V1?code=MN-8840&pkg=pkg-evening&city=صنعاء&sig=88E0',
    packageId: 'pkg-evening',
    packageName: 'باقة السهرة المفتوحة',
    city: 'صنعاء',
    networkName: YEMEN_NETWORKS['صنعاء'],
    priceYer: 500,
    totalGb: 6,
    remainingGb: 0.54,
    totalMinutes: 1440,
    remainingMinutes: 130,
    speedMbps: 15,
    status: 'reserved',
    scope: 'wallet',
    boundDeviceId: null,
    boundMacAddress: null,
    boundDeviceLabel: 'جاهز للربط التلقائي',
    sourceLabel: 'شراء إلكتروني · كاش',
    paymentMethod: 'كاش',
    createdAt: '2026-11-28T06:40:00',
  },
  {
    id: 'v-pos-available-2',
    shortCode: 'MN-3092',
    qrPayload: 'MASHANET://V1?code=MN-3092&pkg=pkg-daily&city=عدن&sig=30C2',
    packageId: 'pkg-daily',
    packageName: 'باقة يومية سريعة',
    city: 'عدن',
    networkName: YEMEN_NETWORKS['عدن'],
    priceYer: 200,
    totalGb: 2,
    remainingGb: 2,
    totalMinutes: 360,
    remainingMinutes: 360,
    speedMbps: 10,
    status: 'available',
    scope: 'pos',
    boundDeviceId: null,
    boundMacAddress: null,
    boundDeviceLabel: null,
    sourceLabel: 'سوبرماركت النخيل · المنصورة',
    createdAt: '2026-11-28T07:45:00',
  },
  {
    id: 'v-demo-used',
    shortCode: 'MN-1088',
    qrPayload: 'MASHANET://V1?code=MN-1088&pkg=pkg-daily&city=صنعاء&sig=10D8',
    packageId: 'pkg-daily',
    packageName: 'باقة يومية سريعة',
    city: 'صنعاء',
    networkName: YEMEN_NETWORKS['صنعاء'],
    priceYer: 200,
    totalGb: 2,
    remainingGb: 0,
    totalMinutes: 360,
    remainingMinutes: 0,
    speedMbps: 10,
    status: 'used',
    scope: 'pos',
    boundDeviceId: 'DEV-OTHER-9912',
    boundMacAddress: 'B2:18:4C:99:12:A4',
    boundDeviceLabel: 'مرتبط بجهاز آخر',
    sourceLabel: 'بقالة الأمل · شارع حدة',
    createdAt: '2026-11-25T14:20:00',
    activatedAt: '2026-11-25T15:00:00',
  },
  {
    id: 'v-demo-expired',
    shortCode: 'MN-2044',
    qrPayload: 'MASHANET://V1?code=MN-2044&pkg=pkg-evening&city=تعز&sig=20E4',
    packageId: 'pkg-evening',
    packageName: 'باقة السهرة المفتوحة',
    city: 'تعز',
    networkName: YEMEN_NETWORKS['تعز'],
    priceYer: 500,
    totalGb: 6,
    remainingGb: 0.4,
    totalMinutes: 1440,
    remainingMinutes: 0,
    speedMbps: 15,
    status: 'expired',
    scope: 'wallet',
    boundDeviceId: null,
    boundMacAddress: null,
    boundDeviceLabel: 'منتهي الصلاحية',
    sourceLabel: 'بقالة النهضة · شارع جمال',
    createdAt: '2026-11-20T19:00:00',
    activatedAt: '2026-11-20T19:10:00',
  },
  {
    id: 'v-pos-used-2',
    shortCode: 'MN-6140',
    qrPayload: 'MASHANET://V1?code=MN-6140&pkg=pkg-data-max&city=حضرموت&sig=61F0',
    packageId: 'pkg-data-max',
    packageName: 'باقة بيانات ١٠٠ جيجا',
    city: 'حضرموت',
    networkName: YEMEN_NETWORKS['حضرموت'],
    priceYer: 5500,
    totalGb: 100,
    remainingGb: 0,
    totalMinutes: 43200,
    remainingMinutes: 0,
    speedMbps: 35,
    status: 'used',
    scope: 'pos',
    boundDeviceId: 'DEV-OTHER-4421',
    boundMacAddress: 'C8:3A:11:44:21:9E',
    boundDeviceLabel: 'مرتبط بجهاز آخر',
    sourceLabel: 'تموينات الوادي · المكلا',
    createdAt: '2026-11-12T10:15:00',
    activatedAt: '2026-11-12T11:00:00',
  },
];

const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';

function normalizeDigits(input: string): string {
  return input.replace(/[٠-٩]/g, (char) => {
    const idx = ARABIC_DIGITS.indexOf(char);
    return idx >= 0 ? String(idx) : char;
  });
}

function extractCode(rawInput: string): string {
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

function computeSignature(shortCode: string, pkgId: string): string {
  const raw = `${shortCode.toUpperCase()}:${pkgId}:MASHANET`;
  let hash = 0;
  for (let i = 0; i < raw.length; i++) {
    hash = (hash * 31 + raw.charCodeAt(i)) & 0xffff;
  }
  return hash.toString(16).toUpperCase().padStart(4, '0');
}

function generateShortCode(existing: Set<string>, seedNum: number): string {
  let num = (1000 + ((seedNum * 7919) % 9000)) % 10000;
  if (num < 1000) num += 1000;
  let candidate = `MN-${num}`;
  while (existing.has(candidate)) {
    num = ((num + 137) % 9000) + 1000;
    candidate = `MN-${num}`;
  }
  existing.add(candidate);
  return candidate;
}

export function readVouchers(): Voucher[] {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(DB_FILE)) {
      fs.writeFileSync(DB_FILE, JSON.stringify(SEED_VOUCHERS, null, 2), 'utf8');
      return SEED_VOUCHERS;
    }
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed as Voucher[];
    }
  } catch {
    // Fallback to seed if corrupted
  }
  return SEED_VOUCHERS;
}

export function writeVouchers(vouchers: Voucher[]): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(DB_FILE, JSON.stringify(vouchers, null, 2), 'utf8');
}

export function activateOnServer(
  rawInput: string,
  device: DeviceIdentity
): ActivationResult {
  const vouchers = readVouchers();
  const code = extractCode(rawInput);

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
    if (target.boundDeviceId === device.deviceId) {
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

  if (target.boundDeviceId && target.boundDeviceId !== device.deviceId) {
    return {
      ok: false,
      errorCode: 'BOUND_OTHER_DEVICE',
      message: 'هذا الكرت مرتبط مسبقاً بجهاز آخر ولا يمكن نقله.',
      vouchers,
    };
  }

  const nowIso = new Date().toISOString();
  const nextPool: Voucher[] = vouchers.map((v) => {
    if (v.id === target.id) {
      return {
        ...v,
        status: 'active' as VoucherStatus,
        scope: 'wallet',
        boundDeviceId: device.deviceId,
        boundMacAddress: device.macLabel,
        boundDeviceLabel: device.displayLabel || 'مرتبط بهذا الجهاز',
        activatedAt: v.activatedAt ?? nowIso,
      };
    }
    if (v.status === 'active' && v.boundDeviceId === device.deviceId) {
      return {
        ...v,
        status: 'reserved' as VoucherStatus,
      };
    }
    return v;
  });

  writeVouchers(nextPool);
  const activatedVoucher = nextPool.find((v) => v.id === target.id)!;

  return {
    ok: true,
    voucher: activatedVoucher,
    message: `تم التفعيل والاتصال بنجاح على ${activatedVoucher.networkName}`,
    vouchers: nextPool,
  };
}

export function disconnectOnServer(deviceId: string): Voucher[] {
  const vouchers = readVouchers();
  const next = vouchers.map((v) =>
    v.status === 'active' && v.boundDeviceId === deviceId
      ? { ...v, status: 'reserved' as VoucherStatus }
      : v
  );
  writeVouchers(next);
  return next;
}

export function purchaseOnServer(params: {
  pkg: WifiPackage;
  city: YemenCity;
  wallet: WalletProvider;
  activateNow: boolean;
  recipientPhone?: string;
  device: DeviceIdentity;
}): { created: Voucher; vouchers: Voucher[] } {
  const vouchers = readVouchers();
  const existingCodes = new Set(vouchers.map((v) => v.shortCode.toUpperCase()));
  const shortCode = generateShortCode(existingCodes, Date.now() + vouchers.length);
  const nowIso = new Date().toISOString();
  const isGift = Boolean(params.recipientPhone && params.recipientPhone.trim().length > 0);
  const shouldActivate = params.activateNow && !isGift;
  const sig = computeSignature(shortCode, params.pkg.id);

  const created: Voucher = {
    id: `v-buy-${shortCode}-${Date.now()}`,
    shortCode,
    qrPayload: `MASHANET://V1?code=${shortCode}&pkg=${params.pkg.id}&city=${params.city}&sig=${sig}`,
    packageId: params.pkg.id,
    packageName: params.pkg.name,
    city: params.city,
    networkName: YEMEN_NETWORKS[params.city],
    priceYer: params.pkg.priceYer,
    totalGb: params.pkg.dataLimitGb,
    remainingGb: params.pkg.dataLimitGb,
    totalMinutes: params.pkg.durationHours * 60,
    remainingMinutes: params.pkg.durationHours * 60,
    speedMbps: params.pkg.speedMbps,
    status: shouldActivate ? 'active' : isGift ? 'available' : 'reserved',
    scope: isGift ? 'gift' : 'wallet',
    boundDeviceId: shouldActivate ? params.device.deviceId : null,
    boundMacAddress: shouldActivate ? params.device.macLabel : null,
    boundDeviceLabel: shouldActivate ? params.device.displayLabel : null,
    sourceLabel: `شراء إلكتروني · ${params.wallet.name}`,
    paymentMethod: params.wallet.name,
    recipientPhone: isGift ? normalizeDigits(params.recipientPhone!.trim()) : undefined,
    createdAt: nowIso,
    activatedAt: shouldActivate ? nowIso : undefined,
  };

  const baseList = shouldActivate
    ? vouchers.map((v) =>
        v.status === 'active' && v.boundDeviceId === params.device.deviceId
          ? { ...v, status: 'reserved' as VoucherStatus }
          : v
      )
    : vouchers;

  const next = [created, ...baseList];
  writeVouchers(next);
  return { created, vouchers: next };
}

export function generatePosBatchOnServer(params: {
  outlet: PosOutlet;
  pkg: WifiPackage;
  count: number;
}): { batch: Voucher[]; vouchers: Voucher[] } {
  const vouchers = readVouchers();
  const safeCount = Math.max(1, Math.min(10, Math.floor(params.count)));
  const existingCodes = new Set(vouchers.map((v) => v.shortCode.toUpperCase()));
  const nowIso = new Date().toISOString();
  const batch: Voucher[] = [];

  for (let i = 0; i < safeCount; i++) {
    const shortCode = generateShortCode(existingCodes, Date.now() + i * 31 + vouchers.length);
    const sig = computeSignature(shortCode, params.pkg.id);
    batch.push({
      id: `v-pos-${shortCode}-${Date.now()}-${i}`,
      shortCode,
      qrPayload: `MASHANET://V1?code=${shortCode}&pkg=${params.pkg.id}&city=${params.outlet.city}&sig=${sig}`,
      packageId: params.pkg.id,
      packageName: params.pkg.name,
      city: params.outlet.city,
      networkName: params.outlet.networkName,
      priceYer: params.pkg.priceYer,
      totalGb: params.pkg.dataLimitGb,
      remainingGb: params.pkg.dataLimitGb,
      totalMinutes: params.pkg.durationHours * 60,
      remainingMinutes: params.pkg.durationHours * 60,
      speedMbps: params.pkg.speedMbps,
      status: 'available',
      scope: 'pos',
      boundDeviceId: null,
      boundMacAddress: null,
      boundDeviceLabel: null,
      sourceLabel: `${params.outlet.name} · ${params.outlet.city}`,
      createdAt: nowIso,
    });
  }

  const next = [...batch, ...vouchers];
  writeVouchers(next);
  return { batch, vouchers: next };
}
