// .env dosyasını okur; dosya yoksa sorun değil.
export function readUsername(envPath) {
  try {
    process.loadEnvFile(envPath);
  } catch (error) {
    if (error.code !== 'ENOENT') console.warn(`.env okunamadı: ${error.message}`);
  }
  return (process.env.TIKTOK_USERNAME ?? '').trim().replace(/^@/, '');
}
