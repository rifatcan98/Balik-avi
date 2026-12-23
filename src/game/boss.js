import { CONFIG } from '../config/game.js';

// Tek bir dev balık: canı, bitiş anı ve kimin ne kadar vurduğu.
export function createBoss({ activePlayers, now }) {
  const { durationMs, minHp, hpPerActivePlayer } = CONFIG.boss;
  const maxHp = Math.max(minHp, hpPerActivePlayer * activePlayers);
  const damageByUser = new Map();
  let hp = maxHp;

  // Yalnızca öldüren darbede true döner; ölü balığa vurulmaz.
  function hit(userId, name, damage) {
    if (hp <= 0) return false;
    const total = (damageByUser.get(userId)?.damage ?? 0) + damage;
    damageByUser.set(userId, { userId, name, damage: total });
    hp = Math.max(0, hp - damage);
    return hp === 0;
  }

  return {
    get hp() {
      return hp;
    },
    maxHp,
    endsAt: now + durationMs,
    hit,
    // En çok vuran başta.
    contributors: () => [...damageByUser.values()].sort((a, b) => b.damage - a.damage),
  };
}
