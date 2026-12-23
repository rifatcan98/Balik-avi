// Sahneyi 1080x1920 tuvale çizer. Zamanlar oyun zamanıdır (ms): duraklatınca sahne de donar.
// sprites içinde görsel varsa o kullanılır, yoksa kodla çizilir.
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const SPRITE_NAMES = [
  'lake', 'fisher', 'fish-small', 'fish-medium', 'fish-big', 'fish-rare',
  'boss', 'boat', 'net', 'harpoon', 'host',
];

const HORIZON = 560;
const PANEL_TOP = 1500;
const COLUMNS = 5;
const ROWS = 6;
const COLUMN_WIDTH = WIDTH / COLUMNS;
const FIRST_ROW_Y = 690;
const ROW_HEIGHT = 142;
const FONT = '"Segoe UI", "Helvetica Neue", Arial, sans-serif';
const NOTICE_MS = 6000;
const EFFECT_MS = { jump: 1600, splash: 900, net: 1800, harpoon: 1300, celebrate: 4500 };
const MAX_EFFECTS = 40;
const AMBIENT_JUMP_MS = 1700;
const COATS = ['#e4572e', '#17a398', '#8e5ccf', '#f2a541', '#d6336c', '#3b82c4', '#5a9e3f'];
const FISH_LOOK = {
  'fish-small': { length: 70, color: '#9fd3ff' },
  'fish-medium': { length: 100, color: '#ffb257' },
  'fish-big': { length: 150, color: '#5fd17a' },
  'fish-rare': { length: 130, color: '#ffd93d' },
};

let slots = new Map(); // userId -> göldeki yer
let effects = [];
let notice = null; // { text, at }
let bossView = null; // { hp, hitAt }
let pendingNotices = [];
let started = false;

export function resetScene() {
  slots = new Map();
  effects = [];
  notice = null;
  bossView = null;
  pendingNotices = [];
  started = false;
}

// Duyuru bir sonraki karede, oyun zamanı ve balıkçı yerleri bilinirken işlenir.
export function showNotice(next) {
  pendingNotices.push(next);
  pendingNotices = pendingNotices.slice(-5);
}

// Sabit sayıdan 0..1 arası "rastgele": sahne her karede aynı kalır.
function noise(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function hash(text) {
  let h = 0;
  for (const char of text) h = (h * 31 + char.codePointAt(0)) | 0;
  return Math.abs(h);
}

function ellipse(ctx, x, y, rx, ry, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function polygon(ctx, points, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fill();
}

function box(ctx, x, y, w, h, radius, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fill();
}

// Adlar yalnızca fillText ile yazılır.
function label(ctx, text, x, y, { size = 36, color = '#fff', align = 'center', width, outline = true } = {}) {
  ctx.font = `bold ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  if (outline) {
    ctx.lineJoin = 'round';
    ctx.lineWidth = size / 5;
    ctx.strokeStyle = 'rgba(6, 24, 48, 0.85)';
    ctx.strokeText(text, x, y, width);
  }
  ctx.fillStyle = color;
  ctx.fillText(text, x, y, width);
}

// Görsel varsa ortalayıp oranını koruyarak çizer.
function sprite(ctx, image, x, y, width) {
  if (!image) return false;
  const height = (width * image.height) / image.width;
  ctx.drawImage(image, x - width / 2, y - height / 2, width, height);
  return true;
}

function drawSky(ctx, now, angry) {
  const sky = ctx.createLinearGradient(0, 0, 0, HORIZON);
  sky.addColorStop(0, angry ? '#1b1035' : '#2a5ca8');
  sky.addColorStop(0.65, angry ? '#5b1f4a' : '#7fb8e6');
  sky.addColorStop(1, angry ? '#c4523c' : '#ffd9a0');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, WIDTH, HORIZON);
  ellipse(ctx, 900, 360, 120, 120, 'rgba(255, 236, 170, 0.25)');
  ellipse(ctx, 900, 360, 70, 70, angry ? '#ff8a5c' : '#fff2b0');
  for (let i = 0; i < 4; i += 1) {
    const x = ((noise(i) * 1400 + now * (0.008 + i * 0.002)) % 1400) - 160;
    const y = 190 + i * 65;
    const color = angry ? 'rgba(40, 20, 50, 0.55)' : 'rgba(255, 255, 255, 0.55)';
    ellipse(ctx, x, y, 90, 26, color);
    ellipse(ctx, x + 40, y - 18, 55, 28, color);
    ellipse(ctx, x - 45, y - 10, 45, 22, color);
  }
  const hills = [[0, HORIZON], [0, 480], [180, 430], [360, 510], [560, 455], [760, 520], [930, 440], [1080, 500], [1080, HORIZON]];
  polygon(ctx, hills, angry ? '#2b1c3d' : '#3f7d6d');
  for (let i = 0; i < 26; i += 1) {
    const x = i * 43 + noise(i + 9) * 20;
    const h = 35 + noise(i) * 45;
    polygon(ctx, [[x - 20, HORIZON], [x, HORIZON - h], [x + 20, HORIZON]], angry ? '#1d1230' : '#24574c');
  }
}

function drawWater(ctx, now, angry) {
  const water = ctx.createLinearGradient(0, HORIZON, 0, HEIGHT);
  water.addColorStop(0, angry ? '#4a3a6e' : '#4fb3d9');
  water.addColorStop(0.35, angry ? '#25345f' : '#1f7fb4');
  water.addColorStop(1, '#0a2f57');
  ctx.fillStyle = water;
  ctx.fillRect(0, HORIZON, WIDTH, HEIGHT - HORIZON);
}

function drawWaves(ctx, now) {
  ctx.lineCap = 'round';
  for (let row = 0; row < 12; row += 1) {
    const y = HORIZON + 25 + row * 82;
    ctx.strokeStyle = `rgba(255, 255, 255, ${0.22 - row * 0.011})`;
    ctx.lineWidth = 3 + row * 0.4;
    ctx.beginPath();
    for (let x = 0; x <= WIDTH; x += 24) {
      const wave = y + Math.sin(x / 70 + now / 600 + row * 1.7) * (5 + row * 0.6);
      if (x) ctx.lineTo(x, wave);
      else ctx.moveTo(x, wave);
    }
    ctx.stroke();
  }
  // Güneş parıltıları
  for (let i = 0; i < 45; i += 1) {
    const glow = Math.sin(now / 450 + i * 2.3);
    if (glow < 0.4) continue;
    ctx.fillStyle = `rgba(255, 255, 230, ${(glow - 0.4) * 0.9})`;
    ctx.fillRect(noise(i) * WIDTH, HORIZON + 15 + noise(i + 50) * 900, 22, 4);
  }
}

// Balık sağa bakar; merkez (0,0).
function drawFish(ctx, sprites, kind, x, y, angle, length = FISH_LOOK[kind].length) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  if (!sprite(ctx, sprites[kind], 0, 0, length * 1.3)) {
    const { color } = FISH_LOOK[kind];
    const r = length / 2;
    polygon(ctx, [[-r * 0.7, 0], [-r * 1.35, -r * 0.55], [-r * 1.15, 0], [-r * 1.35, r * 0.55]], color);
    polygon(ctx, [[-r * 0.3, -r * 0.35], [r * 0.1, -r * 0.8], [r * 0.35, -r * 0.35]], color);
    ellipse(ctx, 0, 0, r, r * 0.5, color);
    ellipse(ctx, 0, r * 0.18, r * 0.75, r * 0.24, 'rgba(255, 255, 255, 0.4)');
    ellipse(ctx, r * 0.55, -r * 0.1, r * 0.12, r * 0.12, '#fff');
    ellipse(ctx, r * 0.58, -r * 0.1, r * 0.06, r * 0.06, '#102030');
  }
  ctx.restore();
}

function drawDrops(ctx, x, y, t, spread = 1) {
  if (t < 0 || t > 1) return;
  ctx.strokeStyle = `rgba(255, 255, 255, ${1 - t})`;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.ellipse(x, y, (20 + t * 70) * spread, (6 + t * 18) * spread, 0, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 8; i += 1) {
    const vx = (i - 3.5) * 16 * spread;
    const vy = (60 + noise(i) * 70) * spread;
    ellipse(ctx, x + vx * t * 1.6, y - vy * t * (1 - t) * 3.2, 6, 8, `rgba(225, 247, 255, ${1 - t})`);
  }
}

// t: 0..1; balık yay çizerek sudan çıkıp geri girer.
function drawJump(ctx, sprites, { kind, x, y, dir, height }, t) {
  drawDrops(ctx, x - 90 * dir, y, t * 2.5);
  drawDrops(ctx, x + 90 * dir, y, (t - 0.75) * 3);
  if (t >= 1) return;
  const fx = x + (t - 0.5) * 180 * dir;
  const fy = y - Math.sin(t * Math.PI) * height;
  ctx.save();
  ctx.translate(fx, fy);
  ctx.scale(dir, 1);
  drawFish(ctx, sprites, kind, 0, 0, (t - 0.5) * 2.2);
  ctx.restore();
}

function drawAmbient(ctx, sprites, now) {
  const index = Math.floor(now / AMBIENT_JUMP_MS);
  const t = (now - index * AMBIENT_JUMP_MS) / 1200;
  if (t > 1.3) return;
  const kinds = ['fish-small', 'fish-small', 'fish-medium', 'fish-big'];
  drawJump(ctx, sprites, {
    kind: kinds[Math.floor(noise(index) * kinds.length)],
    x: 120 + noise(index + 1) * 840,
    y: 620 + Math.floor(noise(index + 2) * 6) * ROW_HEIGHT - 20,
    dir: noise(index + 3) < 0.5 ? -1 : 1,
    height: 110,
  }, t);
}

function slotPosition(slot) {
  const row = Math.floor(slot / COLUMNS) % ROWS;
  const column = slot % COLUMNS;
  const stagger = row % 2 ? 14 : -14;
  return { x: column * COLUMN_WIDTH + COLUMN_WIDTH / 2 + stagger, y: FIRST_ROW_Y + row * ROW_HEIGHT };
}

// Balıkçı gölden ayrılana kadar yerini korur; yeniler göle dağınık yerleşir.
function assignSlots(ctxNow, fishers) {
  const ids = new Set(fishers.map((fisher) => fisher.userId));
  for (const userId of slots.keys()) {
    if (!ids.has(userId)) slots.delete(userId);
  }
  const taken = new Set(slots.values());
  for (const { userId } of fishers) {
    if (slots.has(userId)) continue;
    let slot = 0;
    for (let i = 0; i < COLUMNS * ROWS; i += 1) {
      slot = (i * 13 + 12) % (COLUMNS * ROWS); // 13 ile 30 aralarında asal
      if (!taken.has(slot)) break;
    }
    taken.add(slot);
    slots.set(userId, slot);
    if (started) {
      const { x, y } = slotPosition(slot);
      addEffect({ type: 'splash', x, y: y + 30, at: ctxNow });
    }
  }
}

function addEffect(effect) {
  // Aynı anda tek kutlama: yenisi eskisinin yerini alır.
  if (effect.type === 'celebrate') effects = effects.filter(({ type }) => type !== 'celebrate');
  effects.push(effect);
  if (effects.length > MAX_EFFECTS) effects.shift();
}

function drawPerson(ctx, sprites, x, y, seed, now) {
  if (sprite(ctx, sprites.fisher, x - 10, y - 30, 100)) return;
  const coat = COATS[seed % COATS.length];
  box(ctx, x - 30, y - 34, 40, 46, 16, coat);
  ellipse(ctx, x - 10, y - 48, 18, 18, '#f3c49a');
  ellipse(ctx, x - 10, y - 60, 27, 8, '#e9d38a');
  box(ctx, x - 25, y - 78, 30, 20, 9, '#e9d38a');
  ellipse(ctx, x - 4, y - 48, 3, 3, '#30201a');
  // olta
  const tipX = x + 58;
  const tipY = y - 70 + Math.sin(now / 500 + seed) * 4;
  ctx.strokeStyle = '#5a3a1c';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x, y - 16);
  ctx.lineTo(tipX, tipY);
  ctx.stroke();
  const floatY = y + 30 + Math.sin(now / 350 + seed) * 4;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(tipX, tipY);
  ctx.quadraticCurveTo(tipX + 24, y - 20, tipX + 18, floatY);
  ctx.stroke();
  ellipse(ctx, tipX + 18, floatY, 8, 8, '#ff4040');
  ellipse(ctx, tipX + 18, floatY - 5, 5, 4, '#fff');
}

function drawFisher(ctx, sprites, fisher, now) {
  const seed = hash(fisher.userId);
  const { x, y: baseY } = slotPosition(slots.get(fisher.userId));
  const y = baseY + Math.sin(now / 700 + (seed % 100)) * 5;
  const hasBoat = fisher.boatUntil > now;
  const hasBait = fisher.baitUntil > now;
  ellipse(ctx, x, y + 30, hasBoat ? 100 : 74, 13, 'rgba(0, 20, 50, 0.3)');
  if (hasBait) {
    const pulse = 0.25 + Math.sin(now / 250) * 0.1;
    ellipse(ctx, x - 10, y - 30, 62, 62, `rgba(150, 255, 110, ${pulse})`);
  }
  drawPerson(ctx, sprites, x, y, seed, now);
  if (hasBoat) {
    if (!sprite(ctx, sprites.boat, x, y + 10, 190)) {
      ctx.fillStyle = '#5a3a1c';
      ctx.fillRect(x - 58, y - 92, 6, 96);
      polygon(ctx, [[x - 58, y - 92], [x - 94, y - 68], [x - 58, y - 46]], '#ff5a5a');
      polygon(ctx, [[x - 96, y - 4], [x + 96, y - 4], [x + 62, y + 32], [x - 62, y + 32]], '#ffcc33');
      box(ctx, x - 96, y - 10, 192, 10, 5, '#b77c12');
    }
    label(ctx, 'x2', x + 62, y + 12, { size: 30, color: '#fff6a0' });
  } else {
    polygon(ctx, [[x - 66, y], [x + 44, y], [x + 24, y + 28], [x - 48, y + 28]], '#9a6233');
    box(ctx, x - 68, y - 5, 114, 9, 4, '#c98d52');
  }
}

function drawFisherName(ctx, fisher, now) {
  const { x, y } = slotPosition(slots.get(fisher.userId));
  const color = fisher.boatUntil > now ? '#ffe066' : fisher.baitUntil > now ? '#b9ff9e' : '#fff';
  label(ctx, fisher.name, x, y + 55, { size: 32, color, width: COLUMN_WIDTH - 10 });
}

function startNotice({ kind, text }, fishers, now) {
  notice = { text, at: now };
  // Adı en uzun eşleşen: "Ayşe" ile "Ayşe 8" karışmaz.
  const fisher = fishers
    .filter((f) => text.startsWith(`${f.name} `))
    .sort((a, b) => b.name.length - a.name.length)[0];
  const spot = fisher ? slotPosition(slots.get(fisher.userId)) : { x: WIDTH / 2, y: 990 };
  if (kind === 'catch') {
    const fish = text.includes('nadir') ? 'fish-rare' : 'fish-big';
    addEffect({ type: 'jump', kind: fish, x: spot.x, y: spot.y + 20, dir: spot.x > WIDTH / 2 ? -1 : 1, height: 230, at: now });
  } else if (kind === 'gift') {
    addEffect({ type: 'splash', x: spot.x, y: spot.y + 30, at: now });
    if (text.includes(' ağ attı')) addEffect({ type: 'net', ...spot, at: now });
    if (text.includes('zıpkını')) {
      addEffect({ type: 'harpoon', ...spot, at: now });
      addEffect({ type: 'celebrate', title: 'ALTIN ZIPKIN!', name: fisher?.name ?? '', at: now + 700 });
    }
  } else if (kind === 'boss-caught') {
    addEffect({ type: 'celebrate', title: 'DEV BALIK YAKALANDI!', name: '', at: now });
  }
}

function drawNet(ctx, sprites, { x, y }, t) {
  ctx.save();
  ctx.translate(x, y + 30);
  ctx.globalAlpha = 1 - t ** 3;
  const size = 60 + Math.min(1, t * 2.5) * 130;
  if (!sprite(ctx, sprites.net, 0, 0, size * 2)) {
    ctx.strokeStyle = '#fff3c4';
    ctx.lineWidth = 3;
    for (let i = -4; i <= 4; i += 1) {
      const d = (i / 4) * size;
      const half = Math.sqrt(Math.max(0, size * size - d * d));
      ctx.beginPath();
      ctx.moveTo(d, -half * 0.5);
      ctx.lineTo(d, half * 0.5);
      ctx.moveTo(-half, d * 0.5);
      ctx.lineTo(half, d * 0.5);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawHarpoon(ctx, sprites, { x, y }, t) {
  const toX = WIDTH / 2;
  const toY = 420;
  const p = Math.min(1, t * 1.4);
  ctx.save();
  ctx.translate(x + (toX - x) * p, y + (toY - y) * p);
  ctx.rotate(Math.atan2(toY - y, toX - x));
  if (!sprite(ctx, sprites.harpoon, 0, 0, 220)) {
    box(ctx, -150, -6, 190, 12, 6, '#d99a00');
    polygon(ctx, [[30, -30], [100, 0], [30, 30]], '#ffd93d');
    polygon(ctx, [[-150, 0], [-185, -24], [-120, 0], [-185, 24]], '#ffef9e');
  }
  ctx.restore();
  drawDrops(ctx, toX, toY, (t - 0.7) * 3.3, 2);
}

function drawCelebration(ctx, sprites, { title, name, at }, now) {
  const age = now - at;
  const t = age / EFFECT_MS.celebrate;
  ctx.save();
  ctx.globalAlpha = Math.min(1, (1 - t) * 4);
  ctx.fillStyle = 'rgba(255, 196, 40, 0.16)';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.translate(WIDTH / 2, 960);
  ctx.rotate(age / 2500);
  for (let i = 0; i < 16; i += 2) {
    const a = (i / 16) * Math.PI * 2;
    const b = ((i + 1) / 16) * Math.PI * 2;
    polygon(ctx, [[0, 0], [Math.cos(a) * 900, Math.sin(a) * 900], [Math.cos(b) * 900, Math.sin(b) * 900]], 'rgba(255, 240, 160, 0.14)');
  }
  ctx.rotate(-age / 2500);
  ctx.translate(-WIDTH / 2, -960);
  for (let i = 0; i < 140; i += 1) {
    const x = noise(i) * WIDTH + Math.sin(age / 300 + i) * 30;
    const y = ((noise(i + 200) * HEIGHT + age * (0.25 + noise(i + 400) * 0.35)) % (HEIGHT + 40)) - 20;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(age / 200 + i);
    ctx.fillStyle = COATS[i % COATS.length];
    ctx.fillRect(-10, -6, 20, 12);
    ctx.restore();
  }
  const pop = Math.min(1, age / 250);
  ctx.translate(WIDTH / 2, 960);
  ctx.scale(pop, pop);
  box(ctx, -500, -130, 1000, 260, 50, 'rgba(12, 30, 70, 0.9)');
  label(ctx, title, 0, name ? -40 : 0, { size: 78, color: '#ffe066', width: 940 });
  if (name) label(ctx, name, 0, 60, { size: 62, width: 940 });
  ctx.restore();
}

function drawEffects(ctx, sprites, now) {
  effects = effects.filter((effect) => now - effect.at < EFFECT_MS[effect.type]);
  // Kutlama en üstte çizilir.
  const ordered = [...effects].sort((a, b) => (a.type === 'celebrate') - (b.type === 'celebrate'));
  for (const effect of ordered) {
    const t = (now - effect.at) / EFFECT_MS[effect.type];
    if (t < 0) continue;
    if (effect.type === 'jump') drawJump(ctx, sprites, effect, t);
    else if (effect.type === 'splash') drawDrops(ctx, effect.x, effect.y, t);
    else if (effect.type === 'net') drawNet(ctx, sprites, effect, t);
    else if (effect.type === 'harpoon') drawHarpoon(ctx, sprites, effect, t);
    else drawCelebration(ctx, sprites, effect, now);
  }
}

function drawBossFish(ctx, sprites, now, flash) {
  const x = WIDTH / 2 + Math.sin(now / 900) * 120 + Math.sin(now / 25) * flash * 16;
  const y = 470 + Math.sin(now / 450) * 16;
  const dir = Math.cos(now / 900) >= 0 ? 1 : -1;
  drawDrops(ctx, x, HORIZON + 30, (now % 900) / 900, 3);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir * 0.8, 0.8);
  ctx.rotate(Math.sin(now / 450) * 0.08);
  if (!sprite(ctx, sprites.boss, 0, 0, 480)) {
    const body = flash > 0.5 ? '#ff8d7a' : '#4b3f8f';
    polygon(ctx, [[-130, 0], [-260, -110], [-215, 0], [-260, 110]], body);
    polygon(ctx, [[-90, -70], [-40, -175], [0, -100], [50, -160], [80, -70]], '#e4572e');
    ellipse(ctx, 0, 0, 190, 112, body);
    ellipse(ctx, 0, 45, 140, 50, '#b9a7e8');
    ellipse(ctx, 105, -35, 30, 30, '#fff');
    ellipse(ctx, 113, -33, 14, 14, '#c0102c');
    polygon(ctx, [[72, -78], [145, -52], [140, -40], [72, -62]], '#1c1540');
    polygon(ctx, [[80, 28], [190, 12], [150, 70]], '#3a0d1c');
    for (let i = 0; i < 5; i += 1) {
      const tx = 95 + i * 18;
      polygon(ctx, [[tx, 28 - i * 3], [tx + 14, 26 - i * 3], [tx + 7, 46 - i * 3]], '#fff');
    }
  }
  ctx.restore();
}

function drawBossBar(ctx, boss, now) {
  const left = Math.max(0, Math.ceil((boss.endsAt - now) / 1000));
  label(ctx, `DEV BALIK!  ${left} sn`, WIDTH / 2, 70, { size: 68, color: '#ffe066' });
  box(ctx, 90, 122, 900, 56, 28, 'rgba(10, 16, 40, 0.8)');
  const ratio = boss.hp / boss.maxHp;
  if (ratio > 0) box(ctx, 98, 130, Math.max(40, 884 * ratio), 40, 20, ratio > 0.35 ? '#ff5252' : '#ff9f1c');
  label(ctx, `${boss.hp} / ${boss.maxHp}`, WIDTH / 2, 151, { size: 34 });
  if (boss.top.length) {
    label(ctx, `En çok vuran: ${boss.top.join(' • ')}`, WIDTH / 2, 208, { size: 34, width: 1020 });
  }
}

function drawTitle(ctx, snapshot, now) {
  label(ctx, 'BALIK AVI', WIDTH / 2, 78, { size: 92, color: '#fff6c9' });
  const left = Math.max(0, Math.ceil((snapshot.nextBossAt - now) / 1000));
  const clock = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
  box(ctx, 320, 134, 440, 58, 29, 'rgba(10, 30, 70, 0.65)');
  label(ctx, `Dev balığa ${clock}`, WIDTH / 2, 164, { size: 36, outline: false });
}

function wrap(ctx, text, width) {
  const lines = [''];
  for (const word of text.split(' ')) {
    const candidate = lines.at(-1) ? `${lines.at(-1)} ${word}` : word;
    if (lines.at(-1) && ctx.measureText(candidate).width > width) lines.push(word);
    else lines[lines.length - 1] = candidate;
  }
  return lines;
}

function drawHost(ctx, sprites, now, talking) {
  const x = 120;
  const y = 300 + Math.sin(now / 600) * 6;
  if (sprite(ctx, sprites.host, x, y, 190)) return;
  ellipse(ctx, x, y, 86, 86, '#0f3b6b');
  ellipse(ctx, x, y + 10, 62, 62, '#f3c49a');
  box(ctx, x - 62, y - 76, 124, 42, 20, '#fff');
  box(ctx, x - 72, y - 42, 144, 16, 8, '#123a63');
  ellipse(ctx, x - 22, y - 4, 8, 9, '#2a1a12');
  ellipse(ctx, x + 22, y - 4, 8, 9, '#2a1a12');
  polygon(ctx, [[x - 50, y + 28], [x + 50, y + 28], [x + 30, y + 74], [x - 30, y + 74]], '#eee7de');
  const open = talking ? 5 + Math.abs(Math.sin(now / 90)) * 10 : 4;
  ellipse(ctx, x, y + 40, 16, open, '#7a2030');
}

function drawBubble(ctx, sprites, now) {
  const visible = notice && now - notice.at < NOTICE_MS;
  drawHost(ctx, sprites, now, visible && now - notice.at < 2200);
  if (!visible) return;
  const size = 40;
  ctx.font = `bold ${size}px ${FONT}`;
  const lines = wrap(ctx, notice.text, 750).slice(0, 4);
  const height = lines.length * 50 + 40;
  const top = 325 - height / 2;
  polygon(ctx, [[196, 325], [236, 303], [236, 347]], '#fff');
  box(ctx, 230, top, 820, height, 34, '#fff');
  lines.forEach((line, i) => {
    label(ctx, line, 640, top + 45 + i * 50, { size, color: '#0f2b4d', width: 780, outline: false });
  });
}

function drawBoard(ctx, top) {
  box(ctx, 50, PANEL_TOP, 980, 340, 36, 'rgba(8, 26, 56, 0.86)');
  label(ctx, 'EN İYİ BALIKÇILAR', WIDTH / 2, PANEL_TOP + 38, { size: 40, color: '#ffe066' });
  const medals = ['#ffd23f', '#d7dee8', '#e09a5b', '#4f86b8', '#4f86b8'];
  for (let i = 0; i < 5; i += 1) {
    const y = PANEL_TOP + 96 + i * 54;
    if (i % 2 === 0) box(ctx, 70, y - 26, 940, 52, 16, 'rgba(255, 255, 255, 0.07)');
    ellipse(ctx, 115, y, 23, 23, medals[i]);
    label(ctx, String(i + 1), 115, y + 1, { size: 30, color: '#10243f', outline: false });
    const row = top[i];
    label(ctx, row ? row.name : '—', 165, y, { size: 40, align: 'left', width: 620 });
    if (row) label(ctx, String(row.score), 990, y, { size: 42, align: 'right', color: '#9ff0ff' });
  }
  label(ctx, 'Yorum yaz: katıl • olta: balık tut', WIDTH / 2, 1878, { size: 50, width: 1040 });
}

export function drawFrame(ctx, snapshot, sprites, now) {
  const { boss, fishers, top } = snapshot;
  assignSlots(now, fishers);
  started = true;
  for (const next of pendingNotices) startNotice(next, fishers, now);
  pendingNotices = [];

  if (boss) {
    if (bossView && boss.hp < bossView.hp) bossView.hitAt = now;
    bossView = { hp: boss.hp, hitAt: bossView?.hitAt ?? -Infinity };
  } else {
    bossView = null;
  }

  if (sprites.lake) {
    ctx.drawImage(sprites.lake, 0, 0, WIDTH, HEIGHT);
  } else {
    drawSky(ctx, now, Boolean(boss));
    drawWater(ctx, now, Boolean(boss));
  }
  drawWaves(ctx, now);
  drawAmbient(ctx, sprites, now);

  const placed = fishers.toSorted((a, b) => slotPosition(slots.get(a.userId)).y - slotPosition(slots.get(b.userId)).y);
  for (const fisher of placed) drawFisher(ctx, sprites, fisher, now);
  for (const fisher of placed) drawFisherName(ctx, fisher, now);

  if (boss) {
    drawBossFish(ctx, sprites, now, Math.max(0, 1 - (now - bossView.hitAt) / 300));
    drawBossBar(ctx, boss, now);
  } else {
    drawTitle(ctx, snapshot, now);
  }
  drawBubble(ctx, sprites, now);
  drawBoard(ctx, top);
  drawEffects(ctx, sprites, now);
}
