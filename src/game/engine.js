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

export function createEngine({ now: startedAt, random }) {
  const players = new Map();
  // Ekrandaki balıkçılar; sıralama sessizlik sırasıdır (ilk kayıt en uzun süredir sessiz).
  const visible = new Map();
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
    player.score += fish.points;
    if (!fish.announce) return [];
    return [{ kind: 'catch', priority: 2, text: `${player.name} ${fish.label} tuttu!` }];
  }

  function handle(event, now) {
    if (event?.type !== 'comment' || typeof event.userId !== 'string' || !event.userId) return [];
    const { player, isNew } = touch(event.userId, sanitizeName(event.name));
    const notices = isNew
      ? [{ kind: 'join', priority: 1, text: `${player.name} göle katıldı!` }]
      : [];
    const command = typeof event.text === 'string' ? event.text.trim().toLocaleLowerCase('tr') : '';
    if (command === CONFIG.castCommand && now - player.lastCastAt >= CONFIG.castCooldownMs) {
      player.lastCastAt = now;
      notices.push(...cast(player, now));
    }
    return notices;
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
