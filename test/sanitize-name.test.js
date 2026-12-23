import test from 'node:test';
import assert from 'node:assert/strict';
import { sanitizeName } from '../src/game/sanitize-name.js';

test('baştaki ve sondaki boşlukları atar', () => {
  assert.equal(sanitizeName('  Ali  '), 'Ali');
});

test('uzun adı 16 kod noktasına indirir, emojiyi bölmez', () => {
  assert.equal([...sanitizeName('a'.repeat(30))].length, 16);
  assert.equal(sanitizeName('🐟'.repeat(30)), '🐟'.repeat(16));
});

test('yön değiştiren ve kontrol karakterlerini atar', () => {
  assert.equal(sanitizeName('\u202Eabc'), 'abc');
  assert.equal(sanitizeName('a\u0000b\u200Bc\u2066'), 'abc');
  assert.equal(sanitizeName('Ali\n\tVeli'), 'Ali Veli');
});

test('HTML açılı ayraçları kalmaz', () => {
  assert.doesNotMatch(sanitizeName('<b>x</b>'), /[<>]/);
});

test('boş, metin olmayan ya da yasaklı ad "Balıkçı" olur', () => {
  for (const raw of ['', '   ', '\u202E', null, undefined, 42, {}]) {
    assert.equal(sanitizeName(raw), 'Balıkçı', String(raw));
  }
  for (const raw of ['orospu', 'OROSPU', 'SİKTİR git', 'SIKTIR', 'x_amk_x', 'PİÇ', 'o\u200Brospu', 'ｆｕｃｋ']) {
    assert.equal(sanitizeName(raw), 'Balıkçı', raw);
  }
});

test('içinde kısa yasaklı hece geçen masum ad korunur', () => {
  for (const raw of ['Klasik Ali', 'Götürk', 'Işık', 'Aqua']) {
    assert.equal(sanitizeName(raw), raw);
  }
});

test('görünmeyen karakterlerden oluşan ad "Balıkçı" olur', () => {
  for (const raw of ['\u3164\u3164', '\u115F', '\u2800\u2800', '\uFE0F\uFE0F', '\u0301\u0301']) {
    assert.equal(sanitizeName(raw), 'Balıkçı', JSON.stringify(raw));
  }
  assert.equal(sanitizeName('A\u3164li\u2800'), 'Ali');
});

test('üst üste binen birleştirme işaretleri en çok 2 kalır', () => {
  assert.equal(sanitizeName(`x${'\u0302'.repeat(10)}y`), 'x\u0302\u0302y');
});

test('küfür ve nefret söylemi aksan, rakam ve ayraçla gizlenemez', () => {
  for (const raw of [
    'amına koyayım', 'ananı sikerim', 'sikiş', 'o.r.o.s.p.u', 'o r o s p u', '0r0spu', 'oróspu', 'ÔRÓSPÛ',
    'nigger', 'N1GG3R', 'zenci', 'ermeni dölü', 'hitler', 'HITLER', 'h.i.t.l.e.r', 'nazi',
  ]) {
    assert.equal(sanitizeName(raw), 'Balıkçı', raw);
  }
});

test('kısaltınca ortaya çıkan yasaklı kelime gösterilmez', () => {
  assert.equal(sanitizeName('aaaaaaaaaaaa amkoyu'), 'Balıkçı');
});

test('Türkçe harfli ve benzer yazılışlı masum adlar korunur', () => {
  for (const raw of [
    'Sıla', 'Işık', 'Amine', 'Şamil', 'Nazife', 'Sıkı Can', 'José', 'Ali 1903', 'Şehitler Ölmez', 'Şehitlerimiz',
    'Sezen Cihan', 'Sezen Cinel', 'Özen Cingöz', 'Zencirci', 'Klasik Erim', 'Klasik İş',
  ]) {
    assert.equal(sanitizeName(raw), raw);
  }
});
