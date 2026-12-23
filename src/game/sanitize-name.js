import { CONFIG } from '../config/game.js';

// Kelimenin herhangi bir yerinde geçerse yasak.
const BANNED_PARTS = [
  'orospu', 'siktir', 'sikeyim', 'sikerim', 'sikiş', 'amına', 'yarrak', 'amcık', 'pezevenk', 'kahpe', 'fuck',
  'nigger', 'nigga', 'faggot', 'ermenidölü', 'yahudidölü', 'rumdölü', 'kürtdölü', 'arapdölü',
  'ermeni dölü', 'yahudi dölü', 'rum dölü', 'kürt dölü', 'arap dölü',
];
// Yalnızca kelime başında yasak: "Şehitler" masumdur.
const BANNED_STARTS = ['hitler'];
// Masum adlarda da geçen kısa heceler: yalnızca tek başına kelimeyse yasak.
const BANNED_WORDS = ['amk', 'aq', 'piç', 'göt', 'sik', 'ibne', 'zenci', 'nazi', 'heil', 'kike', 'kkk'];
const LOOKALIKE_DIGITS = { 0: 'o', 1: 'i', 3: 'e' };

// Aksanları siler (Türkçe harfler kalır) ve harfe benzeyen rakamları çevirir.
function fold(text) {
  return [...text]
    .map((char) => ('çğöşü'.includes(char) ? char : char.normalize('NFD').replace(/\p{M}/gu, '')))
    .join('')
    .replace(/[013]/g, (digit) => LOOKALIKE_DIGITS[digit]);
}

// Harf harf yazılanı ("o.r.o.s.p.u") birleştirir; diğer kelimeler ayrı kalır.
function wordsOf(text) {
  const words = [];
  let spelling = false;
  for (const token of text.split(/[^\p{L}]+/u).filter(Boolean)) {
    const single = token.length === 1;
    if (single && spelling) words[words.length - 1] += token;
    else words.push(token);
    spelling = single;
  }
  return words;
}

function isBanned(name) {
  // İki küçük harf dönüşümü: "SİKTİR" Türkçe kuralla, "SIKTIR" genel kuralla yakalanır.
  return [name.toLocaleLowerCase('tr'), name.toLowerCase()].map(fold).some((lower) => {
    const words = wordsOf(lower);
    const text = words.join(' ');
    return (
      BANNED_PARTS.some((part) => text.includes(part)) ||
      words.some((word) => BANNED_WORDS.includes(word) || BANNED_STARTS.some((start) => word.startsWith(start)))
    );
  });
}

export function sanitizeName(raw) {
  if (typeof raw !== 'string') return CONFIG.fallbackName;
  const clean = raw
    .normalize('NFKC')
    .replace(/\s+/g, ' ')
    // Kontrol, yön değiştirme, görünmez karakterler ve HTML ayraçları.
    .replace(/[\p{Cc}\p{Cf}\p{Cs}\p{Co}\p{Default_Ignorable_Code_Point}\u2800<>]/gu, '')
    // Üst üste binen birleştirme işaretleri satırın dışına taşar.
    .replace(/(\p{M}{2})\p{M}+/gu, '$1')
    .replace(/ {2,}/g, ' ')
    .trim();
  // Kısaltma yeni bir yasaklı kelime ortaya çıkarabilir; ikisi de denetlenir.
  const short = [...clean].slice(0, CONFIG.maxNameLength).join('').trimEnd();
  // Harf, rakam, noktalama ya da simge yoksa ad görünmez.
  if (!/[\p{L}\p{N}\p{P}\p{S}]/u.test(clean) || isBanned(clean) || isBanned(short)) return CONFIG.fallbackName;
  return short;
}
