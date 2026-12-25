import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CURRENT_DEVICE_ID,
  INITIAL_VOUCHERS,
  POS_OUTLETS,
  WIFI_PACKAGES,
  YEMEN_WALLETS,
} from '../data/seedData';
import {
  activateVoucherInPool,
  checkManualRateLimit,
  computePosStats,
  computeVoucherDataUsage,
  disconnectActiveVoucher,
  evaluateHighUsageAlert,
  extractVoucherCode,
  generatePosBatch,
  getSmartRenewalSuggestion,
  HIGH_USAGE_ALERT_THRESHOLD,
  LOCKOUT_DURATION_MS,
  MAX_MANUAL_ATTEMPTS,
  normalizeDigits,
  paginateList,
  purchaseDigitalVoucher,
  recordManualFailure,
  tickActiveVoucherSession,
  validateYemeniMobile,
} from './voucherEngine';

test('normalizes Arabic-Indic digits and extracts code from QR payload', () => {
  assert.equal(normalizeDigits('٨٨٤٢١٠'), '884210');
  assert.equal(
    extractVoucherCode('MASHANET://V1?code=mn-4921&pkg=pkg-evening&city=صنعاء'),
    'MN-4921'
  );
  assert.equal(extractVoucherCode(' mn-٤٩٢١ '), 'MN-4921');
});

test('activates an available POS voucher via QR payload, promotes scope to wallet, and binds MAC/device', () => {
  const result = activateVoucherInPool(
    INITIAL_VOUCHERS,
    'MASHANET://V1?code=MN-4921&pkg=pkg-evening&city=صنعاء',
    {
      deviceId: CURRENT_DEVICE_ID,
      macLabel: '84:A9:3E:11:22:33',
      displayLabel: 'مرتبط بهذا الجهاز',
    }
  );

  assert.equal(result.ok, true);
  assert.equal(result.voucher?.shortCode, 'MN-4921');
  assert.equal(result.voucher?.status, 'active');
  assert.equal(result.voucher?.scope, 'wallet');
  assert.equal(result.voucher?.boundDeviceId, CURRENT_DEVICE_ID);
  assert.equal(result.voucher?.boundMacAddress, '84:A9:3E:11:22:33');
});

test('switching active voucher pauses previous active voucher as reserved', () => {
  const first = activateVoucherInPool(INITIAL_VOUCHERS, 'MN-4921', CURRENT_DEVICE_ID);
  assert.equal(first.ok, true);

  const second = activateVoucherInPool(first.vouchers, 'MN-7310', CURRENT_DEVICE_ID);
  assert.equal(second.ok, true);
  assert.equal(second.voucher?.shortCode, 'MN-7310');
  assert.equal(second.voucher?.status, 'active');

  const previous = second.vouchers.find((v) => v.shortCode === 'MN-4921');
  assert.equal(previous?.status, 'reserved');
});

test('prevents duplicate activation on used, expired, invalid, and foreign-device vouchers', () => {
  const usedRes = activateVoucherInPool(INITIAL_VOUCHERS, 'MN-1088', CURRENT_DEVICE_ID);
  assert.equal(usedRes.ok, false);
  assert.equal(usedRes.errorCode, 'ALREADY_USED');

  const expiredRes = activateVoucherInPool(INITIAL_VOUCHERS, 'MN-2044', CURRENT_DEVICE_ID);
  assert.equal(expiredRes.ok, false);
  assert.equal(expiredRes.errorCode, 'EXPIRED');

  const invalidRes = activateVoucherInPool(INITIAL_VOUCHERS, 'MN-9999', CURRENT_DEVICE_ID);
  assert.equal(invalidRes.ok, false);
  assert.equal(invalidRes.errorCode, 'INVALID_CODE');

  const activeFirst = activateVoucherInPool(INITIAL_VOUCHERS, 'MN-4921', 'OTHER-DEVICE');
  const conflictRes = activateVoucherInPool(activeFirst.vouchers, 'MN-4921', CURRENT_DEVICE_ID);
  assert.equal(conflictRes.ok, false);
  assert.equal(conflictRes.errorCode, 'BOUND_OTHER_DEVICE');
});

test('disconnecting active voucher moves it cleanly back to reserved', () => {
  const first = activateVoucherInPool(INITIAL_VOUCHERS, 'MN-4921', CURRENT_DEVICE_ID);
  const disconnected = disconnectActiveVoucher(first.vouchers, CURRENT_DEVICE_ID);
  const target = disconnected.find((v) => v.shortCode === 'MN-4921');
  assert.equal(target?.status, 'reserved');
});

test('purchasing digital voucher separates self wallet vs gift scope', () => {
  const pkg = WIFI_PACKAGES[1];
  const wallet = YEMEN_WALLETS[0];

  const selfPurchase = purchaseDigitalVoucher({
    vouchers: INITIAL_VOUCHERS,
    pkg,
    city: 'صنعاء',
    wallet,
    activateNow: true,
    seedOffset: 101,
  });

  assert.equal(selfPurchase.created.status, 'active');
  assert.equal(selfPurchase.created.scope, 'wallet');
  assert.equal(selfPurchase.created.boundDeviceId, CURRENT_DEVICE_ID);
  assert.ok(selfPurchase.created.qrPayload.includes('sig='));

  const giftPurchase = purchaseDigitalVoucher({
    vouchers: selfPurchase.vouchers,
    pkg,
    city: 'عدن',
    wallet,
    activateNow: true,
    recipientPhone: '٧٧١٢٣٤٥٦٧',
    seedOffset: 202,
  });

  assert.equal(giftPurchase.created.status, 'available');
  assert.equal(giftPurchase.created.scope, 'gift');
  assert.equal(giftPurchase.created.recipientPhone, '771234567');
  assert.equal(giftPurchase.created.boundDeviceId, null);
});

test('POS batch generation assigns pos scope and updates stats', () => {
  const beforeStats = computePosStats(INITIAL_VOUCHERS);
  const { batch, vouchers } = generatePosBatch({
    vouchers: INITIAL_VOUCHERS,
    outlet: POS_OUTLETS[0],
    pkg: WIFI_PACKAGES[0],
    count: 4,
    seedOffset: 500,
  });

  assert.equal(batch.length, 4);
  assert.equal(vouchers.length, INITIAL_VOUCHERS.length + 4);
  assert.ok(batch.every((v) => v.status === 'available' && v.scope === 'pos'));

  const afterStats = computePosStats(vouchers);
  assert.equal(afterStats.totalGenerated, beforeStats.totalGenerated + 4);
  assert.equal(afterStats.availableOrReservedCount, beforeStats.availableOrReservedCount + 4);
});

test('validates Yemeni mobile numbers across operators', () => {
  assert.equal(validateYemeniMobile('771234567').valid, true);
  assert.equal(validateYemeniMobile('+967 731 234 567').valid, true);
  assert.equal(validateYemeniMobile('٧٨٠١٢٣٤٥٦').valid, true);
  assert.equal(validateYemeniMobile('12345').valid, false);
  assert.equal(validateYemeniMobile('661234567').valid, false);
});

test('rate limits repeated failed manual code attempts and resets after lockout', () => {
  let state = { failedAttempts: 0, lockedUntilMs: 0 };
  const now = 100_000;

  for (let i = 0; i < MAX_MANUAL_ATTEMPTS; i++) {
    assert.equal(checkManualRateLimit(state, now).allowed, true);
    state = recordManualFailure(state, now);
  }

  const locked = checkManualRateLimit(state, now + 5_000);
  assert.equal(locked.allowed, false);
  assert.equal(locked.remainingSeconds, 25);

  const unlocked = checkManualRateLimit(state, now + LOCKOUT_DURATION_MS + 1);
  assert.equal(unlocked.allowed, true);
});

test('live session tick decrements remaining time/data and expires exhausted voucher', () => {
  const first = activateVoucherInPool(INITIAL_VOUCHERS, 'MN-4921', CURRENT_DEVICE_ID);
  const ticked = tickActiveVoucherSession(first.vouchers, CURRENT_DEVICE_ID, 1440, 0.5);
  assert.equal(ticked.exhaustedVoucher?.shortCode, 'MN-4921');
  assert.equal(ticked.exhaustedVoucher?.status, 'expired');
});

test('paginates voucher lists cleanly', () => {
  const items = Array.from({ length: 25 }, (_, i) => i + 1);
  const p1 = paginateList(items, 1, 10);
  assert.equal(p1.totalPages, 3);
  assert.equal(p1.items.length, 10);
  assert.equal(p1.items[0], 1);

  const p3 = paginateList(items, 3, 10);
  assert.equal(p3.items.length, 5);
  assert.equal(p3.items[0], 21);
});

test('computes remaining vs consumed GB breakdown for active voucher charts', () => {
  const partial = INITIAL_VOUCHERS.find((v) => v.shortCode === 'MN-7310')!;
  const usage = computeVoucherDataUsage(partial);
  assert.equal(usage.remainingGb, 16.4);
  assert.equal(usage.consumedGb, 3.6);
  assert.equal(usage.remainingPercent, 82);
  assert.equal(usage.consumedPercent, 18);

  const fresh = INITIAL_VOUCHERS.find((v) => v.shortCode === 'MN-4921')!;
  const freshUsage = computeVoucherDataUsage(fresh);
  assert.equal(freshUsage.remainingGb, 6);
  assert.equal(freshUsage.consumedGb, 0);
  assert.equal(freshUsage.remainingPercent, 100);
  assert.equal(freshUsage.consumedPercent, 0);
});

test('triggers smart 90% usage alert with renewal, upgrade, and healthy standby suggestions', () => {
  assert.equal(HIGH_USAGE_ALERT_THRESHOLD, 90);

  // Healthy active voucher (< 90%) does not trigger alert
  const healthyAct = activateVoucherInPool(INITIAL_VOUCHERS, 'MN-7310', CURRENT_DEVICE_ID);
  assert.equal(
    evaluateHighUsageAlert(healthyAct.voucher ?? null, { vouchers: healthyAct.vouchers }),
    null
  );

  // Activating MN-8840 (91% consumed) immediately produces a smart alert
  const lowAct = activateVoucherInPool(INITIAL_VOUCHERS, 'MN-8840', CURRENT_DEVICE_ID);
  const alert = evaluateHighUsageAlert(lowAct.voucher ?? null, {
    vouchers: lowAct.vouchers,
  });

  assert.ok(alert);
  assert.equal(alert.shortCode, 'MN-8840');
  assert.equal(alert.consumedPercent, 91);
  assert.equal(alert.samePackage?.id, 'pkg-evening');
  assert.equal(alert.upgradePackage?.id, 'pkg-weekly');
  assert.ok(alert.standbyVoucher);
  assert.notEqual(alert.standbyVoucher?.shortCode, 'MN-8840');

  // Dismissed voucher ID suppresses alert
  const suppressed = evaluateHighUsageAlert(lowAct.voucher ?? null, {
    dismissedVoucherIds: [lowAct.voucher!.id],
    vouchers: lowAct.vouchers,
  });
  assert.equal(suppressed, null);

  // Suggests upgrade properly and returns null upgrade for top-tier package
  const topPkgVoucher = {
    ...lowAct.voucher!,
    packageId: 'pkg-data-max',
    totalGb: 100,
    remainingGb: 5,
  };
  const topSuggestion = getSmartRenewalSuggestion(topPkgVoucher, WIFI_PACKAGES, []);
  assert.equal(topSuggestion.samePackage?.id, 'pkg-data-max');
  assert.equal(topSuggestion.upgradePackage, null);
});

test('live session tick emits highUsageAlert once when crossing 90% threshold', () => {
  // MN-4921 starts at 6 GB (0% consumed).
  const first = activateVoucherInPool(INITIAL_VOUCHERS, 'MN-4921', CURRENT_DEVICE_ID);

  // Consume 5.3 GB -> 0.7 GB left -> 88% consumed (below 90%)
  const step1 = tickActiveVoucherSession(first.vouchers, CURRENT_DEVICE_ID, 10, 5.3);
  assert.equal(step1.highUsageAlert, null);

  // Consume 0.15 GB -> 0.55 GB left -> 91% consumed (crosses 90%!)
  const step2 = tickActiveVoucherSession(step1.vouchers, CURRENT_DEVICE_ID, 10, 0.15);
  assert.ok(step2.highUsageAlert);
  assert.equal(step2.highUsageAlert.shortCode, 'MN-4921');
  assert.ok(step2.highUsageAlert.consumedPercent >= 90);

  // Subsequent tick while already >= 90% does not spam highUsageAlert again
  const step3 = tickActiveVoucherSession(step2.vouchers, CURRENT_DEVICE_ID, 5, 0.05);
  assert.equal(step3.highUsageAlert, null);
});


