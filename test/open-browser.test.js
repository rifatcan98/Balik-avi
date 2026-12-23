import assert from 'node:assert/strict';
import { test } from 'node:test';
import { openBrowser } from '../src/server/open-browser.js';

function open(platform) {
  const calls = [];
  const spawn = (command, args) => {
    calls.push([command, ...args]);
    return { on() {}, unref() {} };
  };
  openBrowser('http://localhost:3000', { platform, spawn });
  return calls;
}

test('sistemin kendi komutuyla tarayıcı açılır', () => {
  assert.deepEqual(open('win32'), [['cmd', '/c', 'start', 'http://localhost:3000']]);
  assert.deepEqual(open('darwin'), [['open', 'http://localhost:3000']]);
  assert.deepEqual(open('linux'), [['xdg-open', 'http://localhost:3000']]);
});

test('tarayıcı açılamazsa oyun düşmez', () => {
  const spawn = () => {
    throw new Error('yok');
  };
  assert.doesNotThrow(() => openBrowser('http://localhost:3000', { platform: 'linux', spawn }));
});
