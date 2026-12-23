import test from 'node:test';
import assert from 'node:assert/strict';
import { createAnnouncer } from '../src/game/announcer.js';
import { createEngine } from '../src/game/engine.js';

const START = 1000;
const HOWTO_AT = START + 180000;
const make = (random = () => 0) => createAnnouncer({ now: START, random });
const notice = (kind, priority, text = kind) => ({ kind, priority, text });
const join = (i) => notice('join', 1, `join${i}`);

function drain(announcer, from = START) {
  const texts = [];
  for (let now = from; announcer.size() > 0; now += 2500) texts.push(announcer.next(now).text);
  return texts;
}

test('yüksek öncelik önce, aynı öncelikte geliş sırası', () => {
  const announcer = make();
  announcer.push([join(1), notice('catch', 2, 'av'), notice('gift', 3, 'h1')]);
  announcer.push([notice('boss-start', 3, 'dev'), join(2)]);
  assert.deepEqual(drain(announcer), ['h1', 'dev', 'av', 'join1', 'join2']);
});

test('kuyruk en çok 10; dolunca en eski önemsiz atılır', () => {
  const announcer = make();
  for (let i = 0; i < 500; i += 1) announcer.push([join(i)]);
  assert.equal(announcer.size(), 10);
  announcer.push([notice('gift', 3, 'h1')]);
  assert.equal(announcer.size(), 10);
  assert.deepEqual(drain(announcer), ['h1', ...[491, 492, 493, 494, 495, 496, 497, 498, 499].map((i) => `join${i}`)]);
});

test('dolu kuyrukta önemsiz duyuru önemlilerin yerini almaz', () => {
  const announcer = make();
  for (let i = 0; i < 10; i += 1) announcer.push([notice('gift', 3, `h${i}`)]);
  announcer.push([join(1), notice('catch', 2)]);
  assert.deepEqual(drain(announcer), Array.from({ length: 10 }, (_, i) => `h${i}`));
});

test('duyurular arası en az 2500 ms', () => {
  const announcer = make();
  assert.equal(announcer.next(START), null);
  announcer.push([join(1), join(2)]);
  assert.equal(announcer.next(START).text, 'join1');
  assert.equal(announcer.next(START + 2499), null);
  assert.equal(announcer.size(), 1);
  assert.equal(announcer.next(START + 2500).text, 'join2');
});

test('howto en erken 180000 ms sonra ve 180000 ms aralıkla gelir', () => {
  const announcer = make();
  assert.equal(announcer.next(HOWTO_AT - 1), null);
  const first = announcer.next(HOWTO_AT);
  assert.deepEqual([first.kind, first.priority], ['howto', 1]);
  assert.equal(announcer.size(), 0);
  assert.equal(announcer.next(HOWTO_AT + 179999), null);
  assert.equal(announcer.next(HOWTO_AT + 180000).kind, 'howto');
});

test('howto yalnızca kuyruk boşken ve 2500 ms arayla gelir', () => {
  const announcer = make();
  announcer.push([join(1)]);
  assert.equal(announcer.next(HOWTO_AT).kind, 'join');
  assert.equal(announcer.next(HOWTO_AT + 2499), null);
  assert.equal(announcer.next(HOWTO_AT + 2500).kind, 'howto');
  announcer.push([join(2)]);
  assert.equal(announcer.next(HOWTO_AT + 4999), null);
});

test('howto cümleleri: en az 4 farklı, art arda aynısı yok, oynanışı anlatır, hediye yok', () => {
  for (const value of [0, 0.5, 0.999999]) {
    const announcer = make(() => value);
    const texts = Array.from({ length: 20 }, (_, i) => announcer.next(START + 180000 * (i + 1)).text);
    texts.slice(1).forEach((text, i) => assert.notEqual(text, texts[i]));
  }
  let seed = 0;
  const announcer = make(() => (seed = (seed + 0.37) % 1));
  const texts = new Set(
    Array.from({ length: 100 }, (_, i) => announcer.next(START + 180000 * (i + 1)).text),
  );
  assert.ok(texts.size >= 4);
  for (const text of texts) {
    assert.match(text, /yorum/i);
    assert.match(text, /katıl/i);
    assert.match(text, /"olta"/);
    assert.match(text, /beğeni/i);
    assert.doesNotMatch(text, /hediye|jeton|gönder|zıpkın|tekne/i);
  }
});

test('küçük hediye seli zıpkın ve dev balık duyurusunu düşürmez', () => {
  const engine = createEngine({ now: START, random: () => 0 });
  const announcer = make();
  const gift = (userId, coins) => ({ type: 'gift', userId, name: userId, coins });
  for (let i = 0; i < 20; i += 1) announcer.push(engine.handle(gift(`u${i}`, 1), START));
  announcer.push(engine.handle(gift('zengin', 500), START));
  announcer.push(engine.tick(START + 480000));
  for (let i = 20; i < 60; i += 1) announcer.push(engine.handle(gift(`u${i}`, 1), START + 480000));
  const [first, second] = [announcer.next(START), announcer.next(START + 2500)];
  assert.deepEqual([first.effect, second.kind], ['harpoon', 'boss-start']);
});
