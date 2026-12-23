import test from 'node:test';
import assert from 'node:assert/strict';
import { createBoss } from '../src/game/boss.js';
import { createEngine } from '../src/game/engine.js';

const START = 1000;
const ARRIVAL = START + 480000;
const makeEngine = () => createEngine({ now: START, random: () => 0 });
const event = (type, userId, extra = {}) => ({ type, userId, name: userId, ...extra });
const comment = (userId, text = 'selam') => event('comment', userId, { text });
const gift = (userId, coins) => event('gift', userId, { coins });
const kinds = (notices) => notices.map((notice) => notice.kind);
const scores = (engine, now) =>
  Object.fromEntries(engine.snapshot(now).top.map(({ name, score }) => [name, score]));

function startBoss() {
  const engine = makeEngine();
  engine.tick(ARRIVAL);
  return engine;
}

test('createBoss can değeri, darbe ve katkıları tutar', () => {
  const boss = createBoss({ activePlayers: 0, now: START });
  assert.deepEqual([boss.hp, boss.maxHp, boss.endsAt], [20, 20, START + 60000]);
  assert.equal(boss.hit('u1', 'Ali', 5), false);
  assert.equal(boss.hit('u2', 'Veli', 9), false);
  assert.equal(boss.hp, 6);
  assert.equal(boss.hit('u1', 'Ali', 100), true);
  assert.equal(boss.hp, 0);
  assert.equal(boss.hit('u3', 'Can', 1), false);
  assert.deepEqual(boss.contributors(), [
    { userId: 'u1', name: 'Ali', damage: 105 },
    { userId: 'u2', name: 'Veli', damage: 9 },
  ]);
});

test('ilk dev balık 480000 ms sonra boss-start ile gelir', () => {
  const engine = makeEngine();
  assert.deepEqual(engine.tick(ARRIVAL - 1), []);
  assert.equal(engine.snapshot(ARRIVAL - 1).boss, null);
  const notices = engine.tick(ARRIVAL);
  assert.deepEqual(kinds(notices), ['boss-start']);
  assert.equal(notices[0].priority, 3);
  assert.deepEqual(engine.snapshot(ARRIVAL).boss, {
    hp: 20,
    maxHp: 20,
    endsAt: ARRIVAL + 60000,
    top: [],
  });
  assert.deepEqual(engine.tick(ARRIVAL + 1), []);
});

test('can, son 300000 ms içinde aktif oyuncu başına 5 darbedir', () => {
  const engine = makeEngine();
  for (let i = 0; i < 3; i += 1) engine.handle(comment(`eski${i}`), ARRIVAL - 300001);
  engine.handle(comment('u0'), ARRIVAL - 300000);
  for (let i = 1; i < 10; i += 1) engine.handle(comment(`u${i}`), ARRIVAL - 1000);
  engine.tick(ARRIVAL);
  assert.equal(engine.snapshot(ARRIVAL).boss.maxHp, 50);
});

test('her atış 1 darbedir', () => {
  const engine = startBoss();
  engine.handle(comment('u1', 'olta'), ARRIVAL + 1);
  assert.equal(engine.snapshot(ARRIVAL + 1).boss.hp, 19);
  engine.handle(event('like', 'u1', { likes: 100 }), ARRIVAL + 2);
  assert.equal(engine.snapshot(ARRIVAL + 2).boss.hp, 17);
  assert.deepEqual(engine.snapshot(ARRIVAL + 2).boss.top, ['u1']);
});

test('hediye jeton başına 2 darbe ekler, ağın atışları da sayılır', () => {
  const bait = startBoss();
  bait.handle(gift('u1', 3), ARRIVAL + 1);
  assert.equal(bait.snapshot(ARRIVAL + 1).boss.hp, 20 - 6);

  const net = makeEngine();
  for (let i = 0; i < 20; i += 1) net.handle(comment(`u${i}`), ARRIVAL - 1000);
  net.tick(ARRIVAL);
  net.handle(gift('u1', 10), ARRIVAL + 1);
  assert.equal(net.snapshot(ARRIVAL + 1).boss.hp, 100 - 20 - 5);
});

test('500+ zıpkın jeton darbesine ek 1000 darbe vurur', () => {
  const engine = makeEngine();
  for (let i = 0; i < 300; i += 1) engine.handle(comment(`u${i}`), ARRIVAL - 1000);
  engine.tick(ARRIVAL);
  engine.handle(gift('u1', 100), ARRIVAL + 1);
  assert.equal(engine.snapshot(ARRIVAL + 1).boss.hp, 1500 - 200);
  engine.handle(gift('u2', 500), ARRIVAL + 2);
  assert.equal(engine.snapshot(ARRIVAL + 2).boss, null);

  const big = makeEngine();
  for (let i = 0; i < 500; i += 1) big.handle(comment(`u${i}`), ARRIVAL - 1000);
  big.tick(ARRIVAL);
  big.handle(gift('u1', 500), ARRIVAL + 1);
  assert.equal(big.snapshot(ARRIVAL + 1).boss.hp, 2500 - 2000);
});

test('yakalanınca her katılan 10 puan alır, en çok katkı veren 3 ad duyurulur', () => {
  const engine = startBoss();
  engine.handle(comment('izleyen'), ARRIVAL + 1);
  engine.handle(comment('az', 'olta'), ARRIVAL + 1);
  engine.handle(gift('orta', 2), ARRIVAL + 2);
  engine.handle(gift('cok', 3), ARRIVAL + 3);
  const notices = engine.handle(gift('son', 5), ARRIVAL + 4);
  assert.deepEqual(kinds(notices), ['join', 'gift', 'boss-caught']);
  const caught = notices.at(-1);
  assert.equal(caught.priority, 3);
  assert.match(caught.text, /son, cok, orta/);
  assert.doesNotMatch(caught.text, /\baz\b/);
  assert.deepEqual(scores(engine, ARRIVAL + 4), { az: 11, orta: 10, cok: 10, son: 10 });
  assert.equal(engine.snapshot(ARRIVAL + 4).boss, null);
  assert.deepEqual(engine.tick(ARRIVAL + 60000), []);
});

test('60000 ms dolunca boss-escaped, ödül yok', () => {
  const engine = startBoss();
  engine.handle(comment('u1', 'olta'), ARRIVAL + 1);
  assert.deepEqual(engine.tick(ARRIVAL + 59999), []);
  const notices = engine.tick(ARRIVAL + 60000);
  assert.deepEqual(kinds(notices), ['boss-escaped']);
  assert.equal(notices[0].priority, 3);
  assert.equal(engine.snapshot(ARRIVAL + 60000).boss, null);
  assert.deepEqual(scores(engine, ARRIVAL + 60000), { u1: 1 });
});

test('süresi dolan dev balık tick gelmeden de vurulamaz', () => {
  const engine = startBoss();
  const notices = engine.handle(gift('u1', 500), ARRIVAL + 60000);
  assert.deepEqual(kinds(notices), ['join', 'gift']);
  assert.deepEqual(kinds(engine.tick(ARRIVAL + 60001)), ['boss-escaped']);
});

test('sonraki dev balık öncekinin gelişinden 480000 ms sonra gelir', () => {
  const engine = startBoss();
  assert.equal(engine.snapshot(ARRIVAL).nextBossAt, ARRIVAL + 480000);
  engine.handle(gift('u1', 500), ARRIVAL + 1);
  assert.deepEqual(engine.tick(ARRIVAL + 479999), []);
  assert.deepEqual(kinds(engine.tick(ARRIVAL + 480000)), ['boss-start']);
});

test('dev balık yokken zıpkın çökmez', () => {
  const engine = makeEngine();
  assert.deepEqual(kinds(engine.handle(gift('u1', 500), START)), ['join', 'gift']);
  assert.equal(engine.snapshot(START).boss, null);
});
