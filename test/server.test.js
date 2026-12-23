import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { createEngine } from '../src/game/engine.js';
import { startServer } from '../src/server/app.js';
import { readUsername } from '../src/server/env.js';
import { startSimulator } from '../src/sim/simulator.js';

const comment = (text = 'olta') => ({ type: 'comment', userId: 'u1', name: 'Ayşe', text });

async function start(t, options = {}) {
  const server = await startServer({ port: 0, sim: true, username: '', ...options });
  t.after(() => server.close());
  return server;
}

// Sahte TikTok bağlantısı: testin olay ve durum göndermesini sağlar.
function fakeTikTok() {
  const fake = { stopped: false };
  fake.connect = (handlers) => {
    Object.assign(fake, handlers);
    return { stop: () => (fake.stopped = true) };
  };
  return fake;
}

async function startLive(t, options = {}) {
  const fake = fakeTikTok();
  const server = await start(t, { sim: false, username: 'kanal', connectTikTok: fake.connect, ...options });
  return { server, fake };
}

// fetch yolu sadeleştirdiği ve Host'u değiştirtmediği için ham istek.
function request(port, pathname, { method = 'GET', headers = {} } = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request({ host: '127.0.0.1', port, path: pathname, method, headers }, (res) => {
      let body = '';
      res.setEncoding('utf8');
      res.on('data', (chunk) => (body += chunk));
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body }));
    });
    req.on('error', reject);
    req.end();
  });
}

// SSE akışını okur; waitFor koşula uyan ilk yeni olayı döndürür.
async function openEvents(t, port) {
  const received = [];
  const waiters = new Set();
  const req = http.get({ host: '127.0.0.1', port, path: '/events' });
  t.after(() => req.destroy());
  const res = await new Promise((resolve, reject) => req.on('response', resolve).on('error', reject));
  res.on('error', () => {});
  res.setEncoding('utf8');
  let buffer = '';
  res.on('data', (chunk) => {
    buffer += chunk;
    const blocks = buffer.split('\n\n');
    buffer = blocks.pop();
    for (const block of blocks) {
      const name = /^event: (.*)$/m.exec(block)?.[1];
      if (!name) continue;
      const event = { name, data: JSON.parse(/^data: (.*)$/m.exec(block)[1]) };
      received.push(event);
      for (const waiter of waiters) waiter(event);
    }
  });
  function waitFor(name, predicate = () => true, { past = false } = {}) {
    const matches = (event) => event.name === name && predicate(event.data);
    const old = past && received.find(matches);
    if (old) return Promise.resolve(old.data);
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        waiters.delete(waiter);
        reject(new Error(`'${name}' olayı gelmedi`));
      }, 3000);
      const waiter = (event) => {
        if (!matches(event)) return;
        clearTimeout(timer);
        waiters.delete(waiter);
        resolve(event.data);
      };
      waiters.add(waiter);
    });
  }
  return { res, received, waitFor };
}

const pause = (port, headers) => request(port, '/pause', { method: 'POST', headers });

test('ana sayfa açılır, yalnızca 127.0.0.1 dinlenir', async (t) => {
  const { port } = await start(t);
  const response = await fetch(`http://localhost:${port}/`);
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type'), /text\/html/);
  assert.match(await response.text(), /Balık Avı/);
  const outside = Object.values(os.networkInterfaces())
    .flat()
    .find((address) => address.family === 'IPv4' && !address.internal);
  if (outside) await assert.rejects(fetch(`http://${outside.address}:${port}/`));
});

test('public klasörünün dışına çıkılamaz', async (t) => {
  const { port } = await start(t);
  const attempts = [
    '/../package.json',
    '/%2e%2e/%2e%2e/package.json',
    '/..%2f..%2fpackage.json',
    '/%2e%2e%2f%2e%2e%2fpackage.json',
    '/..%5c..%5cpackage.json',
    '/..\\..\\package.json',
    '//etc/passwd',
    '/%2fetc%2fpasswd',
    '/..%2fserver%2fapp.js',
    '/index.html%00.js',
    '/%zz',
    '/yok.html',
  ];
  for (const attempt of attempts) {
    const { status, body } = await request(port, attempt);
    assert.equal(status, 404, attempt);
    assert.doesNotMatch(body, /balik-avi|startServer|root:/, attempt);
  }
  assert.equal((await request(port, '/index.html?v=1')).status, 200);
});

test('yabancı Host başlığı reddedilir', async (t) => {
  const { port } = await start(t);
  for (const host of ['evil.example', `evil.example:${port}`, `localhost.evil.example:${port}`]) {
    for (const pathname of ['/', '/events']) {
      assert.equal((await request(port, pathname, { headers: { host } })).status, 403, host);
    }
    assert.equal((await pause(port, { host })).status, 403, host);
  }
  assert.equal((await request(port, '/', { headers: { host: `localhost:${port}` } })).status, 200);
});

test('başka sitenin POST /pause isteği reddedilir', async (t) => {
  const { port } = await start(t);
  const foreign = ['https://evil.example', 'null', 'http://localhost:1', `https://localhost:${port}`];
  for (const origin of foreign) {
    assert.equal((await pause(port, { origin })).status, 403, origin);
  }
  assert.equal((await request(port, '/pause')).status, 404);
  const own = await pause(port, { origin: `http://localhost:${port}` });
  assert.deepEqual([own.status, JSON.parse(own.body)], [200, { paused: true }]);
  const second = await pause(port, { origin: `http://127.0.0.1:${port}` });
  assert.deepEqual(JSON.parse(second.body), { paused: false });
});

test('/events bir state olayı verir ve benzetim durumunu bildirir', async (t) => {
  const { port } = await start(t);
  const events = await openEvents(t, port);
  assert.match(events.res.headers['content-type'], /text\/event-stream/);
  const state = await events.waitFor('state', undefined, { past: true });
  assert.deepEqual(Object.keys(state).sort(), ['boss', 'fishers', 'nextBossAt', 'now', 'top']);
  const status = await events.waitFor('status', undefined, { past: true });
  assert.deepEqual(status, { state: 'sim', detail: null, sim: true, paused: false });
});

test('benzetimde oyuncu görünür, duraklatınca puanlar ve süreler donar', async (t) => {
  const { port } = await start(t, { simIntervalMs: 5 });
  const events = await openEvents(t, port);
  await events.waitFor('state', (state) => state.fishers.length > 0 && state.top.length > 0);
  await pause(port);
  const frozen = await events.waitFor('state');
  await sleep(100);
  assert.deepEqual(await events.waitFor('state'), frozen);
  await pause(port);
  await events.waitFor('state', (state) => state.now > frozen.now);
});

test('oyun saati duraklatmada durur, duraklatılan olay işlenmez', async (t) => {
  let time = 1000;
  const { server, fake } = await startLive(t, { monotonic: () => time, random: () => 0 });
  const events = await openEvents(t, server.port);
  fake.onEvent(comment());
  const before = await events.waitFor('state', (state) => state.top.length > 0);
  assert.equal(before.now, 0);
  await pause(server.port);
  time += 600000;
  fake.onEvent({ ...comment(), userId: 'u2' });
  const paused = await events.waitFor('state');
  assert.equal(paused.now, 0);
  assert.equal(paused.boss, null);
  assert.equal(paused.fishers.length, 1);
  await pause(server.port);
  time += 500;
  const resumed = await events.waitFor('state', (state) => state.now > 0);
  assert.equal(resumed.now, 500);
  assert.equal(resumed.boss, null);
});

test('duyurular notice olayı olarak gider', async (t) => {
  const { server, fake } = await startLive(t);
  const events = await openEvents(t, server.port);
  fake.onEvent(comment('merhaba'));
  assert.deepEqual(await events.waitFor('notice'), {
    kind: 'join',
    priority: 1,
    text: 'Ayşe göle katıldı!',
  });
});

test('bağlantı durumu yeni bağlanana da gönderilir', async (t) => {
  const { server, fake } = await startLive(t);
  fake.onStatus('disconnected', 'yayın bitti');
  const events = await openEvents(t, server.port);
  assert.deepEqual(await events.waitFor('status', undefined, { past: true }), {
    state: 'disconnected',
    detail: 'yayın bitti',
    sim: false,
    paused: false,
  });
  fake.onStatus('connected');
  const connected = await events.waitFor('status', (status) => status.state === 'connected');
  assert.equal(connected.detail, null);
  await server.close();
  assert.equal(fake.stopped, true);
});

test('olay, durum ve saat işleyicisindeki hata süreci düşürmez', async (t) => {
  const warn = t.mock.method(console, 'warn', () => {});
  const log = t.mock.method(console, 'log', () => {});
  const createGame = (options) => {
    const engine = createEngine(options);
    const fail = () => {
      throw new Error('bozuk');
    };
    return { ...engine, handle: fail, tick: fail };
  };
  const { server, fake } = await startLive(t, { createGame });
  const events = await openEvents(t, server.port);
  assert.doesNotThrow(() => fake.onEvent(comment()));
  log.mock.mockImplementation(() => {
    throw new Error('bozuk');
  });
  assert.doesNotThrow(() => fake.onStatus('connected'));
  await events.waitFor('state');
  await events.waitFor('state');
  assert.ok(warn.mock.callCount() >= 3);
});

test('benzetim geçerli olaylar üretir ve durur', async () => {
  const seen = [];
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const simulator = startSimulator({ onEvent: (event) => seen.push(event), random, intervalMs: 1 });
  while (seen.length < 200) await sleep(10);
  simulator.stop();
  const count = seen.length;
  await sleep(20);
  assert.equal(seen.length, count);
  assert.deepEqual(
    new Set(seen.map((event) => event.type)),
    new Set(['comment', 'like', 'follow', 'share', 'gift']),
  );
  assert.ok(seen.every((event) => event.userId && event.name));
  assert.ok(seen.every((event) => event.type !== 'gift' || event.coins >= 1));
  assert.ok(seen.every((event) => event.type !== 'like' || event.likes >= 1));
});

test('benzetim, onEvent hata verse de sürer', async (t) => {
  t.mock.method(console, 'warn', () => {});
  let calls = 0;
  const onEvent = () => {
    calls += 1;
    throw new Error('bozuk');
  };
  const simulator = startSimulator({ onEvent, random: () => 0, intervalMs: 1 });
  t.after(() => simulator.stop());
  while (calls < 3) await sleep(5);
});

test('TikTok adı .env dosyasından okunur', async (t) => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'balik-'));
  const previous = process.env.TIKTOK_USERNAME;
  t.after(async () => {
    delete process.env.TIKTOK_USERNAME;
    if (previous !== undefined) process.env.TIKTOK_USERNAME = previous;
    await rm(dir, { recursive: true });
  });
  delete process.env.TIKTOK_USERNAME;
  assert.equal(readUsername(path.join(dir, 'yok.env')), '');
  await writeFile(path.join(dir, '.env'), 'TIKTOK_USERNAME= @kanal_adi \n');
  assert.equal(readUsername(path.join(dir, '.env')), 'kanal_adi');
});

test('npm start komutu sunucuyu açar', async (t) => {
  const entry = fileURLToPath(new URL('../src/index.js', import.meta.url));
  const child = spawn(process.execPath, [entry, '--sim'], { env: { ...process.env, PORT: '0' } });
  t.after(() => child.kill());
  child.stdout.setEncoding('utf8');
  const url = await new Promise((resolve, reject) => {
    let output = '';
    child.stdout.on('data', (chunk) => {
      output += chunk;
      const match = /http:\/\/localhost:\d+/.exec(output);
      if (match) resolve(match[0]);
    });
    child.on('exit', () => reject(new Error(`süreç kapandı: ${output}`)));
  });
  assert.equal((await fetch(url)).status, 200);
});

test('eksik görsel 204 döner, diğer eksik dosyalar 404 kalır', async (t) => {
  const { port } = await start(t);
  assert.equal((await request(port, '/assets/yok.png')).status, 204);
  assert.equal((await request(port, '/yok.png')).status, 404);
  assert.equal((await request(port, '/assets/yok.js')).status, 404);
  assert.equal((await request(port, '/assets/..%2f..%2fyok.png')).status, 404);
});

test('oyun ekranının dosyaları sunulur', async (t) => {
  const { port } = await start(t);
  for (const file of ['/client.js', '/draw.js', '/speech.js', '/style.css']) {
    assert.equal((await request(port, file)).status, 200, file);
  }
});
