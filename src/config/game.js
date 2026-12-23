// Tüm oyun sayıları burada durur.
export const CONFIG = {
  maxNameLength: 16,
  fallbackName: 'Balıkçı',
  maxVisibleFishers: 30,
  castCommand: 'olta',
  castCooldownMs: 8000,
  topCount: 5,
  bossIntervalMs: 480000,
  boss: {
    durationMs: 60000,
    minHp: 20,
    hpPerActivePlayer: 5,
    activeWindowMs: 300000,
    damagePerCast: 1,
    damagePerCoin: 2, // dev balık varken her hediye
    reward: 10, // yakalanınca her katılana puan
    announceTop: 3,
  },
  // Benzetim modu: her aralıkta bir sahte olay; weight olay türünün sıklığıdır.
  sim: {
    intervalMs: 700,
    viewers: 40,
    maxLikes: 80,
    giftCoins: [1, 1, 1, 5, 10, 30, 100, 500],
    weights: { comment: 60, like: 25, follow: 5, share: 4, gift: 6 },
  },
  likesPerCast: 50,
  maxCastsPerLikeEvent: 5,
  shareBaitMs: 120000, // takip ve paylaşım
  announcer: {
    maxQueue: 10,
    minGapMs: 2500,
    howtoIntervalMs: 180000,
  },
  // Hediye basamakları: jeton değeri en az minCoins olan en yüksek basamak uygulanır.
  gifts: {
    bait: { minCoins: 1, durationMs: 60000 },
    net: { minCoins: 10, casts: 5 },
    boat: { minCoins: 100, durationMs: 300000, scoreMultiplier: 2 },
    harpoon: { minCoins: 500, bossDamage: 1000 },
  },
  // weight: normal yem, baitWeight: iyi yem. announce: av duyurulur.
  fish: [
    { id: 'small', label: 'küçük balık', points: 1, weight: 60, baitWeight: 30, announce: false },
    { id: 'medium', label: 'orta balık', points: 3, weight: 28, baitWeight: 40, announce: false },
    { id: 'big', label: 'büyük balık', points: 8, weight: 10, baitWeight: 24, announce: true },
    { id: 'rare', label: 'nadir balık', points: 20, weight: 2, baitWeight: 6, announce: true },
  ],
};
