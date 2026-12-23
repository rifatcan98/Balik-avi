// Duyuruları tarayıcının Türkçe sesiyle okur. Ses kuyruğu birikmez: biri okunurken
// yalnızca en önemli tek duyuru bekler.
const MAX_WAIT_MS = 8000; // bundan uzun bekleyen duyuru bayatlamıştır
const STUCK_MS = 20000; // tarayıcı bitiş olayını vermezse

export function createSpeaker({ synth, Utterance, now = () => Date.now() }) {
  let enabled = false;
  let current = null; // { utterance, startedAt }
  let waiting = null; // { notice, at }

  const turkishVoice = () =>
    synth.getVoices().find((voice) => voice.lang.toLowerCase().startsWith('tr'));

  function finish(utterance) {
    if (current?.utterance !== utterance) return;
    current = null;
    const next = waiting;
    waiting = null;
    if (next && now() - next.at <= MAX_WAIT_MS) say(next.notice);
  }

  function say(notice) {
    const voice = turkishVoice();
    if (!voice) return;
    const utterance = new Utterance(notice.text);
    utterance.voice = voice;
    utterance.lang = voice.lang;
    utterance.onend = () => finish(utterance);
    utterance.onerror = () => finish(utterance);
    current = { utterance, startedAt: now() };
    synth.speak(utterance);
  }

  function stop() {
    current = null;
    waiting = null;
    synth?.cancel();
  }

  // Tarayıcılar sesi ancak bir tıklamadan sonra açar.
  function enable() {
    if (!synth || !Utterance) return;
    enabled = true;
    synth.getVoices(); // ses listesi sonradan yüklenir; yüklemeyi başlat
    synth.speak(new Utterance(''));
  }

  function speak(notice) {
    if (!enabled) return;
    if (current && now() - current.startedAt > STUCK_MS) stop();
    if (!current) say(notice);
    else if (!waiting || notice.priority >= waiting.notice.priority) waiting = { notice, at: now() };
  }

  return { enable, speak, stop };
}

const speaker = createSpeaker({
  synth: globalThis.speechSynthesis,
  Utterance: globalThis.SpeechSynthesisUtterance,
});

export const { enable: enableSpeech, speak, stop: stopSpeech } = speaker;
