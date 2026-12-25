import {
  DeviceIdentity,
  PosOutlet,
  Voucher,
  WalletProvider,
  WifiPackage,
  YemenCity,
} from '../types/voucher';

export const CURRENT_DEVICE_ID = 'DEV-YE-7741-THIS';
export const CURRENT_DEVICE_MAC = '84:A9:3E:77:41:0B';
export const CURRENT_DEVICE_LABEL = 'مرتبط بهذا الجهاز';

const DEVICE_STORAGE_KEY = 'mashanet_device_identity_v1';

export function getOrCreateDeviceIdentity(): DeviceIdentity {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const existing = window.localStorage.getItem(DEVICE_STORAGE_KEY);
      if (existing) {
        const parsed = JSON.parse(existing) as DeviceIdentity;
        if (parsed.deviceId && parsed.macLabel) {
          return parsed;
        }
      }
      const hex = () =>
        Math.floor(Math.random() * 256)
          .toString(16)
          .padStart(2, '0')
          .toUpperCase();
      const suffix = `${hex()}${hex()}`;
      const identity: DeviceIdentity = {
        deviceId: `DEV-YE-${suffix}`,
        macLabel: `84:A9:3E:${hex()}:${hex()}:${hex()}`,
        displayLabel: CURRENT_DEVICE_LABEL,
      };
      window.localStorage.setItem(DEVICE_STORAGE_KEY, JSON.stringify(identity));
      return identity;
    }
  } catch {
    // Fallback for SSR / Node tests
  }

  return {
    deviceId: CURRENT_DEVICE_ID,
    macLabel: CURRENT_DEVICE_MAC,
    displayLabel: CURRENT_DEVICE_LABEL,
  };
}

export const YEMEN_NETWORKS: Record<YemenCity, string> = {
  صنعاء: 'شبكة المدار السريعة · حدة',
  عدن: 'شبكة خليج عدن · المنصورة',
  تعز: 'شبكة قمة صبر · شارع جمال',
  إب: 'شبكة اللواء الأخضر · شارع تعز',
  حضرموت: 'شبكة المكلا فايبر · فوة',
};

export const WIFI_PACKAGES: WifiPackage[] = [
  {
    id: 'pkg-daily',
    name: 'باقة يومية سريعة',
    subtitle: 'مثالية للتصفح السريع والواتساب',
    durationHours: 6,
    durationLabel: '٦ ساعات',
    dataLimitGb: 2,
    speedMbps: 10,
    priceYer: 200,
  },
  {
    id: 'pkg-evening',
    name: 'باقة السهرة المفتوحة',
    subtitle: 'مناسبة للبث والمكالمات طوال المساء',
    durationHours: 24,
    durationLabel: '٢٤ ساعة',
    dataLimitGb: 6,
    speedMbps: 15,
    priceYer: 500,
    popular: true,
  },
  {
    id: 'pkg-weekly',
    name: 'باقة أسبوعية متكاملة',
    subtitle: 'تغطية أسبوعية مستقرة للعمل والدراسة',
    durationHours: 168,
    durationLabel: '٧ أيام',
    dataLimitGb: 20,
    speedMbps: 20,
    priceYer: 1400,
  },
  {
    id: 'pkg-monthly',
    name: 'باقة شهرية عالية السعة',
    subtitle: 'اتصال شهري مستمر بأعلى أولوية',
    durationHours: 720,
    durationLabel: '٣٠ يوماً',
    dataLimitGb: 65,
    speedMbps: 30,
    priceYer: 3800,
  },
  {
    id: 'pkg-data-max',
    name: 'باقة بيانات ١٠٠ جيجا',
    subtitle: 'سعة ضخمة للتحميل والملفات الكبيرة',
    durationHours: 720,
    durationLabel: '٣٠ يوماً · ١٠٠ جيجا',
    dataLimitGb: 100,
    speedMbps: 35,
    priceYer: 5500,
  },
];

export const YEMEN_WALLETS: WalletProvider[] = [
  {
    id: 'jawali',
    name: 'جوالي',
    shortTag: 'JAWALI',
    description: 'دفع فوري عبر محفظة جوالي الإلكترونية',
    accentHex: '#0D9488',
  },
  {
    id: 'onecash',
    name: 'ون كاش',
    shortTag: 'ONE CASH',
    description: 'سداد سريع وآمن عبر ون كاش',
    accentHex: '#B45309',
  },
  {
    id: 'cash',
    name: 'كاش',
    shortTag: 'CASH',
    description: 'الدفع المباشر برقم محفظة كاش',
    accentHex: '#1D4ED8',
  },
  {
    id: 'floosak',
    name: 'فلوسك',
    shortTag: 'FLOOSAK',
    description: 'شراء فوري من رصيد فلوسك',
    accentHex: '#047857',
  },
  {
    id: 'mfloos',
    name: 'إم فلوس',
    shortTag: 'M-FLOOS',
    description: 'محفظة الكريمي إم فلوس للخدمات الرقمية',
    accentHex: '#0B1D35',
  },
];

export const POS_OUTLETS: PosOutlet[] = [
  {
    id: 'pos-amal',
    name: 'بقالة الأمل',
    district: 'شارع حدة — جولة الرويشان',
    city: 'صنعاء',
    networkName: YEMEN_NETWORKS['صنعاء'],
  },
  {
    id: 'pos-nakheel',
    name: 'سوبرماركت النخيل',
    district: 'المنصورة — بلوك ٤',
    city: 'عدن',
    networkName: YEMEN_NETWORKS['عدن'],
  },
  {
    id: 'pos-nahda',
    name: 'بقالة النهضة',
    district: 'شارع جمال — وسط المدينة',
    city: 'تعز',
    networkName: YEMEN_NETWORKS['تعز'],
  },
  {
    id: 'pos-wadi',
    name: 'تموينات الوادي',
    district: 'منطقة فوة — الإرسال',
    city: 'حضرموت',
    networkName: YEMEN_NETWORKS['حضرموت'],
  },
];

export function createInitialVouchers(device: DeviceIdentity): Voucher[] {
  return [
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
      boundDeviceId: device.deviceId,
      boundMacAddress: device.macLabel,
      boundDeviceLabel: device.displayLabel,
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
      boundDeviceId: device.deviceId,
      boundMacAddress: device.macLabel,
      boundDeviceLabel: device.displayLabel,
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
      boundDeviceId: device.deviceId,
      boundMacAddress: device.macLabel,
      boundDeviceLabel: device.displayLabel,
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
}

export const INITIAL_VOUCHERS: Voucher[] = createInitialVouchers({
  deviceId: CURRENT_DEVICE_ID,
  macLabel: CURRENT_DEVICE_MAC,
  displayLabel: CURRENT_DEVICE_LABEL,
});
