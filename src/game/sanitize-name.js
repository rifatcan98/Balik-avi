import { CONFIG } from '../config/game.js';

// Kelimenin herhangi bir yerinde geçerse yasak.
const BANNED_PARTS = ['orospu', 'siktir', 'sikeyim', 'yarrak', 'amcık', 'pezevenk', 'kahpe', 'fuck'];
// Masum adlarda da geçen kısa heceler: yalnızca tek başına kelimeyse yasak.
const BANNED_WORDS = ['amk', 'aq', 'piç', 'göt', 'sik', 'ibne'];

function isBanned(name) {
  // İki küçük harf dönüşümü: "SİKTİR" Türkçe kuralla, "SIKTIR" genel kuralla yakalanır.
  return [name.toLocaleLowerCase('tr'), name.toLowerCase()].some(
    (lower) =>
      BANNED_PARTS.some((part) => lower.includes(part)) ||
      lower.split(/[^\p{L}]+/u).some((word) => BANNED_WORDS.includes(word)),
  );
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
  // Harf, rakam, noktalama ya da simge yoksa ad görünmez.
  if (!/[\p{L}\p{N}\p{P}\p{S}]/u.test(clean) || isBanned(clean)) return CONFIG.fallbackName;
  return [...clean].slice(0, CONFIG.maxNameLength).join('').trimEnd();
}
