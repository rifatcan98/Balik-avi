import { CONFIG } from '../config/game.js';
import { createBoss } from './boss.js';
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
  let nextBossAt = startedAt + CONFIG.bossIntervalMs;
  let boss = null;

  function touch(userId, name, now) {
    let player = players.get(userId);
    const isNew = !player;
    if (isNew) {
      player = { userId, score: 0, lastCastAt: -Infinity, boatUntil: 0, baitUntil: 0 };
      players.set(userId, player);
    }
    player.name = name;
    player.lastActiveAt = now;
    visible.delete(userId);
    if (visible.size >= CONFIG.maxVisibleFishers) {
      visible.delete(visible.keys().next().value);
    }
    visible.set(userId, player);
    return { player, isNew };
  }

  function topBossNames() {
    return boss.contributors().slice(0, CONFIG.boss.announceTop).map(({ name }) => name);
  }

  function bossNotice(kind, text) {
    // Seyrek ve önemli: küçük hediye seli kuyruktan düşürmesin.
    return { kind, priority: 4, text };
  }

  function catchBoss() {
    for (const { userId } of boss.contributors()) {
      players.get(userId).score += CONFIG.boss.reward;
    }
    const names = topBossNames().join(', ');
    boss = null;
    return [bossNotice('boss-caught', `Dev balık yakalandı! En çok vuranlar: ${names}`)];
  }

  // Dev balık yoksa ya da süresi dolduysa darbe boşa gider.
  function strike(player, damage, now) {
    if (!boss || now >= boss.endsAt) return [];
    return boss.hit(player.userId, player.name, damage) ? catchBoss() : [];
  }

  // Ekran, balıkçıyı metinden değil bu alanlardan tanır.
  function who({ userId, name }) {
    return { userId, name };
  }

  function cast(player, now) {
    const fish = pickFish(random, player.baitUntil > now);
    const multiplier = player.boatUntil > now ? CONFIG.gifts.boat.scoreMultiplier : 1;
    player.score += fish.points * multiplier;
    const notices = fish.announce
      ? [{ kind: 'catch', effect: fish.id, priority: 2, ...who(player), text: `${player.name} ${fish.label} tuttu!` }]
      : [];
    return [...notices, ...strike(player, CONFIG.boss.damagePerCast, now)];
  }

  function castMany(player, now, count) {
    return Array.from({ length: count }, () => cast(player, now)).flat();
  }

  // Katılmamışsa göle ekler, sonra etkiyi uygular.
  function act(event, now, effect) {
    const { player, isNew } = touch(event.userId, sanitizeName(event.name), now);
    const notices = isNew
      ? [{ kind: 'join', priority: 1, text: `${player.name} göle katıldı!` }]
      : [];
    return [...notices, ...effect(player)];
  }

  function onComment(event, now) {
    return act(event, now, (player) => {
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
    return act(event, now, (player) => castMany(player, now, casts));
  }

  function onFollowOrShare(event, now) {
    return act(event, now, (player) => {
      player.baitUntil = extend(player.baitUntil, now, CONFIG.shareBaitMs);
      return [];
    });
  }

  // effect çizim içindir; ekran etkisi izleyici adındaki kelimelerden tanınmaz.
  function giftNotice(player, effect, effectText) {
    const priority = effect === 'harpoon' ? 4 : 3;
    return { kind: 'gift', effect, priority, ...who(player), text: `${player.name} ${effectText}` };
  }

  // Zıpkın, her hediyenin jeton darbesine ek olarak büyük darbe vurur.
  function harpoon(player, now) {
    const notice = giftNotice(player, 'harpoon', 'altın zıpkını fırlattı!');
    return [notice, ...strike(player, CONFIG.gifts.harpoon.bossDamage, now)];
  }

  function applyGift(player, coins, now) {
    const { bait, net, boat, harpoon: golden } = CONFIG.gifts;
    if (coins >= golden.minCoins) return harpoon(player, now);
    if (coins >= boat.minCoins) {
      player.boatUntil = extend(player.boatUntil, now, boat.durationMs);
      return [giftNotice(player, 'boat', 'tekneye bindi, puanı ikiye katlandı!')];
    }
    if (coins >= net.minCoins) {
      const catches = castMany(player, now, net.casts);
      return [giftNotice(player, 'net', `ağ attı, ${net.casts} balık birden!`), ...catches];
    }
    player.baitUntil = extend(player.baitUntil, now, bait.durationMs);
    return [giftNotice(player, 'bait', 'iyi yem aldı!')];
  }

  function onGift(event, now) {
    const coins = positiveInteger(event.coins);
    if (!coins) return [];
    return act(event, now, (player) => {
      const notices = applyGift(player, coins, now);
      return [...notices, ...strike(player, coins * CONFIG.boss.damagePerCoin, now)];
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

  function activePlayerCount(now) {
    const since = now - CONFIG.boss.activeWindowMs;
    return [...players.values()].filter((player) => player.lastActiveAt >= since).length;
  }

  function tick(now) {
    const notices = [];
    if (boss && now >= boss.endsAt) {
      boss = null;
      notices.push(bossNotice('boss-escaped', 'Dev balık kaçtı!'));
    }
    if (!boss && now >= nextBossAt) {
      boss = createBoss({ activePlayers: activePlayerCount(now), now });
      nextBossAt = now + CONFIG.bossIntervalMs;
      notices.push(bossNotice('boss-start', 'Dev balık geldi! Hep birlikte yakalayın!'));
    }
    return notices;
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
      boss: boss && { hp: boss.hp, maxHp: boss.maxHp, endsAt: boss.endsAt, top: topBossNames() },
      nextBossAt,
    };
  }

  return { handle, tick, snapshot };
}
