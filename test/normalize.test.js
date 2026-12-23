import test from 'node:test';
import assert from 'node:assert/strict';
import { normalize } from '../src/tiktok/normalize.js';

const user = { id: '7001', displayId: 'ayse_y', nickname: 'Ayşe' };
const base = { userId: '7001', name: 'Ayşe' };
const rose = { diamondCount: 1, type: 1 };
const big = { diamondCount: 500, type: 2 };

test('yorum, metniyle birlikte çevrilir', () => {
  assert.deepEqual(normalize('comment', { user, content: 'olta' }), { type: 'comment', ...base, text: 'olta' });
});

test('beğeni sayısı likes olur', () => {
  assert.deepEqual(normalize('like', { user, count: 15, total: '900' }), { type: 'like', ...base, likes: 15 });
});

test('takip ve paylaşım çevrilir', () => {
  assert.deepEqual(normalize('follow', { user }), { type: 'follow', ...base });
  assert.deepEqual(normalize('share', { user }), { type: 'share', ...base });
});

test('süren seri hediye sayılmaz, bitişte toplam jetonla bir kez gelir', () => {
  assert.equal(normalize('gift', { user, gift: rose, repeatCount: 3, repeatEnd: 0 }), null);
  assert.deepEqual(normalize('gift', { user, gift: rose, repeatCount: 7, repeatEnd: 1 }), {
    type: 'gift',
    ...base,
    coins: 7,
  });
});

test('seri olmayan hediye hemen sayılır', () => {
  assert.equal(normalize('gift', { user, gift: big, repeatCount: 1, repeatEnd: 0 }).coins, 500);
});

test('kimlik yoksa displayId kullanılır (boş ve "0" kimlik sayılmaz)', () => {
  for (const id of [undefined, '', '0']) {
    assert.equal(normalize('follow', { user: { ...user, id } }).userId, 'ayse_y');
  }
});

test('takma ad yoksa displayId ad olur', () => {
  assert.equal(normalize('follow', { user: { id: '1', displayId: 'veli' } }).name, 'veli');
});

test('eksik ya da bozuk olay null döner', () => {
  for (const data of [null, undefined, {}, 'x', 5, { user: null }, { user: {} }, { user: { id: '0', nickname: 'a' } }]) {
    for (const type of ['comment', 'like', 'follow', 'share', 'gift']) {
      assert.equal(normalize(type, data), null);
    }
  }
  assert.equal(normalize('like', { user }), null);
  assert.equal(normalize('like', { user, count: 'çok' }), null);
  assert.equal(normalize('gift', { user }), null);
  assert.equal(normalize('gift', { user, gift: { type: 2 }, repeatCount: 1 }), null);
  assert.equal(normalize('gift', { user, gift: big }), null);
  assert.equal(normalize('member', { user }), null);
});
