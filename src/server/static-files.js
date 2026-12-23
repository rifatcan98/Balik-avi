// src/public altındaki dosyaları sunar; klasörün dışı 404.
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const PUBLIC_DIR = fileURLToPath(new URL('../public', import.meta.url));
const CONTENT_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
};

// Yol public klasörünün içinde kalmıyorsa null döner.
function resolvePublic(url) {
  if (!url.startsWith('/')) return null;
  const pathname = decodeURIComponent(url.split('?')[0]);
  const file = path.resolve(PUBLIC_DIR, pathname === '/' ? 'index.html' : `.${pathname}`);
  const relative = path.relative(PUBLIC_DIR, file);
  const outside = relative === '..' || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative);
  return outside ? null : file;
}

export async function serveStatic(req, res) {
  try {
    const file = resolvePublic(req.url);
    const type = file && CONTENT_TYPES[path.extname(file)];
    if (!type) return notFound(res);
    const body = await readFile(file);
    res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-cache' });
    res.end(body);
  } catch {
    // Olmayan dosya ya da bozuk adres.
    notFound(res);
  }
}

export function notFound(res) {
  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Bulunamadı');
}
