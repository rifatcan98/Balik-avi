// Giriş noktası: .env okunur, sunucu başlatılır.
import { fileURLToPath } from 'node:url';
import { startServer } from './server/app.js';
import { readUsername } from './server/env.js';

const DEFAULT_PORT = 3000;

const username = readUsername(fileURLToPath(new URL('../.env', import.meta.url)));
const sim = process.argv.includes('--sim') || !username;

try {
  const { port } = await startServer({ port: Number(process.env.PORT || DEFAULT_PORT), sim, username });
  console.log(`Balık Avı çalışıyor: http://localhost:${port}`);
  console.log(sim ? 'BENZETİM modu: sahte izleyiciler oynuyor.' : `TikTok yayını: @${username}`);
} catch (error) {
  const reason =
    error.code === 'EADDRINUSE' ? 'Bağlantı noktası kullanımda; oyun zaten açık olabilir.' : error.message;
  console.error(`Sunucu başlatılamadı: ${reason}`);
  process.exitCode = 1;
}
