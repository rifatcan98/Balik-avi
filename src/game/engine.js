import { CONFIG } from '../config/game.js';
import { sanitizeName } from './sanitize-name.js';

export function pickFish(random, hasBait) {
  const weightOf = (fish) => (hasBait ? fish.baitWeight : fish.weight);
  let roll = random() * CONFIG.fish.reduce((sum, fish) => sum + weightOf(fish), 0);
  for (const fish of CONFIG.fish) {
    roll -= weightOf(fish);
    if (roll < 0) return fish;
  }
  return CONFIG.fish.at(-1);
}

function extend(until, now, durationMs) {
  return Math.max(until, now) + durationMs;
}

function positiveInteger(value) {
  return Number.isFinite(value) && value >= 1 ? Math.floor(value) : 0;
}

export function createEngine({ now: startedAt, random }) {
  const players = new Map();
  // Ekrandaki balıkçılar; sıralama sessizlik sırasıdır (ilk kayıt en uzun süredir sessiz).
  const visible = new Map();
  // Kişi başı henüz atışa dönüşmemiş beğeniler (katılmamış izleyiciler dahil).
  const spareLikes = new Map();
  const nextBossAt = startedAt + CONFIG.bossIntervalMs;

  function touch(userId, name) {
    let player = players.get(userId);
    const isNew = !player;
    if (isNew) {
      player = { userId, score: 0, lastCastAt: -Infinity, boatUntil: 0, baitUntil: 0 };
      players.set(userId, player);
    }
    player.name = name;
    visible.delete(userId);
    if (visible.size >= CONFIG.maxVisibleFishers) {
      visible.delete(visible.keys().next().value);
    }
    visible.set(userId, player);
    return { player, isNew };
  }

  function cast(player, now) {
    const fish = pickFish(random, player.baitUntil > now);
    const multiplier = player.boatUntil > now ? CONFIG.gifts.boat.scoreMultiplier : 1;
    player.score += fish.points * multiplier;
    if (!fish.announce) return [];
    return [{ kind: 'catch', priority: 2, text: `${player.name} ${fish.label} tuttu!` }];
  }

  function castMany(player, now, count) {
    return Array.from({ length: count }, () => cast(player, now)).flat();
  }

  // Katılmamışsa göle ekler, sonra etkiyi uygular.
  function act(event, effect) {
    const { player, isNew } = touch(event.userId, sanitizeName(event.name));
    const notices = isNew
      ? [{ kind: 'join', priority: 1, text: `${player.name} göle katıldı!` }]
      : [];
    return [...notices, ...effect(player)];
  }

  function onComment(event, now) {
    return act(event, (player) => {
      const command = typeof event.text === 'string' ? event.text.trim().toLocaleLowerCase('tr') : '';
      if (command !== CONFIG.castCommand || now - player.lastCastAt < CONFIG.castCooldownMs) return [];
      player.lastCastAt = now;
      return cast(player, now);
    });
  }

  function onLike(event, now) {
    const likes = positiveInteger(event.likes);
    if (!likes) return [];
    const total = (spareLikes.get(event.userId) ?? 0) + likes;
    spareLikes.set(event.userId, total % CONFIG.likesPerCast);
    const casts = Math.min(Math.floor(total / CONFIG.likesPerCast), CONFIG.maxCastsPerLikeEvent);
    // Yeni izleyici ilk atışını kazanana kadar göle eklenmez.
    if (!casts && !players.has(event.userId)) return [];
    return act(event, (player) => castMany(player, now, casts));
  }

  function onFollowOrShare(event, now) {
    return act(event, (player) => {
      player.baitUntil = extend(player.baitUntil, now, CONFIG.shareBaitMs);
      return [];
    });
  }

  function giftNotice(player, effectText) {
    return { kind: 'gift', priority: 3, text: `${player.name} ${effectText}` };
  }

  // Dev balık darbesi (CONFIG.gifts.harpoon.bossDamage) buraya bağlanacak.
  function harpoon(player) {
    return [giftNotice(player, 'altın zıpkını fırlattı!')];
  }

  function onGift(event, now) {
    const coins = positiveInteger(event.coins);
    if (!coins) return [];
    const { bait, net, boat, harpoon: golden } = CONFIG.gifts;
    return act(event, (player) => {
      if (coins >= golden.minCoins) return harpoon(player);
      if (coins >= boat.minCoins) {
        player.boatUntil = extend(player.boatUntil, now, boat.durationMs);
        return [giftNotice(player, 'tekneye bindi, puanı iki katı!')];
      }
      if (coins >= net.minCoins) {
        const catches = castMany(player, now, net.casts);
        return [giftNotice(player, `ağ attı, ${net.casts} balık birden!`), ...catches];
      }
      player.baitUntil = extend(player.baitUntil, now, bait.durationMs);
      return [giftNotice(player, 'iyi yem aldı, sırada daha büyük balıklar!')];
    });
  }

  const handlers = new Map([
    ['comment', onComment],
    ['like', onLike],
    ['follow', onFollowOrShare],
    ['share', onFollowOrShare],
    ['gift', onGift],
  ]);

  function handle(event, now) {
    if (typeof event?.userId !== 'string' || !event.userId) return [];
    return handlers.get(event.type)?.(event, now) ?? [];
  }

  function tick() {
    return [];
  }

  function snapshot(now) {
    return {
      now,
      fishers: [...visible.values()].map(({ userId, name, boatUntil, baitUntil }) => ({
        userId,
        name,
        boatUntil,
        baitUntil,
      })),
      top: [...players.values()]
        .filter((player) => player.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, CONFIG.topCount)
        .map(({ name, score }) => ({ name, score })),
      boss: null,
      nextBossAt,
    };
  }

  return { handle, tick, snapshot };
}
