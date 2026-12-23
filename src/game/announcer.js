import { CONFIG } from '../config/game.js';

const { castCommand, likesPerCast } = CONFIG;

const HOWTO_TEXTS = [
  `Yorum yaz, göle katıl! "${castCommand}" yazarsan oltanı atarsın; her ${likesPerCast} beğeni de olta atar.`,
  `Oynamak kolay: bir yorumla katıl, "${castCommand}" yazıp balık tut. Beğeni yaptıkça oltan kendiliğinden atılır.`,
  `Sen de gel! İlk yorumunla göle katılırsın. "${castCommand}" yaz ya da ${likesPerCast} beğeni yap, oltan suya insin.`,
  `Balık tutmak için "${castCommand}" yaz. Herhangi bir yorumla göle katılırsın, beğenilerin de olta attırır.`,
  `Göle katılmak için yorum yazman yeter. Olta atmanın yolu "${castCommand}" yazmak; beğeni de olta atar.`,
];

// Sunucu karakterin söz sırası: öncelikli duyuru önce, sıra dolunca önemsizler atılır.
export function createAnnouncer({ now: startedAt, random }) {
  const { maxQueue, minGapMs, howtoIntervalMs } = CONFIG.announcer;
  // Öncelik sırasında; aynı öncelikte geliş sırası.
  const queue = [];
  let lastSpokenAt = -Infinity;
  let lastHowtoAt = startedAt;
  let lastHowtoIndex = -1;

  function add(notice) {
    const index = queue.findIndex((queued) => queued.priority < notice.priority);
    queue.splice(index < 0 ? queue.length : index, 0, notice);
    if (queue.length <= maxQueue) return;
    // En düşük önceliğin en eskisi atılır.
    const lowest = queue.at(-1).priority;
    queue.splice(queue.findIndex((queued) => queued.priority === lowest), 1);
  }

  // Bir öncekinden farklı bir cümle seçer.
  function howto() {
    const first = lastHowtoIndex < 0;
    let index = Math.floor(random() * (HOWTO_TEXTS.length - (first ? 0 : 1)));
    if (!first && index >= lastHowtoIndex) index += 1;
    lastHowtoIndex = index;
    return { kind: 'howto', priority: 1, text: HOWTO_TEXTS[index] };
  }

  function push(notices) {
    notices.forEach(add);
  }

  function next(now) {
    if (now - lastSpokenAt < minGapMs) return null;
    let notice = queue.shift();
    if (!notice) {
      if (now - lastHowtoAt < howtoIntervalMs) return null;
      lastHowtoAt = now;
      notice = howto();
    }
    lastSpokenAt = now;
    return notice;
  }

  return { push, next, size: () => queue.length };
}
