import { CONFIG } from '../config/game.js';

// Kelimenin herhangi bir yerinde (ayraçlarla bölünmüş olsa da) geçerse yasak.
const BANNED_PARTS = [
  'orospu', 'siktir', 'sikeyim', 'sikerim', 'sikiş', 'amına', 'yarrak', 'amcık', 'pezevenk', 'kahpe', 'fuck',
  'nigger', 'nigga', 'faggot', 'hitler', 'zenci', 'ermenidölü', 'yahudidölü', 'rumdölü', 'kürtdölü', 'arapdölü',
];
// Masum adlarda da geçen kısa heceler: yalnızca tek başına kelimeyse yasak.
const BANNED_WORDS = ['amk', 'aq', 'piç', 'göt', 'sik', 'ibne', 'nazi', 'heil', 'kike', 'kkk'];
const LOOKALIKE_DIGITS = { 0: 'o', 1: 'i', 3: 'e' };

// Aksanları siler (Türkçe harfler kalır) ve harfe benzeyen rakamları çevirir.
function fold(text) {
  return [...text]
    .map((char) => ('çğöşü'.includes(char) ? char : char.normalize('NFD').replace(/\p{M}/gu, '')))
    .join('')
    .replace(/[013]/g, (digit) => LOOKALIKE_DIGITS[digit]);
}

function isBanned(name) {
  // İki küçük harf dönüşümü: "SİKTİR" Türkçe kuralla, "SIKTIR" genel kuralla yakalanır.
  return [name.toLocaleLowerCase('tr'), name.toLowerCase()].map(fold).some((lower) => {
    const joined = lower.replace(/[^\p{L}]+/gu, '');
    return (
      BANNED_PARTS.some((part) => joined.includes(part)) ||
      lower.split(/[^\p{L}]+/u).some((word) => BANNED_WORDS.includes(word))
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
