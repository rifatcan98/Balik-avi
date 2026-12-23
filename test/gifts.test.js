import test from 'node:test';
import assert from 'node:assert/strict';
import { createEngine } from '../src/game/engine.js';

const START = 1000;
const makeEngine = (random = () => 0) => createEngine({ now: START, random });
const event = (type, extra = {}, userId = 'u1') => ({ type, userId, name: userId, ...extra });
const like = (likes, userId) => event('like', { likes }, userId);
const gift = (coins, userId) => event('gift', { coins }, userId);
const olta = () => event('comment', { text: 'olta' });
const scoreOf = (engine, now = START) => engine.snapshot(now).top[0]?.score ?? 0;
const fisherOf = (engine, now = START) => engine.snapshot(now).fishers[0];

test('49 beğeni atış yapmaz, 50. beğeni bir atış yapar', () => {
  const engine = makeEngine();
  assert.deepEqual(engine.handle(like(49), START), []);
  assert.deepEqual(engine.snapshot(START).fishers, []);
  const notices = engine.handle(like(1), START);
  assert.deepEqual(notices.map((notice) => notice.kind), ['join']);
  assert.equal(scoreOf(engine), 1);
});

test('beğeni kalanı kişi başına birikir', () => {
  const engine = makeEngine();
  engine.handle(like(30), START);
  engine.handle(like(30, 'u2'), START);
  assert.equal(scoreOf(engine), 0);
  engine.handle(like(30), START);
  assert.equal(scoreOf(engine), 1);
  engine.handle(like(40), START);
  assert.equal(scoreOf(engine), 2);
});

test('tek beğeni olayında en çok 5 atış yapılır', () => {
  const engine = makeEngine();
  engine.handle(like(100000), START);
  assert.equal(scoreOf(engine), 5);
  engine.handle(like(49), START);
  assert.equal(scoreOf(engine), 5);
});

test('beğeni atışı bekleme uygulamaz ve olta beklemesini başlatmaz', () => {
  const engine = makeEngine();
  engine.handle(like(50), START);
  engine.handle(like(50), START);
  engine.handle(olta(), START);
  assert.equal(scoreOf(engine), 3);
});

test('bozuk beğeni sayısı etkisizdir', () => {
  const engine = makeEngine();
  engine.handle(like(49), START);
  for (const likes of [undefined, 0, -50, NaN, Infinity, '50']) {
    assert.deepEqual(engine.handle(like(likes), START), []);
  }
  engine.handle(like(1), START);
  assert.equal(scoreOf(engine), 1);
});

test('takip ve paylaşım 120000 ms yem verir, süre üst üste eklenir', () => {
  const engine = makeEngine();
  const notices = engine.handle(event('follow'), START);
  assert.deepEqual(notices.map((notice) => notice.kind), ['join']);
  assert.equal(fisherOf(engine).baitUntil, START + 120000);
  engine.handle(event('share'), START + 1000);
  assert.equal(fisherOf(engine).baitUntil, START + 240000);
});

test('süresi dolmuş yem şimdiden başlar', () => {
  const engine = makeEngine();
  engine.handle(event('follow'), START);
  engine.handle(event('follow'), START + 500000);
  assert.equal(fisherOf(engine).baitUntil, START + 620000);
});

test('yem süresince iyi yem ağırlığı kullanılır, dolunca biter', () => {
  const engine = makeEngine(() => 0.3);
  engine.handle(event('follow'), START);
  engine.handle(olta(), START + 1);
  assert.equal(scoreOf(engine), 3);
  engine.handle(olta(), START + 120000);
  assert.equal(scoreOf(engine), 4);
});

test('hediye sınır değerleri doğru etkiyi verir', () => {
  const none = { bait: 0, boat: 0, score: 0 };
  const bait = { ...none, bait: START + 60000 };
  const net = { ...none, score: 5 };
  const boat = { ...none, boat: START + 300000 };
  const harpoon = none;
  const expected = [[1, bait], [9, bait], [10, net], [99, net], [100, boat], [499, boat], [500, harpoon], [5000, harpoon]];
  for (const [coins, effect] of expected) {
    const engine = makeEngine();
    const notices = engine.handle(gift(coins), START);
    const fisher = fisherOf(engine);
    assert.deepEqual(
      {
        bait: fisher.baitUntil,
        boat: fisher.boatUntil,
        score: scoreOf(engine),
      },
      effect,
      `${coins} jeton`,
    );
    assert.equal(notices[0].kind, 'join', `${coins} jeton`);
  }
});

test('zıpkın duyurusu öncelik 4, adı içerir ve hediye istemez', () => {
  const engine = makeEngine();
  engine.handle(event('comment'), START);
  const notices = engine.handle(gift(500), START);
  assert.equal(notices.length, 1);
  assert.equal(notices[0].priority, 4);
  assert.match(notices[0].text, /u1/);
  assert.doesNotMatch(notices[0].text, /gönder|hediye at/i);
});

test('her hediye basamağı adı ve etkiyi söyleyen tek bir duyuru (zıpkın 4, diğerleri 3) üretir', () => {
  const expected = [[1, /yem/], [10, /ağ/], [100, /tekne/], [500, /zıpkın/]];
  for (const [coins, effect] of expected) {
    const engine = makeEngine();
    engine.handle(event('comment'), START);
    const notices = engine.handle(gift(coins), START);
    const gifts = notices.filter((notice) => notice.kind === 'gift');
    assert.equal(gifts.length, 1, `${coins} jeton`);
    assert.equal(notices[0], gifts[0]);
    assert.equal(gifts[0].priority, coins >= 500 ? 4 : 3);
    assert.match(gifts[0].text, /u1/);
    assert.match(gifts[0].text, effect);
    assert.doesNotMatch(gifts[0].text, /gönder|hediye at|hediye yolla/i);
  }
});

test('tekne ve yem duyuru cümleleri', () => {
  const engine = makeEngine();
  engine.handle(event('comment'), START);
  assert.equal(engine.handle(gift(100), START)[0].text, 'u1 tekneye bindi, puanı ikiye katlandı!');
  assert.equal(engine.handle(gift(1), START)[0].text, 'u1 iyi yem aldı!');
});

test('teknede puan iki katıdır ve süre dolunca biter', () => {
  const engine = makeEngine();
  engine.handle(gift(100), START);
  engine.handle(olta(), START + 1);
  assert.equal(scoreOf(engine), 2);
  engine.handle(like(50), START + 10000);
  assert.equal(scoreOf(engine), 4);
  engine.handle(olta(), START + 300000);
  assert.equal(scoreOf(engine), 5);
});

test('aynı türden hediye süreleri üst üste eklenir', () => {
  const engine = makeEngine();
  engine.handle(gift(100), START);
  engine.handle(gift(100), START + 1);
  engine.handle(gift(1), START + 2);
  engine.handle(gift(1), START + 3);
  assert.equal(fisherOf(engine).boatUntil, START + 600000);
  assert.equal(fisherOf(engine).baitUntil, START + 2 + 120000);
});

test('geçersiz jeton değeri etkisizdir', () => {
  const engine = makeEngine();
  for (const coins of [undefined, 0, -100, NaN, Infinity, '500']) {
    assert.deepEqual(engine.handle(gift(coins), START), []);
  }
  assert.deepEqual(engine.snapshot(START).fishers, []);
});

test('bilinmeyen tür ve kullanıcısız olay yok sayılır', () => {
  const engine = makeEngine();
  for (const bad of [event('toString'), event('member'), { type: 'gift', coins: 500 }, like(500, '')]) {
    assert.deepEqual(engine.handle(bad, START), []);
  }
  assert.deepEqual(engine.snapshot(START).fishers, []);
});
