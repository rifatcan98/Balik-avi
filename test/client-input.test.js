import assert from 'node:assert/strict';
import { test } from 'node:test';
import { drawFrame, resetScene, showNotice } from '../src/public/draw.js';
import { isPauseKey } from '../src/public/keys.js';

// Her çağrıyı kabul eden sahte tuval; yalnızca yazılan metinleri kaydeder.
function fakeContext() {
  const texts = [];
  const gradient = { addColorStop() {} };
  const methods = {
    fillText: (text) => texts.push(text),
    measureText: (text) => ({ width: text.length * 20 }),
    createLinearGradient: () => gradient,
  };
  const ctx = new Proxy({}, {
    get: (target, key) => methods[key] ?? target[key] ?? (() => {}),
  });
  return { ctx, texts };
}

// Duyuruyu işletip kutlamanın görüneceği kareyi çizer.
function textsAfter(notice, name) {
  resetScene();
  const fisher = { userId: 'u1', name, boatUntil: 0, baitUntil: 0 };
  const snapshot = { now: 0, fishers: [fisher], top: [], boss: null, nextBossAt: 1000 };
  const { ctx, texts } = fakeContext();
  showNotice(notice);
  drawFrame(ctx, snapshot, {}, 0);
  drawFrame(ctx, snapshot, {}, 1000);
  return texts;
}

test('izleyici adı zıpkın kutlamasını taklit edemez', () => {
  const texts = textsAfter({ kind: 'gift', effect: 'bait', priority: 3, text: 'zıpkını iyi yem aldı!' }, 'zıpkını');
  assert.ok(!texts.includes('ALTIN ZIPKIN!'));
});

test('zıpkın etkisi kutlamayı gösterir', () => {
  const texts = textsAfter({ kind: 'gift', effect: 'harpoon', priority: 3, text: 'Ali altın zıpkını fırlattı!' }, 'Ali');
  assert.ok(texts.includes('ALTIN ZIPKIN!'));
});

test('P duraklatır; Ctrl+P, Cmd+P, Alt+P ve basılı tutma duraklatmaz', () => {
  assert.ok(isPauseKey({ key: 'p' }));
  assert.ok(isPauseKey({ key: 'P' }));
  for (const modifier of ['ctrlKey', 'metaKey', 'altKey', 'repeat']) {
    assert.equal(isPauseKey({ key: 'p', [modifier]: true }), false, modifier);
  }
  assert.equal(isPauseKey({ key: 'a' }), false);
});
