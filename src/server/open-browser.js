// Oyun sayfasını sistemin varsayılan tarayıcısında açar.
import { spawn as nodeSpawn } from 'node:child_process';

const OPENERS = {
  win32: ['cmd', '/c', 'start'],
  darwin: ['open'],
};

export function openBrowser(url, { platform = process.platform, spawn = nodeSpawn } = {}) {
  const [command, ...args] = OPENERS[platform] ?? ['xdg-open'];
  const warn = (error) => console.warn(`Tarayıcı açılamadı (${error.message}); elle açın: ${url}`);
  try {
    const child = spawn(command, [...args, url], { stdio: 'ignore' });
    child.on('error', warn);
    child.unref();
  } catch (error) {
    warn(error);
  }
}
