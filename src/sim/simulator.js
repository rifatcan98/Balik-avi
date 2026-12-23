// Benzetim modu: TikTok yerine sahte izleyici olayları üretir.
import { CONFIG } from '../config/game.js';

const NAMES = ['Ayşe', 'Mehmet', 'Zeynep', 'Can', 'Elif', 'Burak', 'Defne', 'Emre', 'Ece', 'Kaan'];
const CHATTER = ['merhaba', 'selam', 'çok güzel', 'kolay gelsin'];
const CAST_SHARE = 0.8; // yorumların bu kadarı olta komutu

export function startSimulator({ onEvent, random = Math.random, intervalMs = CONFIG.sim.intervalMs }) {
  const { viewers, maxLikes, giftCoins, weights } = CONFIG.sim;
  const totalWeight = Object.values(weights).reduce((sum, weight) => sum + weight, 0);
  const pick = (list) => list[Math.floor(random() * list.length)];

  function pickType() {
    let roll = random() * totalWeight;
    return Object.keys(weights).find((type) => (roll -= weights[type]) < 0) ?? 'comment';
  }

  const extras = {
    comment: () => ({ text: random() < CAST_SHARE ? CONFIG.castCommand : pick(CHATTER) }),
    like: () => ({ likes: 1 + Math.floor(random() * maxLikes) }),
    gift: () => ({ coins: pick(giftCoins) }),
  };

  function emit() {
    const viewer = Math.floor(random() * viewers);
    const type = pickType();
    const name = `${NAMES[viewer % NAMES.length]} ${viewer + 1}`;
    try {
      onEvent({ type, userId: `sim-${viewer}`, name, ...extras[type]?.() });
    } catch (error) {
      console.warn(`Benzetim olayı işlenemedi (${type}): ${error?.message ?? error}`);
    }
  }

  const timer = setInterval(emit, intervalMs);
  return { stop: () => clearInterval(timer) };
}
