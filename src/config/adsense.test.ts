import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildAdSenseScriptSrc,
  getInFeedAdBreakIndex,
  isValidAdSenseSetup,
  readAdSenseConfig,
} from './adsense';

test('readAdSenseConfig extracts trimmed client and both slot IDs', () => {
  const cfg = readAdSenseConfig({
    VITE_ADSENSE_CLIENT_ID: ' ca-pub-1234567890123456 ',
    VITE_ADSENSE_SLOT_1: ' 1111111111 ',
    VITE_ADSENSE_SLOT_2: ' 2222222222 ',
  });

  assert.equal(cfg.clientId, 'ca-pub-1234567890123456');
  assert.equal(cfg.slotIds['below-top-3'], '1111111111');
  assert.equal(cfg.slotIds['between-remaining-rows'], '2222222222');
  assert.equal(isValidAdSenseSetup(cfg.clientId, cfg.slotIds['below-top-3']), true);
  assert.equal(
    buildAdSenseScriptSrc(cfg.clientId),
    'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-1234567890123456',
  );
});

test('isValidAdSenseSetup rejects missing or placeholder IDs', () => {
  assert.equal(isValidAdSenseSetup('', '1111111111'), false);
  assert.equal(isValidAdSenseSetup('ca-pub-1234567890123456', ''), false);
  assert.equal(isValidAdSenseSetup('invalid-id', '1111111111'), false);
});

test('getInFeedAdBreakIndex places the second banner between remaining candidate rows', () => {
  // With 3 remaining candidates (#4, #5, #6), index 1 places banner after #5 (2 before, 1 after)
  assert.equal(getInFeedAdBreakIndex(3), 1);
  // With 2 remaining candidates, places banner after first row
  assert.equal(getInFeedAdBreakIndex(2), 0);
  // With fewer than 2 remaining rows, cannot sit between rows
  assert.equal(getInFeedAdBreakIndex(1), -1);
});
