export type VoucherStatus =
  | 'available'
  | 'activating'
  | 'active'
  | 'reserved'
  | 'used'
  | 'expired';

export type VoucherScope = 'wallet' | 'pos' | 'gift';

export type AppView = 'scan' | 'wallet' | 'buy' | 'pos';

export type WalletProviderId =
  | 'jawali'
  | 'onecash'
  | 'cash'
  | 'floosak'
  | 'mfloos';

export type YemenCity = 'صنعاء' | 'عدن' | 'تعز' | 'إب' | 'حضرموت';

export interface DeviceIdentity {
  deviceId: string;
  macLabel: string;
  displayLabel: string;
}

export interface WifiPackage {
  id: string;
  name: string;
  subtitle: string;
  durationHours: number;
  durationLabel: string;
  dataLimitGb: number;
  speedMbps: number;
  priceYer: number;
  popular?: boolean;
}

export interface WalletProvider {
  id: WalletProviderId;
  name: string;
  shortTag: string;
  description: string;
  accentHex: string;
}

export interface PosOutlet {
  id: string;
  name: string;
  district: string;
  city: YemenCity;
  networkName: string;
}

export interface Voucher {
  id: string;
  shortCode: string;
  qrPayload: string;
  packageId: string;
  packageName: string;
  city: YemenCity;
  networkName: string;
  priceYer: number;
  totalGb: number;
  remainingGb: number;
  totalMinutes: number;
  remainingMinutes: number;
  speedMbps: number;
  status: VoucherStatus;
  scope: VoucherScope;
  boundDeviceId: string | null;
  boundMacAddress: string | null;
  boundDeviceLabel: string | null;
  sourceLabel: string;
  paymentMethod?: string;
  recipientPhone?: string;
  createdAt: string;
  activatedAt?: string;
}

export type ActivationErrorCode =
  | 'EMPTY_CODE'
  | 'INVALID_CODE'
  | 'ALREADY_USED'
  | 'EXPIRED'
  | 'BOUND_OTHER_DEVICE'
  | 'ALREADY_ACTIVE'
  | 'RATE_LIMITED';

export interface ActivationResult {
  ok: boolean;
  errorCode?: ActivationErrorCode;
  message: string;
  voucher?: Voucher;
  vouchers: Voucher[];
}

export interface PosStats {
  totalGenerated: number;
  activeCount: number;
  availableOrReservedCount: number;
  usedOrExpiredCount: number;
  totalSalesYer: number;
  totalRemainingGb: number;
}
