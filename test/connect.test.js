import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { TikTokLiveConnection } from 'tiktok-live-connector';
import { startTikTok } from '../src/tiktok/connect.js';

const flush = () => new Promise((resolve) => setImmediate(resolve));
const user = { id: '1', nickname: 'Ali' };

class FakeConnection extends EventEmitter {
  disconnects = 0;
  connect() {
    return new Promise((resolve, reject) => Object.assign(this, { resolve, reject }));
  }
  async disconnect() {
    this.disconnects += 1;
  }
}

function setup(options = {}) {
  const connections = [];
  const timers = [];
  const events = [];
  const statuses = [];
  const client = startTikTok({
    username: 'yayinci',
    onEvent: (event) => events.push(event),
    onStatus: (status, detail) => statuses.push([status, detail]),
    createConnection: () => {
      connections.push(new FakeConnection());
      return connections.at(-1);
    },
    setTimer: (run, ms) => timers.push({ run, ms }),
    ...options,
  });
  const fire = () => timers.at(-1).run();
  return { client, connections, timers, events, statuses, fire, last: () => connections.at(-1) };
}

test('yayın kapalıysa bekleme 2000den 60000e kadar artar', async () => {
  const { last, timers, fire, statuses } = setup();
  for (let i = 0; i < 7; i += 1) {
    last().reject(new Error("The requested user isn't online"));
    await flush();
    fire();
  }
  assert.deepEqual(timers.map((timer) => timer.ms), [2000, 4000, 8000, 16000, 32000, 60000, 60000]);
  assert.deepEqual(statuses.slice(0, 3), [
    ['connecting', undefined],
    ['disconnected', "Error: The requested user isn't online"],
    ['connecting', undefined],
  ]);
});

test('bağlanınca bekleme sıfırlanır, kopunca yeniden dener', async () => {
  const { last, timers, fire, statuses, connections } = setup();
  last().reject(new Error('x'));
  await flush();
  fire();
  last().resolve();
  await flush();
  assert.equal(statuses.at(-1)[0], 'connected');
  last().emit('disconnected', { code: 1006, reason: '' });
  assert.equal(statuses.at(-1)[0], 'disconnected');
  assert.deepEqual(timers.map((timer) => timer.ms), [2000, 2000]);
  fire();
  assert.equal(connections.length, 3);
});

test('yayın bitince bir kez, artan beklemeyle yeniden bağlanır', async () => {
  const { last, timers } = setup();
  last().resolve();
  await flush();
  last().emit('streamEnd', { action: 3 });
  last().emit('disconnected', { code: 1000 });
  assert.equal(last().disconnects, 1);
  assert.deepEqual(timers.map((timer) => timer.ms), [2000]);
});

test('bağlanırken gelen yayın sonu, connect sonradan sonuçlansa da bağlandı saymaz', async () => {
  const { last, timers, statuses } = setup();
  last().emit('streamEnd', { action: 3 });
  last().resolve();
  await flush();
  assert.equal(statuses.at(-1)[0], 'disconnected');
  assert.equal(timers.length, 1);
});

test('error olayı tek başına yeniden bağlanmaz, süreç çökmez, adresteki sorgu loglanmaz', async (t) => {
  const warn = t.mock.method(console, 'warn', () => {});
  const { last, timers } = setup();
  last().resolve();
  await flush();
  last().emit('error', { info: 'Websocket message decoding failed', exception: new Error('bad https://x.test/a?apiKey=GIZLI') });
  last().emit('error', undefined);
  assert.equal(timers.length, 0);
  assert.equal(warn.mock.callCount(), 2);
  assert.doesNotMatch(warn.mock.calls[0].arguments.join(' '), /GIZLI/);
});

test('bağlantı kurulamadan fırlayan hata da yeniden denenir', () => {
  const { timers, statuses } = setup({
    createConnection: () => {
      throw new Error('geçersiz ad');
    },
  });
  assert.equal(statuses.at(-1)[0], 'disconnected');
  assert.equal(timers.length, 1);
});

test('olaylar çevrilip iletilir, eski bağlantının olayları yok sayılır', async () => {
  const { last, events, fire } = setup();
  const first = last();
  first.emit('chat', { user, content: 'olta' });
  first.emit('like', { user, count: 3 });
  first.emit('follow', { user });
  first.emit('share', { user });
  first.emit('gift', { user, gift: { type: 1, diamondCount: 5 }, repeatCount: 2, repeatEnd: 0 });
  first.emit('gift', { user, gift: { type: 1, diamondCount: 5 }, repeatCount: 2, repeatEnd: 1 });
  first.emit('chat', {});
  assert.deepEqual(events.map((event) => event.type), ['comment', 'like', 'follow', 'share', 'gift']);
  first.reject(new Error('x'));
  await flush();
  fire();
  first.emit('chat', { user, content: 'olta' });
  assert.equal(events.length, 5);
});

test('onEvent hata verirse süreç çökmez', (t) => {
  t.mock.method(console, 'warn', () => {});
  const { last } = setup({
    onEvent: () => {
      throw new Error('boom');
    },
  });
  assert.doesNotThrow(() => last().emit('chat', { user, content: 'olta' }));
});

test('stop() sonrası deneme ve olay yok', async () => {
  const { client, last, fire, connections, events, statuses } = setup();
  last().reject(new Error('x'));
  await flush();
  client.stop();
  fire();
  assert.equal(connections.length, 1);

  const second = setup();
  second.client.stop();
  assert.equal(second.last().disconnects, 1);
  second.last().resolve();
  await flush();
  second.last().emit('chat', { user });
  second.last().emit('disconnected', {});
  assert.equal(second.timers.length, 0);
  assert.equal(second.events.length, 0);
  assert.deepEqual(second.statuses.map(([status]) => status), ['connecting']);
  assert.equal(events.length, 0);
  assert.equal(statuses.length, 2);
});

test('gerçek kütüphanenin olay adları bağlı (ağ yok)', async () => {
  let real;
  const { events, timers } = setup({
    createConnection: (username) => {
      real = new TikTokLiveConnection(username, { processInitialData: false });
      real.connect = async () => {};
      return real;
    },
  });
  const decoded = (type, data) => real.processDecodedData({ type, data: { user, ...data } });
  const social = (key) => ({ common: { displayText: { key } } });
  await decoded('WebcastChatMessage', { content: 'olta' });
  await decoded('WebcastLikeMessage', { count: 2 });
  await decoded('WebcastSocialMessage', social('pm_main_follow_message'));
  await decoded('WebcastSocialMessage', social('pm_mt_guidance_share'));
  await decoded('WebcastGiftMessage', { gift: { type: 2, diamondCount: 10 }, repeatCount: 1 });
  await decoded('WebcastControlMessage', { action: 3 });
  assert.deepEqual(events.map((event) => event.type), ['comment', 'like', 'follow', 'share', 'gift']);
  assert.equal(timers.length, 1);
});
