// Geçici başlangıç sunucusu. Oyun geliştirilince değiştirilecek.
import http from 'node:http';

const PORT = process.env.PORT || 3000;

http
  .createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end('<h1>Balık Avı</h1><p>Proje temeli çalışıyor.</p>');
  })
  .listen(PORT, () => {
    console.log(`Balık Avı çalışıyor: http://localhost:${PORT}`);
  });
