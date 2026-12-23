import test from 'node:test';
import assert from 'node:assert/strict';
import { createEngine } from '../src/game/engine.js';
import { drawFrame, resetScene, showNotice } from '../src/public/draw.js';

const START = 1000;

// Çizim çağrılarını kaydeden sahte tuval.
function fakeCtx() {
  const calls = [];
  const fixed = {
    createLinearGradient: () => ({ addColorStop() {} }),
    measureText: (text) => ({ width: text.length * 20 }),
  };
  const ctx = new Proxy({}, {
    get: (_, key) => fixed[key] ?? ((...args) => calls.push([key, ...args])),
    set: () => true,
  });
  return { ctx, calls };
}

// Göldeki adlar ve zıpkın atan izleyici için kutlama karesini çizer.
function harpoonFrame(names, donor) {
  resetScene();
  const engine = createEngine({ now: START, random: () => 0 });
  for (const [userId, name] of names) engine.handle({ type: 'comment', userId, name, text: 'selam' }, START);
  const notice = engine.handle({ type: 'gift', ...donor, coins: 500 }, START).find(({ kind }) => kind === 'gift');
  const snapshot = { ...engine.snapshot(START), top: [] };
  snapshot.fishers = snapshot.fishers.filter(({ userId }) => names.some(([id]) => id === userId));
  showNotice(notice);
  const first = fakeCtx();
  drawFrame(first.ctx, snapshot, {}, START);
  const later = fakeCtx();
  drawFrame(later.ctx, snapshot, {}, START + 1000);
  return { first: first.calls, later: later.calls };
}

const has = (calls, ...expected) => calls.some((call) => expected.every((value, i) => call[i] === value));
// Yuva 12 ve 25. Hediye atan sıranın sonuna geçtiği için u1 ikinci yuvadadır.
const FIRST = [526, 974];
const SECOND = [122, 1400];

test('zıpkın, adı benzeyen başka balıkçıya yazılmaz', () => {
  const names = [['u1', 'Ayşe'], ['u2', 'Ayşe altın']];
  const { first, later } = harpoonFrame(names, { userId: 'u1', name: 'Ayşe' });
  assert.ok(has(first, 'translate', ...SECOND));
  assert.ok(!has(first, 'translate', ...FIRST));
  assert.ok(has(later, 'fillText', 'Ayşe'));
});

test('gölde görünmeyen bağışçının adı kutlamada yazılır', () => {
  const { later } = harpoonFrame([['u2', 'Veli']], { userId: 'u1', name: 'Ayşe' });
  assert.ok(has(later, 'fillText', 'Ayşe'));
});

test('addaki etki kelimeleri efekt üretmez', () => {
  resetScene();
  const engine = createEngine({ now: START, random: () => 0 });
  const [, notice] = engine.handle({ type: 'gift', userId: 'u1', name: 'zıpkın ağ nadir', coins: 1 }, START);
  showNotice(notice);
  const { ctx, calls } = fakeCtx();
  drawFrame(ctx, engine.snapshot(START), {}, START);
  drawFrame(ctx, engine.snapshot(START), {}, START + 1000);
  assert.ok(!has(calls, 'fillText', 'ALTIN ZIPKIN!'));
});
