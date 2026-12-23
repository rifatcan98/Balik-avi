// Web sunucusu: olayları oyun motoruna verir, durumu tarayıcıya SSE ile iletir.
import http from 'node:http';
import { performance } from 'node:perf_hooks';
import { createAnnouncer } from '../game/announcer.js';
import { createEngine } from '../game/engine.js';
import { startSimulator } from '../sim/simulator.js';
import { startTikTok } from '../tiktok/connect.js';
import { createGameClock } from './game-clock.js';
import { notFound, serveStatic } from './static-files.js';

const HOST = '127.0.0.1';
const LOCAL_HOSTNAMES = ['localhost', '127.0.0.1'];
const STATE_INTERVAL_MS = 250;

// Canlı yayında tek bir hata süreci düşürmemeli: logla ve sürdür.
function guard(label, action) {
  try {
    action();
  } catch (error) {
    console.warn(`${label} hatası: ${error?.stack ?? error}`);
  }
}

function formatEvent(name, data) {
  return `event: ${name}\ndata: ${JSON.stringify(data)}\n\n`;
}

export async function startServer({
  port,
  sim,
  username,
  random = Math.random,
  monotonic = () => performance.now(),
  simIntervalMs,
  createGame = createEngine,
  connectTikTok = startTikTok,
}) {
  const simulated = sim || !username;
  const clock = createGameClock(monotonic);
  const engine = createGame({ now: clock.now(), random });
  const announcer = createAnnouncer({ now: clock.now(), random });
  const clients = new Set();
  let connection = { state: simulated ? 'sim' : 'connecting', detail: null };

  const status = () => ({ ...connection, sim: simulated, paused: clock.paused });

  function broadcast(name, data) {
    const message = formatEvent(name, data);
    for (const client of clients) client.write(message);
  }

  function broadcastState() {
    guard('Durum gönderme', () => broadcast('state', engine.snapshot(clock.now())));
  }

  // Duraklatılmışken gelen olaylar işlenmez.
  function onEvent(event) {
    if (clock.paused) return;
    guard('Olay işleme', () => announcer.push(engine.handle(event, clock.now())));
  }

  function onStatus(state, detail) {
    guard('Bağlantı durumu', () => {
      connection = { state, detail: detail ?? null };
      broadcast('status', status());
      console.log(`TikTok: ${state}${detail ? ` (${detail})` : ''}`);
    });
  }

  function step() {
    if (!clock.paused) {
      guard('Oyun saati', () => announcer.push(engine.tick(clock.now())));
      guard('Duyuru', () => {
        const notice = announcer.next(clock.now());
        if (notice) broadcast('notice', notice);
      });
    }
    broadcastState();
  }

  function openStream(res) {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' });
    clients.add(res);
    res.on('close', () => clients.delete(res));
    res.write(formatEvent('status', status()));
    guard('Durum gönderme', () => res.write(formatEvent('state', engine.snapshot(clock.now()))));
  }

  function togglePause(res) {
    clock.toggle();
    broadcast('status', status());
    broadcastState();
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ paused: clock.paused }));
  }

  // Host denetimi DNS yeniden bağlamayı, Origin denetimi başka sitelerin isteğini engeller.
  function isAllowed(req) {
    const hosts = LOCAL_HOSTNAMES.map((name) => `${name}:${server.address().port}`);
    const { host, origin } = req.headers;
    if (!hosts.includes(host)) return false;
    if (req.method !== 'POST' || origin === undefined) return true;
    return hosts.some((allowed) => origin === `http://${allowed}`);
  }

  function route(req, res) {
    if (!isAllowed(req)) {
      res.writeHead(403).end();
    } else if (req.method === 'POST' && req.url === '/pause') {
      togglePause(res);
    } else if (req.method !== 'GET') {
      notFound(res);
    } else if (req.url === '/events') {
      openStream(res);
    } else {
      serveStatic(req, res);
    }
  }

  const server = http.createServer((req, res) => guard('İstek', () => route(req, res)));
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, HOST, () => {
      server.off('error', reject);
      resolve();
    });
  });

  const stateTimer = setInterval(step, STATE_INTERVAL_MS);
  const source = simulated
    ? startSimulator({ onEvent, random, intervalMs: simIntervalMs })
    : connectTikTok({ username, onEvent, onStatus });

  function close() {
    clearInterval(stateTimer);
    source.stop();
    return new Promise((resolve) => {
      server.close(() => resolve());
      server.closeAllConnections();
    });
  }

  return { port: server.address().port, close };
}
