import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createSpeaker } from '../src/public/speech.js';

// Sahte tarayıcı sesi: söylenenleri kaydeder, bitişi test tetikler.
function fakeSynth(voices = [{ lang: 'tr-TR' }]) {
  const synth = {
    spoken: [],
    cancelled: 0,
    getVoices: () => voices,
    speak: (utterance) => synth.spoken.push(utterance),
    cancel: () => (synth.cancelled += 1),
  };
  return synth;
}

class FakeUtterance {
  constructor(text) {
    this.text = text;
  }
}

function setup(voices) {
  const synth = fakeSynth(voices);
  const clock = { now: 0 };
  const speaker = createSpeaker({ synth, Utterance: FakeUtterance, now: () => clock.now });
  speaker.enable();
  const texts = () => synth.spoken.map((utterance) => utterance.text).filter(Boolean);
  const finish = () => synth.spoken.at(-1).onend();
  return { synth, speaker, clock, texts, finish };
}

const notice = (text, priority = 1) => ({ kind: 'join', priority, text });

test('konuşurken gelenlerden yalnızca en önemli tek duyuru bekler', () => {
  const { speaker, texts, finish } = setup();
  speaker.speak(notice('a'));
  speaker.speak(notice('b'));
  speaker.speak(notice('c', 3));
  speaker.speak(notice('d'));
  assert.deepEqual(texts(), ['a']);
  finish();
  assert.deepEqual(texts(), ['a', 'c']);
  finish();
  assert.deepEqual(texts(), ['a', 'c']);
});

test('bayatlayan bekleyen duyuru söylenmez', () => {
  const { speaker, clock, texts, finish } = setup();
  speaker.speak(notice('a'));
  speaker.speak(notice('b'));
  clock.now = 9000;
  finish();
  assert.deepEqual(texts(), ['a']);
});

test('bitiş olayı gelmezse takılan ses iptal edilir', () => {
  const { synth, speaker, clock, texts } = setup();
  speaker.speak(notice('a'));
  const before = synth.cancelled;
  clock.now = 21000;
  speaker.speak(notice('b'));
  assert.equal(synth.cancelled, before + 1);
  assert.deepEqual(texts(), ['a', 'b']);
});

test('Türkçe ses yoksa ya da ses açılmadıysa konuşulmaz', () => {
  const english = setup([{ lang: 'en-US' }]);
  english.speaker.speak(notice('a'));
  assert.deepEqual(english.texts(), []);
  const synth = fakeSynth();
  createSpeaker({ synth, Utterance: FakeUtterance }).speak(notice('a'));
  assert.equal(synth.spoken.length, 0);
});

test('ses desteği olmayan tarayıcıda hata vermez', () => {
  const speaker = createSpeaker({ synth: undefined, Utterance: undefined });
  assert.doesNotThrow(() => {
    speaker.enable();
    speaker.speak(notice('a'));
    speaker.stop();
  });
});
