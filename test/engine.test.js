import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config/game.js';
import { createEngine, pickFish } from '../src/game/engine.js';

const START = 1000;
const makeEngine = (random = () => 0) => createEngine({ now: START, random });
const comment = (userId, text = 'selam', name = userId) => ({ type: 'comment', userId, name, text });
const scoreOf = (engine, name, now) =>
  engine.snapshot(now).top.find((entry) => entry.name === name)?.score ?? 0;

test('ilk yorum balıkçı ekler ve bir kez join duyurur', () => {
  const engine = makeEngine();
  const notices = engine.handle(comment('u1', 'gizli yorum', 'Ali'), START);
  assert.equal(notices.length, 1);
  assert.equal(notices[0].kind, 'join');
  assert.equal(notices[0].priority, 1);
  assert.match(notices[0].text, /Ali/);
  assert.doesNotMatch(notices[0].text, /gizli yorum/);
  assert.deepEqual(engine.handle(comment('u1', 'selam', 'Ali'), START + 1), []);
  assert.deepEqual(engine.snapshot(START + 1).fishers, [
    { userId: 'u1', name: 'Ali', boatUntil: 0, baitUntil: 0 },
  ]);
});

test('motor her adı temizler', () => {
  const engine = makeEngine();
  const [notice] = engine.handle(comment('u1', 'olta', '\u202E<Ali>'), START);
  assert.doesNotMatch(notice.text, /[<>\u202E]/);
  assert.equal(engine.snapshot(START).fishers[0].name, 'Ali');
  assert.equal(engine.snapshot(START).top[0].name, 'Ali');
});

test('bozuk olay yok sayılır', () => {
  const engine = makeEngine();
  for (const event of [null, undefined, {}, { type: 'comment' }, { type: 'comment', userId: '' }]) {
    assert.deepEqual(engine.handle(event, START), []);
  }
  engine.handle({ type: 'comment', userId: 'u1' }, START);
  assert.equal(engine.snapshot(START).fishers[0].name, 'Balıkçı');
});

test('olta yorumu puan ekler, 8000 ms bekleme vardır', () => {
  const engine = makeEngine();
  engine.handle(comment('u1', ' OLTA '), START);
  assert.equal(scoreOf(engine, 'u1', START), 1);
  engine.handle(comment('u1', 'olta'), START + 7999);
  assert.equal(scoreOf(engine, 'u1', START + 7999), 1);
  engine.handle(comment('u1', 'olta'), START + 8000);
  assert.equal(scoreOf(engine, 'u1', START + 8000), 2);
});

test('yalnızca büyük ve nadir av duyurulur', () => {
  const expected = [
    [0, 1, null],
    [0.65, 3, null],
    [0.95, 8, 'catch'],
    [0.99, 20, 'catch'],
  ];
  for (const [roll, points, kind] of expected) {
    const engine = makeEngine(() => roll);
    engine.handle(comment('u1'), START);
    const notices = engine.handle(comment('u1', 'olta'), START + 1);
    assert.equal(scoreOf(engine, 'u1', START + 1), points);
    assert.equal(notices[0]?.kind ?? null, kind);
    if (kind) assert.equal(notices[0].priority, 2);
  }
});

test('pickFish normal ve iyi yem ağırlıklarını kullanır', () => {
  assert.equal(pickFish(() => 0.59, false).id, 'small');
  assert.equal(pickFish(() => 0.6, false).id, 'medium');
  assert.equal(pickFish(() => 0.29, true).id, 'small');
  assert.equal(pickFish(() => 0.3, true).id, 'medium');
  assert.equal(pickFish(() => 0.7, true).id, 'big');
  assert.equal(pickFish(() => 0.94, true).id, 'rare');
});

test('31. oyuncuda en uzun süredir sessiz olan çıkar, puanı korunur', () => {
  const engine = makeEngine();
  engine.handle(comment('u0', 'olta'), START);
  engine.handle(comment('u1', 'olta'), START + 1);
  for (let i = 2; i < CONFIG.maxVisibleFishers; i += 1) {
    engine.handle(comment(`u${i}`), START + i);
  }
  engine.handle(comment('u0'), START + 100);
  engine.handle(comment('u30'), START + 101);
  const ids = engine.snapshot(START + 101).fishers.map((fisher) => fisher.userId);
  assert.equal(ids.length, 30);
  assert.ok(!ids.includes('u1'));
  assert.ok(ids.includes('u0') && ids.includes('u30'));
  assert.equal(scoreOf(engine, 'u1', START + 101), 1);

  assert.deepEqual(engine.handle(comment('u1'), START + 102), []);
  const after = engine.snapshot(START + 102).fishers.map((fisher) => fisher.userId);
  assert.equal(after.length, 30);
  assert.ok(after.includes('u1'));
});

test('top en çok 5 kayıt, puana göre azalan', () => {
  const rolls = [0, 0.65, 0.95, 0.99, 0, 0.65, 0.95];
  const engine = makeEngine(() => rolls.shift());
  for (let i = 0; i < 7; i += 1) engine.handle(comment(`u${i}`, 'olta'), START + i);
  engine.handle(comment('izleyici'), START + 10);
  assert.deepEqual(engine.snapshot(START + 10).top.map((entry) => entry.score), [20, 8, 8, 3, 3]);
});

test('başlangıç anlık görüntüsü ve tick', () => {
  const engine = makeEngine();
  assert.deepEqual(engine.tick(START + 1), []);
  assert.deepEqual(engine.snapshot(START + 1), {
    now: START + 1,
    fishers: [],
    top: [],
    boss: null,
    nextBossAt: START + 480000,
  });
});

test('duyuru etkisi addan değil oyundan gelir', () => {
  const engine = makeEngine(() => 0.99);
  const [, caught] = engine.handle(comment('u1', 'olta', 'Ali'), START);
  assert.equal(caught.effect, 'rare');
  const gift = (coins) =>
    engine.handle({ type: 'gift', userId: 'u1', name: 'zıpkını', coins }, START)[0].effect;
  assert.deepEqual([1, 10, 100, 500].map(gift), ['bait', 'net', 'boat', 'harpoon']);
});

test('catch ve gift duyuruları balıkçının userId ve adını taşır', () => {
  const engine = makeEngine(() => 0.99);
  const notices = engine.handle({ type: 'gift', userId: 'u1', name: ' Ali ', coins: 10 }, START);
  const tagged = notices.filter(({ kind }) => kind === 'gift' || kind === 'catch');
  assert.equal(tagged.length, 6);
  for (const { userId, name } of tagged) assert.deepEqual([userId, name], ['u1', 'Ali']);
});
