// Sunucudan gelen durumu dinler ve sahneyi her karede çizdirir.
import { SPRITE_NAMES, drawFrame, resetScene, showNotice } from './draw.js';
import { isPauseKey } from './keys.js';
import { enableSpeech, speak, stopSpeech } from './speech.js';

const RETRY_MS = 3000;
const MAX_PREDICT_MS = 500; // durum gecikirse zamanı en çok bu kadar ileri yürüt

const ctx = document.getElementById('game').getContext('2d');
const banner = document.getElementById('banner');
const simBadge = document.getElementById('sim-badge');
const pausedBadge = document.getElementById('paused-badge');
const startButton = document.getElementById('start');

const sprites = {};
let snapshot = null;
let receivedAt = 0;
let drawnNow = 0;
let paused = false;

// Olmayan görsel sessizce atlanır; sahne kodla çizilir.
for (const name of SPRITE_NAMES) {
  const image = new Image();
  image.onload = () => (sprites[name] = image);
  image.src = `assets/${name}.png`;
}

function showBanner(text) {
  banner.textContent = text ?? '';
  banner.hidden = !text;
}

function connectionWarning({ state, detail }) {
  if (state === 'connecting') return 'TikTok yayınına bağlanılıyor…';
  if (state === 'disconnected') return `TikTok bağlantısı koptu${detail ? `: ${detail}` : ''}`;
  return null;
}

function onStatus(status) {
  showBanner(connectionWarning(status));
  simBadge.hidden = !status.sim;
  paused = status.paused;
  pausedBadge.hidden = !paused;
  if (paused) stopSpeech();
}

function onState(state) {
  // Sunucu yeniden başladıysa oyun saati sıfırlanır.
  if (snapshot && state.now < snapshot.now) {
    resetScene();
    drawnNow = 0;
  }
  snapshot = state;
  receivedAt = performance.now();
}

function onNotice(notice) {
  showNotice(notice);
  speak(notice);
}

function listen(source, name, handler) {
  source.addEventListener(name, (event) => {
    try {
      handler(JSON.parse(event.data));
    } catch (error) {
      console.warn(`'${name}' olayı işlenemedi: ${error.message}`);
    }
  });
}

function connect() {
  const source = new EventSource('events');
  listen(source, 'status', onStatus);
  listen(source, 'state', onState);
  listen(source, 'notice', onNotice);
  source.onerror = () => {
    showBanner('Oyun sunucusuna bağlantı koptu!');
    // Tarayıcı çoğu kopmada kendisi yeniden dener; vazgeçtiyse biz deneriz.
    if (source.readyState === EventSource.CLOSED) setTimeout(connect, RETRY_MS);
  };
}

// Oyun zamanı: son durumun zamanı + o günden beri geçen süre; geriye gitmez.
function gameNow() {
  const elapsed = paused ? 0 : Math.min(MAX_PREDICT_MS, performance.now() - receivedAt);
  drawnNow = Math.max(drawnNow, snapshot.now + elapsed);
  return drawnNow;
}

let lastError = '';

function frame() {
  requestAnimationFrame(frame);
  if (!snapshot) return;
  ctx.save();
  try {
    drawFrame(ctx, snapshot, sprites, gameNow());
  } catch (error) {
    // Aynı hatayı her karede yazma.
    if (error.message !== lastError) console.error(`Çizim hatası: ${error.stack}`);
    lastError = error.message;
  }
  ctx.restore();
}

async function togglePause() {
  try {
    await fetch('pause', { method: 'POST' });
  } catch (error) {
    console.warn(`Duraklatılamadı: ${error.message}`);
  }
}

// Yayın sırasında ekran uykuya geçmesin; desteklenmiyorsa ya da reddedilirse oyun yine çalışır.
async function keepScreenAwake() {
  try {
    await navigator.wakeLock?.request('screen');
  } catch (error) {
    console.info(`Ekran açık tutulamadı: ${error.message}`);
  }
}

startButton.addEventListener('click', () => {
  enableSpeech();
  keepScreenAwake();
  startButton.hidden = true;
});

document.addEventListener('keydown', (event) => {
  if (isPauseKey(event)) togglePause();
});

connect();
requestAnimationFrame(frame);
