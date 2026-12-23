// TikTok canlı yayınına bağlanır; yayın kapalıysa ya da bağlantı koparsa artan beklemeyle yeniden dener.
import { TikTokLiveConnection } from 'tiktok-live-connector';
import { normalize } from './normalize.js';

const RETRY_MIN_MS = 2000;
const RETRY_MAX_MS = 60000;
const MAX_ERROR_LENGTH = 200;

const EVENT_TYPES = [
  ['chat', 'comment'],
  ['like', 'like'],
  ['follow', 'follow'],
  ['share', 'share'],
  ['gift', 'gift'],
];

// processInitialData kapalı: her bağlanışta gelen geçmiş mesajlar hediyeleri ikinci kez saydırmasın.
function createLiveConnection(username) {
  return new TikTokLiveConnection(username, { processInitialData: false });
}

// Kısa, tek satır; adres sorgusunda anahtar olabileceği için atılır.
function describe(error) {
  const [firstLine] = `${error?.name ?? 'Error'}: ${error?.message ?? error}`.split('\n');
  return firstLine.replace(/\?\S+/g, '?…').slice(0, MAX_ERROR_LENGTH);
}

export function startTikTok({
  username,
  onEvent,
  onStatus = () => {},
  createConnection = createLiveConnection,
  setTimer = setTimeout,
}) {
  let current = null;
  let timer = null;
  let retryMs = RETRY_MIN_MS;
  let stopped = false;

  function close(connection) {
    connection?.disconnect()?.catch((error) => console.warn(`TikTok kapatma hatası: ${describe(error)}`));
  }

  // Yalnızca güncel bağlantı için çalışır; aynı bağlantı iki kez yeniden deneme kuramaz.
  function retry(connection, detail) {
    if (stopped || connection !== current) return;
    current = null;
    close(connection);
    onStatus('disconnected', detail);
    timer = setTimer(open, retryMs);
    retryMs = Math.min(retryMs * 2, RETRY_MAX_MS);
  }

  function forward(connection, type, data) {
    if (connection !== current) return;
    try {
      const event = normalize(type, data);
      if (event) onEvent(event);
    } catch (error) {
      console.warn(`TikTok olayı işlenemedi (${type}): ${describe(error)}`);
    }
  }

  function listen(connection) {
    for (const [name, type] of EVENT_TYPES) {
      connection.on(name, (data) => forward(connection, type, data));
    }
    connection.on('disconnected', () => retry(connection, 'bağlantı koptu'));
    connection.on('streamEnd', () => retry(connection, 'yayın bitti'));
    // Kütüphane 'error' olayını bağlantı açıkken de yollar; kopma ayrıca 'disconnected' ile gelir.
    connection.on('error', (event) => {
      console.warn(`TikTok uyarısı (${event?.info ?? 'bilinmiyor'}): ${describe(event?.exception)}`);
    });
  }

  async function open() {
    if (stopped) return;
    onStatus('connecting');
    let connection = null;
    try {
      connection = createConnection(username);
      current = connection;
      listen(connection);
      await connection.connect();
    } catch (error) {
      // Kurucu hata verdiyse connection ve current ikisi de null'dur; yine yeniden denenir.
      retry(connection, describe(error));
      return;
    }
    if (connection !== current) return;
    retryMs = RETRY_MIN_MS;
    onStatus('connected');
  }

  function stop() {
    stopped = true;
    clearTimeout(timer);
    close(current);
    current = null;
  }

  open();
  return { stop };
}
